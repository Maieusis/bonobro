/* Créer une séance : quel jour, quels exercices, dans quel ordre. Un seul écran pour aujourd'hui et pour plus tard.
   Le brouillon est gardé au fur et à mesure : si le téléphone ferme l'appli, rien n'est perdu. */
let brouillon = null;
let finAccueil = false; // vrai quand on vient de « La refaire un autre jour »
const garderBrouillon = () => { brouillon.vu = Date.now(); return regler1("brouillon", brouillon); };
const jeterBrouillon = () => { brouillon = null; return effacer("reglages", "brouillon"); };

function preparer({ date, exos, nom = "", type = null, versAccueil = false } = {}) {
  finAccueil = versAccueil;
  const ancien = reglage("brouillon", null), neuf = date || exos;
  brouillon = !neuf && ancien?.exos?.length && Date.now() - ancien.vu < 36e5 ? copie(ancien)
    : { date: date || aujourdhui(), exos: (exos || []).filter((x) => D.exos.has(x)).map((x) => nouvelleLigne(x)), nom, type, repete: 0 };
  if (brouillon.date < aujourdhui() && !date) brouillon.date = aujourdhui();
  ligneOuverte = null;
  garderBrouillon();
  aller("creer");
}
ACTIONS.preparer = (b) => preparer({ date: b.dataset.v });

const groupesPris = (exos) => new Set(exos.map((l) => groupeDe(exo(l.exo))));
/* Les catégories, avec le temps de repos de chacune : de quoi choisir sans réfléchir */
function grilleGroupes(pris, action) {
  const t = dernierTravail(toutesSeances(), D.exos), j = aujourdhui();
  return `<div class="groupes">${GROUPES.map((g) => {
    const d = t[g.id] ? joursEntre(t[g.id].date, j) : null;
    return `<button data-a="${action}" data-v="${g.id}" aria-pressed="${pris.has(g.id)}"><b>${g.court}</b><small>${d == null ? "" : d <= 0 ? "aujourd'hui" : d === 1 ? "hier" : d > 60 ? "+ de 2 mois" : `il y a ${d} j`}</small></button>`;
  }).join("")}</div>`;
}
/* Ses séances enregistrées d'abord, puis les dernières qu'il a faites */
function departs(max = 5) {
  const r = [...D.types.values()].filter((t) => t.exos.length).sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map((t) => ({ titre: t.nom, nom: t.nom, type: t.id, exos: t.exos }));
  const cle = (l) => [...l].sort().join(), vus = new Set(r.map((m) => cle(m.exos)));
  let n = 0;
  for (const s of toutesSeances().filter(estFaite).sort(parOrdre).reverse()) {
    const exos = [...new Set(lignesFaites(s).map((l) => l.exo))].filter((x) => D.exos.has(x));
    if (!exos.length || vus.has(cle(exos))) continue;
    vus.add(cle(exos));
    r.push({ titre: nomSeance(s, D.exos), nom: s.nom, type: s.type, exos, quand: s.date });
    if (++n >= max) break;
  }
  return r;
}
const carteDepart = (m, i, action) => `<li><button data-a="${action}" data-v="${i}"><b>${net(m.titre)}</b><small>${m.quand ? `${quandCourt(m.quand)} · ` : ""}${pluriel(m.exos.length, "exercice")}</small><span>${net(m.exos.map((x) => exo(x).nom).join(", "))}</span></button></li>`;

ECRANS.creer = () => {
  if (!brouillon) { const g = reglage("brouillon", null); if (!g) return null; brouillon = copie(g); }
  const b = brouillon, j = aujourdhui(), vide = !b.exos.length, modeles = departs();
  const jours = Array.from({ length: 10 }, (_, i) => plusJours(j, i));
  if (!jours.includes(b.date)) b.date < j ? jours.unshift(b.date) : jours.push(b.date);
  const pris = new Map(toutesSeances().filter((s) => s.exos.length).map((s) => [s.date, s])), deja = pris.get(b.date), futur = b.date > j;
  const jourNom = lireDate(b.date).toLocaleDateString("fr-FR", { weekday: "long" });
  return `${tete(b.nom || (vide ? "Nouvelle séance" : nomSeance(b, D.exos)), "", vide ? "" : `<button class="rond" data-a="renommer" aria-label="Donner un nom">${icone("crayon")}</button>`)}
    <section class="bloc-creer"><h2>Quel jour ?</h2>
      <div class="jours-choix" id="jours-choix">${jours.map((d) => `<button data-a="jourCreer" data-v="${d}" aria-pressed="${d === b.date}" aria-label="${dateLongue(d)}"><small>${d === j ? "auj." : d === plusJours(j, 1) ? "demain" : lireDate(d).toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</small><b>${+d.slice(8)}</b>${pris.has(d) ? "<i></i>" : ""}</button>`).join("")}
        <label aria-label="Choisir une autre date">${icone("calendrier")}<input type="date" data-s="dateCreer" value="${b.date}"></label></div>
      ${deja ? `<p class="explique">Tu as déjà « ${net(nomSeance(deja, D.exos))} » ce jour-là. Celle-ci viendra en plus.</p>` : ""}</section>
    <section class="bloc-creer"><h2>Tu travailles quoi ?</h2>${grilleGroupes(groupesPris(b.exos), "groupeCreer")}
      ${modeles.length && vide ? `<h2>Ou reprends une séance</h2><ul class="departs">${modeles.map((m, i) => carteDepart(m, i, "departCreer")).join("")}</ul>` : ""}</section>
    ${vide ? "" : `<section class="bloc-creer"><h2>${pluriel(b.exos.length, "exercice")}</h2>
      <ul class="lignes" data-tri="seance">${b.exos.map((l) => ligneHtml(l, b, true)).join("")}</ul></section>`}
    <button class="ajouter" data-a="ajouterExos">${icone("plus")} ${vide ? "Choisir mes exercices un par un" : "Ajouter un exercice"}</button>
    ${vide || b.date < j ? "" : `<section class="carte repeter"><label class="inter"><span><b>Chaque ${jourNom}</b><small>La prévoir aussi les semaines suivantes</small></span><input type="checkbox" role="switch" data-s="repeter" ${b.repete ? "checked" : ""}></label>
      ${b.repete ? `<div class="compteurs">${compteur("semaines", b.repete, null, "repete")}</div>` : ""}</section>`}
    ${vide ? "" : `<div class="pied"><button class="grand" data-a="finCreer">${b.date === j ? "C'est parti" : futur ? `Prévoir pour ${quand(b.date).toLowerCase()}` : `Ajouter au ${dateCourte(b.date)}`}</button></div>`}`;
};
function majCreer(garderDefilement = true) {
  const x = $("#jours-choix")?.scrollLeft;
  garderBrouillon(); dessiner();
  if (garderDefilement && x) $("#jours-choix").scrollLeft = x;
}
ACTIONS.jourCreer = (b) => { brouillon.date = b.dataset.v; majCreer(); };
SAISIES.dateCreer = (i) => { if (i.value) { brouillon.date = i.value; majCreer(false); $("#jours-choix [aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "center" }); } };
ACTIONS.groupeCreer = (b) => {
  const g = b.dataset.v, avant = copie(brouillon), l = brouillon.exos;
  if (groupesPris(l).has(g)) {
    brouillon.exos = l.filter((x) => groupeDe(exo(x.exo)) !== g);
    majCreer();
    return dire(`${GROUPES.find((x) => x.id === g).nom} retiré.`, () => { brouillon = avant; garderBrouillon(); });
  }
  const deja = new Set(l.map((x) => x.exo));
  brouillon.exos = [...l, ...exosPourGroupe(g, toutesSeances(), D.exos).filter((x) => !deja.has(x)).map((x) => nouvelleLigne(x))];
  brouillon.nom = ""; brouillon.type = null;
  majCreer();
};
ACTIONS.departCreer = (b) => { const m = departs()[b.dataset.v]; Object.assign(brouillon, { exos: m.exos.map((x) => nouvelleLigne(x)), nom: m.nom || "", type: m.type || null }); majCreer(); scrollTo(0, 0); };
SAISIES.repeter = (i) => { brouillon.repete = i.checked ? 4 : 0; majCreer(); };
const REGLABLES = { repete: { lire: () => brouillon.repete, ecrire: (v, clavier) => { brouillon.repete = Math.max(2, v ?? 2); garderBrouillon(); if (!clavier) $("#i-repete-semaines").value = brouillon.repete; } } };

ACTIONS.finCreer = async () => {
  const b = brouillon, j = aujourdhui();
  if (!b?.exos.length) return;
  const propre = () => b.exos.map(({ k, fait, series_faites, ...l }) => ({ ...l, k: nouvelId(), fait: false }));
  const l = [nouvelleSeance(b.date, propre(), { nom: b.nom, type: b.type })];
  if (b.repete > 1) {
    const pris = new Set(toutesSeances().filter((s) => s.exos.length).map((s) => s.date));
    l[0].serie = l[0].id;
    for (let i = 1; i < b.repete; i++) { const d = plusJours(b.date, 7 * i); if (!pris.has(d)) l.push(nouvelleSeance(d, propre(), { nom: b.nom, type: b.type, serie: l[0].id })); }
  }
  await ecrire(l.map((s) => ["seances", "put", s]));
  await jeterBrouillon();
  if (b.date <= j) { ligneOuverte = b.date === j ? l[0].exos[0].k : null; aller("seance-" + l[0].id, true); if (l.length > 1) dire(`Et ${pluriel(l.length - 1, "autre")} ${l.length > 2 ? "prévues" : "prévue"} ensuite.`); return; }
  semaineVue = lundiDe(b.date); jourVu = b.date;
  jourChoisi = b.date; moisVu = b.date.slice(0, 7);
  if (finAccueil) aller("accueil", true); else retour();
  dire(l.length > 1 ? `${l.length} séances prévues, chaque ${lireDate(b.date).toLocaleDateString("fr-FR", { weekday: "long" })}.` : `C'est prévu pour ${quand(b.date).toLowerCase()}.`, () => ecrire(l.map((s) => ["seances", "delete", s.id])));
};

/* Une séance prévue : on la prépare ici, elle s'enregistre toute seule */
function ecranPrevue(s) {
  const suite = s.serie ? toutesSeances().filter((x) => x.serie === s.serie && x.date > s.date && !estFaite(x)) : [];
  const differe = suite.some((x) => x.exos.map((l) => l.exo).join() !== s.exos.map((l) => l.exo).join());
  return `${tete(nomSeance(s, D.exos), quand(s.date), `<button class="rond" data-a="menuSeance" aria-label="Autres actions">${icone("menu")}</button>`)}
    <ul class="lignes" data-tri="seance">${s.exos.map((l) => ligneHtml(l, s, true)).join("")}</ul>
    <button class="ajouter" data-a="ajouterExos">${icone("plus")} Ajouter ${s.exos.length ? "un exercice" : "des exercices"}</button>
    ${differe ? `<button class="lien" data-a="propager">${icone("copier")} Mettre aussi ces exercices dans ${suite.length > 1 ? `les ${suite.length} suivantes` : "la suivante"}</button>` : ""}
    ${s.exos.length ? `<div class="pied"><button class="grand creux" data-a="avancer">La faire aujourd'hui</button></div>` : ""}`;
}
ACTIONS.propager = async () => {
  const s = seanceCourante(), l = toutesSeances().filter((x) => x.serie === s.serie && x.date > s.date && !estFaite(x)), avant = copie(l);
  await ecrire(l.map((x) => ["seances", "put", { ...x, exos: s.exos.map((y) => ({ ...y, k: nouvelId() })) }]));
  dessiner();
  dire("Les suivantes ont les mêmes exercices.", () => ecrire(avant.map((x) => ["seances", "put", x])));
};
ACTIONS.avancer = async (b) => {
  const s = D.seances.get(b.dataset.v) || seanceCourante(), avant = s.date;
  s.date = aujourdhui(); ligneOuverte = s.exos.find((l) => !l.fait)?.k ?? null;
  await garder("seances", s);
  if (adresse()[0] === "seance") { dessiner(); scrollTo(0, 0); } else aller("seance-" + s.id);
  dire("Séance mise à aujourd'hui.", () => garder("seances", Object.assign(s, { date: avant })));
};

/* Poser une séance sur un jour en un geste, depuis la semaine */
ACTIONS.poserVite = async (b) => {
  const date = b.dataset.v, modeles = departs();
  let r = null;
  const f = ouvrirFeuille(() => `${enteteFeuille(quand(date))}${grilleGroupes(new Set(), "vite")}
    ${modeles.length ? `<h3>Tes séances</h3><ul class="departs">${modeles.map((m, i) => carteDepart(m, i, "vite")).join("")}</ul>` : ""}
    <button class="lien" data-a="vite" data-v="libre">${icone("plus")} Choisir les exercices moi-même</button>`, { titre: "Ajouter une séance" });
  ACTIONS.vite = (x) => { r = x.dataset.v; fermerFeuille(); };
  await new Promise((ok) => f.apres.push(ok));
  if (r == null) return;
  if (r === "libre") return preparer({ date });
  const m = modeles[r] || { exos: exosPourGroupe(r, toutesSeances(), D.exos), nom: "", type: null };
  const s = nouvelleSeance(date, m.exos.map((x) => nouvelleLigne(x)), { nom: m.nom || "", type: m.type || null });
  await garder("seances", s);
  dessiner();
  dire(`${nomSeance(s, D.exos)}, ${quand(date).toLowerCase()}.`, () => effacer("seances", s.id));
};
