/* Créer une séance : il touche une séance qu'il a enregistrée, ou il choisit ses exercices. C'est tout.
   Le jour est déjà sur aujourd'hui, et se change dans la séance. */
let creation = null;
const SEMAINES_REPETEES = 12;

function preparer({ date = aujourdhui() } = {}) { creation = { date }; aller("creer"); }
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
  creation ??= { date: aujourdhui() };
  const { date } = creation, j = aujourdhui(), types = mesTypes(), rec = recentes(), encours = seancesDe(date).filter((s) => !s.validee);
  return `${tete(date > j ? "Prévoir une séance" : "Créer une séance", date === j ? "" : quand(date))}
    ${encours.length ? `<h2 class="sous-titre">${date < j ? "Pas encore validée" : date > j ? "Déjà prévue" : "Ta séance du jour"}</h2>${encours.map((s) => carteSeance(s)).join("")}` : ""}
    ${types.length ? `<h2 class="sous-titre">Mes séances préenregistrées</h2><ul class="departs">${types.map(carteModele).join("")}</ul>` : ""}
    ${types.length || rec.length ? "" : `<section class="vide-page">${vivant("chimp")}<h2>On fait quoi ?</h2><p>Touche les exercices que tu fais, c'est tout.</p></section>`}
    ${rec.length ? `<h2 class="sous-titre second">Refaire une séance récente</h2><ul class="bloc-liste">${rec.map((m, i) => rangModele(m, i + types.length)).join("")}</ul>` : ""}
    <div class="pied"><button class="grand doux" data-a="ecrireSeance">${icone("crayon")} Écrire</button><button class="grand choisir" data-a="choisirSeance">Choisir mes exercices</button></div>`;
};
ACTIONS.prendreModele = (b) => ouvrirSeance(modeles()[b.dataset.v], creation.date, true);
async function composer(ecrire) {
  const { date } = creation, r = await choisirExos({ titre: "Mes exercices", bouton: "C'est bon", ecrire });
  if (r?.ids.length) ouvrirSeance({ exos: r.ids, chiffres: r.chiffres }, date, true);
}
ACTIONS.choisirSeance = () => composer(false);
ACTIONS.ecrireSeance = () => composer(true);
/* La séance choisie s'ouvre. Pour aujourd'hui ou un jour passé, elle attend d'être validée. Pour plus tard, d'être confirmée. */
async function ouvrirSeance(m, date, remplacer) {
  const s = nouvelleSeance(date, m.exos.map((x) => nouvelleLigne(x, m.chiffres?.[x])), { nom: m.nom || "", type: m.type || null, ...(date > aujourdhui() && { brouillon: true }) });
  await garder("seances", s);
  ligneOuverte = null;
  aller("seance-" + s.id, remplacer);
}

/* Le jour de la séance, tout en haut, modifiable d'un geste tant qu'elle n'est pas validée */
function choixJour(date) {
  const j = aujourdhui(), hier = plusJours(j, -1), demain = plusJours(j, 1), autre = ![hier, j, demain].includes(date);
  return `<div class="quel-jour" role="group" aria-label="Quel jour">${[[hier, "Hier"], [j, "Aujourd'hui"], [demain, "Demain"]].map(([d, t]) => `<button data-a="jourSeance" data-v="${d}" aria-pressed="${d === date}">${t}</button>`).join("")}
      <label class="${autre ? "pris" : ""}">${autre ? net(jourBref(date)) : icone("calendrier")}<input type="date" data-s="jourSeance" value="${date}" aria-label="Choisir une autre date"></label></div>`;
}
const jourBref = (d) => lireDate(d).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
const jourEntier = (d) => d === plusJours(aujourdhui(), 1) ? "demain" : premier(lireDate(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" }));
ACTIONS.jourSeance = (b) => changerJour(b.dataset.v);
SAISIES.jourSeance = (i) => { if (i.value) changerJour(i.value); };
async function changerJour(d) {
  const s = seanceCourante(), avant = s.date, j = aujourdhui();
  if (d === avant) return;
  const prevue = !s.brouillon && avant > j;
  s.date = d;
  if (d <= j) { delete s.brouillon; delete s.origine; delete s.repete; }
  else if (!prevue && !s.brouillon) { s.brouillon = true; s.origine = avant; }
  await garder("seances", s);
  dessiner();
  if (prevue) dire(`Séance déplacée : ${quand(d).toLowerCase()}.`, () => garder("seances", Object.assign(s, { date: avant })));
}
SAISIES.repeter = (i) => { const s = seanceCourante(); s.repete = i.checked; garder("seances", s); };
ACTIONS.prevoir = async () => {
  const s = seanceCourante(), avant = copie(s), l = [s], jour = lireDate(s.date).toLocaleDateString("fr-FR", { weekday: "long" }), repete = s.repete;
  for (const c of ["brouillon", "origine", "repete"]) delete s[c];
  if (repete) {
    const pris = new Set(toutesSeances().filter((x) => x.exos.length).map((x) => x.date));
    s.serie = s.id;
    for (let i = 1; i < SEMAINES_REPETEES; i++) { const d = plusJours(s.date, 7 * i); if (!pris.has(d)) l.push(nouvelleSeance(d, s.exos.map((x) => ({ ...x, k: nouvelId() })), { nom: s.nom, type: s.type, serie: s.id })); }
  }
  await ecrire(l.map((x) => ["seances", "put", x]));
  semaineVue = lundiVu = lundiDe(s.date); jourVu = jourChoisi = s.date; moisVu = s.date.slice(0, 7);
  retour();
  dire(repete ? `${nomSeance(s, D.exos)}, tous les ${jour}s.` : `${nomSeance(s, D.exos)}, c'est prévu pour ${jourEntier(s.date)}.`, async () => { await ecrire(l.map((x) => ["seances", "delete", x.id])); await garder("seances", avant); aller("seance-" + avant.id); });
};
/* Il part sans confirmer : une séance déjà commencée revient à son jour, une autre s'efface et peut être reprise */
function laisserBrouillon(s) {
  if (s.origine) { const n = { ...s, date: s.origine }; for (const c of ["brouillon", "origine", "repete"]) delete n[c]; return garder("seances", n); }
  effacer("seances", s.id);
  dire("Cette séance n'est pas prévue, tu ne l'as pas confirmée.", async () => { await garder("seances", s); aller("seance-" + s.id); });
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
