/* Sauvegarde, installation, et le reste. */
let invitation = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invitation = e; if (["reglages"].includes(adresse()[0]) && !feuilles.length) dessiner(); });
addEventListener("appinstalled", () => { invitation = null; if (!feuilles.length) dessiner(); dire("L'appli est installée."); });
const installee = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

ACTIONS.installer = async () => { const i = invitation; invitation = null; await i?.prompt(); dessiner(); };

const interrupteur = (id, titre, sous, defaut) => `<label class="inter"><span><b>${titre}</b><small>${sous}</small></span><input type="checkbox" role="switch" data-s="interrupteur" data-v="${id}" ${reglage(id, defaut) ? "checked" : ""}></label>`;
SAISIES.interrupteur = (i) => { regler1(i.dataset.v, i.checked); if (i.dataset.v === "ecran") veiller(); if (i.dataset.v === "animations") colorer(); if (i.dataset.v === "gorilles" && i.checked) setTimeout(() => jouerScene("course"), 400); if (i.dataset.v === "cris" && i.checked) crier("chimpanze"); };

/* Les couleurs. Le téléphone en garde aussi une copie dans localStorage, lue avant le premier affichage (index.html). */
const AMBIANCES = { foret: "Forêt", ivoire: "Ivoire", prune: "Prune" };
function colorer() {
  const c = reglage("couleur", "foret"), r = document.documentElement;
  r.dataset.couleur = Object.hasOwn(AMBIANCES, c) ? c : "foret";
  r.classList.toggle("calme", calme.matches);
  try { localStorage.setItem("couleur", r.dataset.couleur); } catch { /* sans copie, la couleur arrive juste un instant plus tard */ }
  colorerBarre();
}
/* La barre du téléphone, tout en haut, prend la couleur du haut de l'écran */
function colorerBarre() { $("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue($(".decor") ? "--ciel" : "--fond").trim(); }
ACTIONS.couleur = (b) => { regler1("couleur", b.dataset.v); colorer(); for (const x of document.querySelectorAll(".ambiances button")) x.setAttribute("aria-pressed", x === b); };

ECRANS.reglages = () => {
  const caches = [...D.exos.values()].filter((e) => e.masque).length, der = reglage("sauvegarde", null);
  return `${tete("Paramètres")}
    ${installee() || window.APERCU ? "" : `<section class="carte bloc"><h2>Installer l'appli</h2>${invitation ? `<p>Elle aura son icône sur ton téléphone et marchera sans réseau.</p><button class="grand" data-a="installer">Installer sur ce téléphone</button>` : /iP(hone|ad|od)/.test(navigator.userAgent) ? `<p>Ouvre cette page dans Safari, touche le bouton Partager, puis choisis « Sur l'écran d'accueil ».</p><p>Ensuite, ouvre toujours l'appli avec son icône.</p>` : `<p>Dans Chrome, ouvre le menu en haut à droite, puis choisis « Ajouter à l'écran d'accueil ».</p><p>Sur un Xiaomi, si l'icône n'apparaît pas, va dans les paramètres du téléphone, ouvre les autorisations de Chrome et autorise les raccourcis sur l'écran d'accueil.</p>`}</section>`}
    <section class="carte bloc"><h2>Couleurs</h2><div class="ambiances">${Object.entries(AMBIANCES).map(([id, nom]) => `<button data-a="couleur" data-v="${id}" aria-pressed="${document.documentElement.dataset.couleur === id}"><span data-couleur="${id}"><i></i><i></i><i></i></span>${nom}</button>`).join("")}</div></section>
    <section class="carte bloc"><h2>En bas de l'accueil</h2><p>Les questions de l'orang-outan, la courbe de tes exercices, ou rien du tout.</p>${choixBas()}</section>
    <section class="carte bloc"><h2>Montrer l'appli</h2><label class="inter"><span><b>Données d'exemple</b><small>Pour montrer à quelqu'un ce que ça donne une fois rempli. Tes vraies séances bougent pas, tu les retrouves dès que tu coupes.</small></span><input type="checkbox" role="switch" data-s="modeExemple" ${vraies ? "checked" : ""}></label></section>
    ${vraies ? "" : `<section class="carte bloc"><h2>Tes données</h2><p>Tout est sur ce téléphone et nulle part ailleurs. Si t'en changes, enregistre une sauvegarde avant, et envoie-la-toi par mail.</p>
      ${der ? `<p class="explique">Dernière sauvegarde : ${quandCourt(der)}.</p>` : ""}
      <button class="grand doux" data-a="sauver">Enregistrer une sauvegarde</button>
      ${partageable() ? `<button class="lien" data-a="envoyer">L'envoyer (mail, Drive…)</button>` : ""}
      <label class="lien">Récupérer une sauvegarde<input id="fichier" type="file" accept=".json,.txt,application/json,text/plain" class="cache"></label></section>`}
    <section class="carte bloc"><h2>L'appli</h2>${interrupteur("gorilles", "Les bébés gorilles", "Ils passent de temps en temps, mais jamais pendant une séance", true)}${interrupteur("animations", "Les animations", "Les singes bougent et l'appli aussi", true)}${interrupteur("cris", "Les cris", "Quand tu valides une séance, et plus fort pour un record", true)}${interrupteur("ecran", "Garder l'écran allumé", "Seulement pendant une séance", false)}
      <button class="lien" data-a="profil">Modifier mon poids et mon âge</button>
      <button class="lien" data-a="revoirIntro">Revoir l'introduction et le guide</button>
      ${caches ? `<button class="lien" data-a="remettreExos">Remettre ${caches >= 2 ? `les ${caches} exercices retirés` : "l'exercice retiré"} dans la liste</button>` : ""}
      ${window.APERCU ? `<button class="lien" data-a="exemple">Remplir avec des données d'exemple</button><button class="lien danger" data-a="toutVider">Repartir de zéro</button>` : ""}</section>`;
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
  regler1("sauvegarde", aujourdhui());
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  dire(window.APERCU ? "Dans cette version d'essai, l'enregistrement du fichier est bloqué." : "La sauvegarde est dans tes téléchargements.");
};
ACTIONS.envoyer = async () => {
  try { await navigator.share({ files: [new File([contenuSauvegarde()], nomFichier("txt"), { type: "text/plain" })] }); regler1("sauvegarde", aujourdhui()); }
  catch (e) { if (e.name !== "AbortError") dire("L'envoi a pas marché, enregistre plutôt le fichier."); }
};

/* Les réglages qu'une sauvegarde remet, si leur valeur est bonne : son poids et son âge, la couleur, et ses choix */
const vraiFaux = (v) => typeof v === "boolean";
const REGLAGES_RENDUS = { profil: (v) => !!lireProfil(v), couleur: (v) => typeof v === "string" && Object.hasOwn(AMBIANCES, v), basAccueil: (v) => typeof v === "string" && Object.hasOwn(BAS_ACCUEIL, v), gorilles: vraiFaux, animations: vraiFaux, cris: vraiFaux, ecran: vraiFaux };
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
    exercices: tableau(d.exercices).map((e) => ({ id: e.id, nom: txt(e.nom) || "Sans nom", mesure: Object.hasOwn(MESURES, e.mesure) ? e.mesure : "charge", principaux: muscles(e.principaux), secondaires: muscles(e.secondaires), masque: !!e.masque, recordManuel: num(e.recordManuel), favori: !!e.favori, ...(num(e.pas) && { pas: e.pas }) })).filter((e) => e.principaux.length),
    seances: tableau(d.seances).filter((s) => /^\d{4}-\d\d-\d\d$/.test(s.date) && Array.isArray(s.exos)).map((s) => ({
      id: s.id, date: s.date, cree: num(s.cree) || 0, nom: txt(s.nom), type: idOk(s.type) ? s.type : null, validee: !!s.validee, ...(idOk(s.serie) && { serie: s.serie }), ...(num(s.debut) && { debut: s.debut }), ...(num(s.fin) && { fin: s.fin }),
      exos: s.exos.filter((l) => l && idOk(l.exo)).map((l) => { const r = { k: idOk(l.k) ? l.k : nouvelId(), exo: l.exo, fait: !!l.fait }; for (const c of Object.keys(CHAMPS)) if (num(l[c])) r[c] = l[c]; return r; }),
    })),
    types: tableau(d.types).map((t) => ({ id: t.id, nom: txt(t.nom) || "Sans nom", exos: (Array.isArray(t.exos) ? t.exos : []).filter(idOk) })),
    boutique: lireBoutique((Array.isArray(d.reglages) ? d.reglages : []).find((r) => r?.id === "boutique")?.valeur),
    reglages: (Array.isArray(d.reglages) ? d.reglages : []).filter((r) => r && REGLAGES_RENDUS[r.id]?.(r.valeur)).map((r) => ({ id: r.id, valeur: r.valeur })),
  };
}
async function remplacerTout(n) {
  const ops = [];
  for (const [table, cle] of [["exercices", "exos"], ["seances", "seances"], ["types", "types"]]) {
    for (const x of D[cle].values()) if (table !== "exercices" || x.garde) ops.push([table, "delete", x.id]);
    for (const x of n[table]) ops.push([table, "put", x]);
  }
  ops.push(["reglages", "put", { id: "boutique", valeur: n.boutique || lireBoutique() }]);
  for (const r of n.reglages || []) ops.push(["reglages", "put", r]);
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
  const avant = { exercices: [...D.exos.values()].filter((e) => e.garde), seances: toutesSeances(), types: [...D.types.values()], boutique: boutique(), reglages: [...D.reglages.values()].filter((r) => REGLAGES_RENDUS[r.id]) };
  await remplacerTout(n);
  colorer(); dessiner();
  dire("Tes données sont de retour.", () => remplacerTout(avant));
});

/* Écran allumé pendant une séance, si c'est demandé */
let veille = null;
async function veiller() {
  const s = adresse()[0] === "seance" && seanceCourante(), oui = reglage("ecran", false) && s && s.date === aujourdhui() && !s.validee && document.visibilityState === "visible";
  if (!oui) { const v = veille; veille = null; return v?.release?.().catch(() => {}); }
  if (!veille) try { veille = await navigator.wakeLock?.request("screen"); veille?.addEventListener("release", () => { veille = null; }); } catch { veille = null; }
}
for (const t of ["hashchange", "visibilitychange"]) (t === "hashchange" ? window : document).addEventListener(t, () => setTimeout(veiller, 0));
