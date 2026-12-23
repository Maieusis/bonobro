/* Créer une séance : il touche une séance qu'il a enregistrée, ou il choisit ses exercices. C'est tout.
   Le jour est déjà sur aujourd'hui. Le changer suffit pour planifier. */
let creation = null;
const SEMAINES_REPETEES = 12;

function preparer({ date = aujourdhui(), modele = null } = {}) { creation = { date, modele, repete: false }; aller("creer"); }
ACTIONS.preparer = (b) => preparer({ date: b.dataset.v });
/* Le + du menu : la séance est pour aujourd'hui, ou pour le jour qu'il regarde dans le calendrier */
ACTIONS.creerIci = () => {
  const ici = adresse()[0] === "calendrier", j = aujourdhui();
  preparer({ date: ici && vueCal === "mois" && jourChoisi || ici && vueCal === "semaine" && lundiVu !== lundiDe(j) && lundiVu || j });
};

/* Ses séances enregistrées, celle qu'il fait le plus souvent d'abord */
function mesTypes() {
  const n = {}, der = {};
  for (const s of toutesSeances().filter(estFaite).sort(parOrdre)) if (s.type) { n[s.type] = (n[s.type] || 0) + 1; der[s.type] = s.date; }
  return [...D.types.values()].map((t) => ({ titre: t.nom, nom: t.nom, type: t.id, exos: t.exos.filter((x) => D.exos.has(x)), quand: der[t.id], fois: n[t.id] || 0 }))
    .filter((t) => t.exos.length).sort((a, b) => b.fois - a.fois || a.nom.localeCompare(b.nom, "fr"));
}
/* Les dernières séances qu'il a composées sans les enregistrer */
function recentes(max = 3) {
  const cle = (l) => [...l].sort().join(), vus = new Set([...D.types.values()].map((t) => cle(t.exos))), r = [];
  for (const s of toutesSeances().filter((x) => estFaite(x) && !D.types.has(x.type)).sort(parOrdre).reverse()) {
    const exos = exosDe(s).filter((x) => D.exos.has(x));
    if (!exos.length || vus.has(cle(exos))) continue;
    vus.add(cle(exos)); r.push({ titre: nomSeance(s, D.exos), nom: s.nom, type: null, exos, quand: s.date });
    if (r.length >= max) break;
  }
  return r;
}
const modeles = () => [...mesTypes(), ...recentes()];
const carteModele = (m, i) => `<li><button data-a="prendreModele" data-v="${i}">${vignetteHtml(musclesDe(m.exos))}<span><b>${net(m.titre)}</b><small>${pluriel(m.exos.length, "exercice")}${m.quand ? ` · ${quandCourt(m.quand)}` : ""}</small></span>${icone("suivant")}</button></li>`;
const rangModele = (m, i) => `<li><button data-a="prendreModele" data-v="${i}">${vignetteHtml(musclesDe(m.exos), true)}<b>${net(m.titre)}</b><small>${quandCourt(m.quand)}</small></button></li>`;

ECRANS.creer = () => {
  creation ??= { date: aujourdhui(), modele: null, repete: false };
  const { date, modele, repete } = creation, j = aujourdhui(), hier = plusJours(j, -1), demain = plusJours(j, 1), autre = ![hier, j, demain].includes(date);
  const types = mesTypes(), rec = recentes(), encours = modele ? [] : seancesDe(date).filter((s) => !s.validee), jour = lireDate(date).toLocaleDateString("fr-FR", { weekday: "long" });
  return `${tete(modele ? modele.titre : date > j ? "Prévoir une séance" : "Créer une séance")}
    <div class="quel-jour" role="group" aria-label="Quel jour">${[[hier, "Hier"], [j, "Aujourd'hui"], [demain, "Demain"]].map(([d, t]) => `<button data-a="jourCreer" data-v="${d}" aria-pressed="${d === date}">${t}</button>`).join("")}
      <label class="${autre ? "pris" : ""}">${autre ? net(lireDate(date).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })) : icone("calendrier")}<input type="date" data-s="dateCreer" value="${date}" aria-label="Choisir une autre date"></label></div>
    ${date > j ? `<label class="inter toutes-semaines"><span><b>Tous les ${jour}s</b></span><input type="checkbox" role="switch" data-s="repeter" ${repete ? "checked" : ""}></label>` : ""}
    ${modele ? `<ul class="apercu">${modele.exos.map((x) => `<li>${net(exo(x).nom)}</li>`).join("")}</ul><div class="pied"><button class="grand" data-a="confirmerModele">${date > j ? `Prévoir pour ${quand(date).toLowerCase()}` : "C'est parti"}</button></div>` : `
    ${encours.length ? `<h2 class="sous-titre">${date < j ? "Pas encore validée" : date > j ? "Déjà prévue" : "Ta séance du jour"}</h2>${encours.map((s) => carteSeance(s)).join("")}` : ""}
    ${types.length ? `<h2 class="sous-titre">Mes séances préenregistrées</h2><ul class="departs">${types.map(carteModele).join("")}</ul>` : ""}
    ${types.length || rec.length ? "" : `<section class="vide-page">${vivant("chimp")}<h2>On fait quoi ?</h2><p>Touche les exercices que tu fais. C'est tout.</p></section>`}
    ${rec.length ? `<h2 class="sous-titre second">Refaire une séance récente</h2><ul class="bloc-liste">${rec.map((m, i) => rangModele(m, i + types.length)).join("")}</ul>` : ""}
    <div class="pied"><button class="grand doux" data-a="ecrireSeance">${icone("crayon")} Écrire</button><button class="grand choisir" data-a="choisirSeance">Choisir mes exercices</button></div>`}`;
};
ACTIONS.jourCreer = (b) => { creation.date = b.dataset.v; if (creation.date <= aujourdhui()) creation.repete = false; dessiner(); };
SAISIES.dateCreer = (i) => { if (i.value) { creation.date = i.value; if (creation.date <= aujourdhui()) creation.repete = false; dessiner(); } };
SAISIES.repeter = (i) => { creation.repete = i.checked; };
ACTIONS.prendreModele = (b) => creerSeance(modeles()[b.dataset.v]);
ACTIONS.confirmerModele = () => creerSeance(creation.modele);
async function composer(ecrire) {
  const futur = creation.date > aujourdhui(), r = await choisirExos({ titre: "Mes exercices", bouton: futur ? "Prévoir" : "C'est bon", ecrire });
  if (r?.ids.length) creerSeance({ exos: r.ids, chiffres: r.chiffres, nom: "", type: null });
}
ACTIONS.choisirSeance = () => composer(false);
ACTIONS.ecrireSeance = () => composer(true);
async function creerSeance(m) {
  const { date, repete } = creation, j = aujourdhui();
  const faire = (d, serie) => nouvelleSeance(d, m.exos.map((x) => nouvelleLigne(x, m.chiffres?.[x])), { nom: m.nom || "", type: m.type || null, ...(serie && { serie }) }), l = [faire(date)];
  if (repete) {
    const pris = new Set(toutesSeances().filter((s) => s.exos.length).map((s) => s.date));
    l[0].serie = l[0].id;
    for (let i = 1; i < SEMAINES_REPETEES; i++) { const d = plusJours(date, 7 * i); if (!pris.has(d)) l.push(faire(d, l[0].id)); }
  }
  await ecrire(l.map((s) => ["seances", "put", s]));
  creation = null; ligneOuverte = null;
  if (date <= j) return aller("seance-" + l[0].id, true);
  semaineVue = lundiVu = lundiDe(date); jourVu = jourChoisi = date; moisVu = date.slice(0, 7);
  retour();
  dire(repete ? `${nomSeance(l[0], D.exos)}, tous les ${lireDate(date).toLocaleDateString("fr-FR", { weekday: "long" })}s.` : `${nomSeance(l[0], D.exos)}, c'est prévu pour ${quand(date).toLowerCase()}.`, () => ecrire(l.map((s) => ["seances", "delete", s.id])));
}

/* Une séance prévue chaque semaine : un changement peut passer aux suivantes */
const suivantes = (s) => toutesSeances().filter((x) => s.serie && x.serie === s.serie && x.date > s.date && !estFaite(x));
function suiteSerie(s) {
  const l = suivantes(s);
  return l.some((x) => exosDe(x).join() !== exosDe(s).join()) ? `<button class="lien" data-a="propager">${icone("copier")} Faire pareil les semaines suivantes</button>` : "";
}
ACTIONS.propager = async () => {
  const s = seanceCourante(), avant = copie(suivantes(s));
  await ecrire(avant.map((x) => ["seances", "put", { ...x, exos: s.exos.map((y) => ({ ...y, k: nouvelId() })) }]));
  dessiner();
  dire("Les suivantes ont les mêmes exercices.", () => ecrire(avant.map((x) => ["seances", "put", x])));
};
ACTIONS.avancer = async (b) => {
  const s = D.seances.get(b.dataset.v) || seanceCourante(), avant = s.date;
  s.date = aujourdhui();
  await garder("seances", s);
  if (adresse()[0] === "seance") { dessiner(); scrollTo(0, 0); } else aller("seance-" + s.id);
  dire("Séance mise à aujourd'hui.", () => garder("seances", Object.assign(s, { date: avant })));
};
