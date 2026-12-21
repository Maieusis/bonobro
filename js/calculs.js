/* Tous les calculs, sans rien toucher à l'écran ni au stockage.
   Une séance : { id, date: "AAAA-MM-JJ", cree, nom, type, validee, exos: [ligne] }
   Une ligne  : { k, exo, fait, series, reps, charge, lest, secondes, minutes } */
const BANANES_SEANCE = 10;
const BANANES_RECORD = 5;
const POIDS_SECONDAIRE = 0.25;

const GRADES = [
  { nom: "Nouveau venu", seuil: 0 },
  { nom: "Habitué", seuil: 30 },
  { nom: "Costaud", seuil: 100 },
  { nom: "Solide", seuil: 200 },
  { nom: "Cogneur", seuil: 350 },
  { nom: "Pilier de la salle", seuil: 550 },
  { nom: "Patron", seuil: 800 },
  { nom: "Chef de bande", seuil: 1200 },
  { nom: "Légende", seuil: 1700 },
  { nom: "Roi de la jungle", seuil: 2500 },
];

/* Dates : toujours en heure locale, jamais en UTC */
const deuxChiffres = (n) => String(n).padStart(2, "0");
const cleDate = (d) => `${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}-${deuxChiffres(d.getDate())}`;
const lireDate = (cle) => { const [a, m, j] = cle.split("-").map(Number); return new Date(a, m - 1, j); };
const aujourdhui = () => cleDate(new Date());
const plusJours = (cle, n) => { const d = lireDate(cle); d.setDate(d.getDate() + n); return cleDate(d); };
const lundiDe = (cle) => plusJours(cle, -((lireDate(cle).getDay() + 6) % 7));

const parOrdre = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.cree || 0) - (b.cree || 0);
const lignesFaites = (s) => s.exos.filter((l) => l.fait);
const estFaite = (s) => s.exos.some((l) => l.fait);
const chargeDe = (l) => l.charge ?? l.lest ?? null;
const aDesValeurs = (l) => Object.keys(CHAMPS).some((c) => l[c] != null);

/* Dernière performance réellement faite sur un exercice */
function memoire(exoId, seances, saufLigne) {
  const triees = [...seances].sort(parOrdre);
  for (let i = triees.length - 1; i >= 0; i--)
    for (const l of triees[i].exos)
      if (l.exo === exoId && l.fait && l.k !== saufLigne && aDesValeurs(l)) return l;
  return null;
}

/* Ce qu'une ligne affiche : ses propres valeurs, sinon la dernière performance */
function valeurs(ligne, seances) {
  if (aDesValeurs(ligne)) return ligne;
  if (ligne.fait) return {};
  return memoire(ligne.exo, seances, ligne.k) || {};
}

const nombre = (n) => String(Math.round(n * 100) / 100).replace(".", ",");

function resume(v, mesure) {
  if (mesure === "cardio") return v.minutes != null ? `${nombre(v.minutes)} min` : "";
  if (mesure === "temps") return v.secondes != null ? `${v.series} × ${nombre(v.secondes)} s` : "";
  if (v.series == null || v.reps == null) return "";
  const base = `${v.series} × ${v.reps}`;
  if (mesure === "corps") return v.lest ? `${base} avec ${nombre(v.lest)} kg` : base;
  return v.charge != null ? `${base} à ${nombre(v.charge)} kg` : base;
}

/* Relit tout l'historique dans l'ordre : records en cours et records battus.
   La première charge notée sert de point de départ, ce n'est pas un record battu. */
function relireRecords(seances, exos) {
  const meilleurs = {}, battus = [];
  for (const e of exos.values()) if (e.recordManuel) meilleurs[e.id] = { charge: e.recordManuel, manuel: true };
  for (const s of [...seances].sort(parOrdre)) {
    const duJour = {};
    for (const l of lignesFaites(s)) {
      const c = chargeDe(l);
      if (c) duJour[l.exo] = Math.max(duJour[l.exo] || 0, c);
    }
    for (const [exo, charge] of Object.entries(duJour)) {
      const avant = meilleurs[exo];
      if (avant && charge <= avant.charge) continue;
      if (avant) battus.push({ seance: s.id, date: s.date, exo, charge, avant: avant.charge });
      meilleurs[exo] = { charge, date: s.date };
    }
  }
  return { meilleurs, battus };
}

const bananesDe = (s, battus) => s.validee && estFaite(s)
  ? BANANES_SEANCE + BANANES_RECORD * battus.filter((r) => r.seance === s.id).length : 0;

function bananes(seances, exos) {
  const { battus } = relireRecords(seances, exos);
  let total = 0;
  for (const s of seances) total += bananesDe(s, battus);
  return total;
}

function gradeDe(total) {
  let i = 0;
  while (GRADES[i + 1] && total >= GRADES[i + 1].seuil) i++;
  return { rang: i, ...GRADES[i], suivant: GRADES[i + 1] || null };
}

/* Un exercice ajoute 1 à ses muscles principaux et un quart aux secondaires.
   Pour une grande catégorie, il compte une seule fois, avec sa part la plus forte. */
function repartition(seances, exos) {
  const groupes = {}, muscles = {};
  for (const s of seances) for (const l of lignesFaites(s)) {
    const e = exos.get(l.exo);
    if (!e) continue;
    const parts = {};
    for (const m of e.secondaires) parts[m] = POIDS_SECONDAIRE;
    for (const m of e.principaux) parts[m] = 1;
    const parGroupe = {};
    for (const [m, p] of Object.entries(parts)) {
      if (!MUSCLES[m]) continue;
      muscles[m] = (muscles[m] || 0) + p;
      const g = MUSCLES[m].groupe;
      parGroupe[g] = Math.max(parGroupe[g] || 0, p);
    }
    for (const [g, p] of Object.entries(parGroupe)) groupes[g] = (groupes[g] || 0) + p;
  }
  return { groupes, muscles };
}

/* Nom affiché quand la séance n'en a pas : les catégories les plus présentes */
function nomSeance(s, exos) {
  if (s.nom) return s.nom;
  const n = {};
  for (const l of s.exos) {
    const m = exos.get(l.exo)?.principaux[0];
    if (m && MUSCLES[m]) n[MUSCLES[m].groupe] = (n[MUSCLES[m].groupe] || 0) + 1;
  }
  const tops = GROUPES.filter((g) => n[g.id]).sort((a, b) => n[b.id] - n[a.id]).slice(0, 2).map((g) => g.nom);
  if (!tops.length) return "Séance";
  return tops.length === 1 ? tops[0] : `${tops[0]} et ${tops[1].toLowerCase()}`;
}

/* Semaines d'affilée avec au moins une séance. La semaine en cours ne casse rien. */
function semainesDaffilee(seances, jour) {
  const semaines = new Set(seances.filter(estFaite).map((s) => lundiDe(s.date)));
  let l = lundiDe(jour), n = 0;
  if (!semaines.has(l)) l = plusJours(l, -7);
  while (semaines.has(l)) { n++; l = plusJours(l, -7); }
  return n;
}

if (typeof module !== "undefined") module.exports = { memoire, valeurs, resume, relireRecords, bananes, bananesDe, gradeDe, repartition, nomSeance, semainesDaffilee, plusJours, lundiDe, cleDate, lireDate, GRADES };
