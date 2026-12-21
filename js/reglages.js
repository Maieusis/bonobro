/* Sauvegarde, installation, et le reste. */
let invitation = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invitation = e; if (["accueil", "reglages"].includes(adresse()[0]) && !feuilles.length) dessiner(); });
addEventListener("appinstalled", () => { invitation = null; if (!feuilles.length) dessiner(); dire("L'appli est installée."); });
const installee = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

boutonsHaut = () => `<span class="actions-haut">${invitation ? `<button class="puce" data-a="installer">Installer</button>` : ""}<button class="rond" data-a="aller" data-v="reglages" aria-label="Réglages et sauvegarde">${icone("reglages")}</button></span>`;
ACTIONS.installer = async () => { const i = invitation; invitation = null; await i?.prompt(); dessiner(); };

ECRANS.reglages = () => {
  const caches = [...D.exos.values()].filter((e) => e.masque).length;
  return `<header class="tete"><button class="rond" data-a="retour" aria-label="Retour">${icone("retour")}</button><div><h1>Réglages</h1></div></header>
    <section class="carte bloc"><h2>Tes données</h2><p>Tout est gardé sur ce téléphone, et nulle part ailleurs. Avant de changer de téléphone, enregistre une sauvegarde et envoie-la quelque part où tu la retrouveras.</p>
      <button class="grand" data-a="sauver">Enregistrer une sauvegarde</button>
      ${partageable() ? `<button class="grand doux" data-a="envoyer">L'envoyer (mail, Drive…)</button>` : ""}
      <label class="lien">Récupérer une sauvegarde<input id="fichier" type="file" accept=".json,.txt,application/json,text/plain" class="cache"></label></section>
    ${installee() || window.MANIFESTE_INTEGRE ? "" : `<section class="carte bloc"><h2>Installer l'appli</h2>${invitation ? `<button class="grand" data-a="installer">Installer sur ce téléphone</button>` : `<p>Dans Chrome, ouvre le menu en haut à droite, puis choisis « Ajouter à l'écran d'accueil » ou « Installer l'application ».</p><p>Si l'icône n'apparaît pas sur un Xiaomi, va dans les paramètres du téléphone, ouvre les autorisations de Chrome, et autorise les raccourcis sur l'écran d'accueil.</p>`}</section>`}
    ${caches ? `<section class="carte bloc"><h2>Exercices supprimés</h2><button class="grand doux" data-a="remettreExos">Remettre ${caches >= 2 ? `les ${caches} exercices` : "l'exercice"} dans la liste</button></section>` : ""}`;
};
ACTIONS.remettreExos = async () => { await ecrire([...D.exos.values()].filter((e) => e.masque).map((e) => ["exercices", "put", { ...e, masque: false }])); dessiner(); dire("Ils sont de retour dans la liste."); };

/* Sauvegarde : un simple fichier texte, relisible par l'appli */
const contenuSauvegarde = () => JSON.stringify({
  format: NOM_BASE, version: VERSION_DONNEES, date: new Date().toISOString(),
  exercices: [...D.exos.values()].filter((e) => e.garde), seances: toutesSeances(), types: [...D.types.values()], reglages: [...D.reglages.values()],
});
const nomFichier = (ext) => `sauvegarde-entrainement-${aujourdhui()}.${ext}`;
const partageable = () => { try { return !!navigator.canShare?.({ files: [new File(["x"], "x.txt", { type: "text/plain" })] }); } catch { return false; } };
ACTIONS.sauver = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contenuSauvegarde()], { type: "application/json" }));
  a.download = nomFichier("json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  dire(window.MANIFESTE_INTEGRE ? "Dans cette version d'essai, l'enregistrement du fichier est bloqué." : "La sauvegarde est dans tes téléchargements.");
};
ACTIONS.envoyer = async () => {
  try { await navigator.share({ files: [new File([contenuSauvegarde()], nomFichier("txt"), { type: "text/plain" })] }); }
  catch (e) { if (e.name !== "AbortError") dire("L'envoi n'a pas marché. Enregistre plutôt le fichier."); }
};

/* Un fichier vient de l'extérieur : on ne garde que ce qu'on reconnaît */
function lireSauvegarde(texte) {
  const d = JSON.parse(texte);
  if (d?.format !== NOM_BASE || !Array.isArray(d.seances)) throw new Error("format");
  if (d.version > VERSION_DONNEES) throw new Error("version");
  const idOk = (x) => typeof x === "string" && /^[\w-]{1,80}$/.test(x), txt = (x) => typeof x === "string" ? x.slice(0, 60) : "", num = (x) => Number.isFinite(x) && x > 0 ? x : null;
  const muscles = (l) => (Array.isArray(l) ? l : []).filter((m) => Object.hasOwn(MUSCLES, m));
  const tableau = (l) => (Array.isArray(l) ? l : []).filter((x) => x && idOk(x.id));
  return {
    date: Number.isNaN(Date.parse(d.date)) ? null : cleDate(new Date(d.date)),
    exercices: tableau(d.exercices).map((e) => ({ id: e.id, nom: txt(e.nom) || "Sans nom", mesure: Object.hasOwn(MESURES, e.mesure) ? e.mesure : "charge", principaux: muscles(e.principaux), secondaires: muscles(e.secondaires), masque: !!e.masque, recordManuel: num(e.recordManuel) })).filter((e) => e.principaux.length),
    seances: tableau(d.seances).filter((s) => /^\d{4}-\d\d-\d\d$/.test(s.date) && Array.isArray(s.exos)).map((s) => ({
      id: s.id, date: s.date, cree: num(s.cree) || 0, nom: txt(s.nom), type: idOk(s.type) ? s.type : null, validee: !!s.validee,
      exos: s.exos.filter((l) => l && idOk(l.exo)).map((l) => { const r = { k: idOk(l.k) ? l.k : nouvelId(), exo: l.exo, fait: !!l.fait }; for (const c of Object.keys(CHAMPS)) if (num(l[c])) r[c] = l[c]; return r; }),
    })),
    types: tableau(d.types).map((t) => ({ id: t.id, nom: txt(t.nom) || "Sans nom", exos: (Array.isArray(t.exos) ? t.exos : []).filter(idOk) })),
  };
}
async function remplacerTout(n) {
  const ops = [];
  for (const [table, cle] of [["exercices", "exos"], ["seances", "seances"], ["types", "types"]]) {
    for (const x of D[cle].values()) if (table !== "exercices" || x.garde) ops.push([table, "delete", x.id]);
    for (const x of n[table]) ops.push([table, "put", x]);
  }
  await ecrire(ops);
  for (const e of BIBLIOTHEQUE) if (!D.exos.has(e.id)) D.exos.set(e.id, { ...e, fourni: true });
}
document.addEventListener("change", async (ev) => {
  if (ev.target.id !== "fichier" || !ev.target.files[0]) return;
  let n;
  try { n = lireSauvegarde(await ev.target.files[0].text()); }
  catch (e) { ev.target.value = ""; return dire(e.message === "version" ? "Cette sauvegarde vient d'une version plus récente de l'appli." : "Ce fichier n'est pas une sauvegarde de l'appli."); }
  ev.target.value = "";
  let oui = false;
  const ici = toutesSeances().length;
  const f = ouvrirFeuille(() => `${enteteFeuille("Récupérer cette sauvegarde ?")}<p>Elle contient ${pluriel(n.seances.length, "séance")}${n.date ? ` et date du ${dateCourte(n.date)}` : ""}. ${ici ? `Elle remplacera ${ici >= 2 ? `les ${ici} séances` : "la séance"} de ce téléphone.` : ""}</p><div class="espace"></div><button class="grand" data-a="finImport">Récupérer</button>`, { titre: "Récupérer une sauvegarde" });
  ACTIONS.finImport = () => { oui = true; fermerFeuille(); };
  await new Promise((ok) => f.apres.push(ok));
  if (!oui) return;
  const avant = { exercices: [...D.exos.values()].filter((e) => e.garde), seances: toutesSeances(), types: [...D.types.values()] };
  await remplacerTout(n);
  dessiner();
  dire("Tes données sont de retour.", () => remplacerTout(avant));
});
