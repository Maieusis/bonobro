/* Tous les calculs, sans rien toucher à l'écran ni au stockage.
   Une séance : { id, date: "AAAA-MM-JJ", cree, nom, type, validee, exos: [ligne] }
   Une ligne  : { k, exo, fait, series, reps, charge, lest, secondes, minutes } */
const BANANES_EXO = 2;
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
  ? BANANES_EXO * lignesFaites(s).length + BANANES_RECORD * battus.filter((r) => r.seance === s.id).length : 0;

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

/* Les grandes catégories d'une séance, de la plus présente à la moins présente */
function groupesSeance(s, exos) {
  const n = {}, faites = lignesFaites(s);
  for (const l of s.validee && faites.length ? faites : s.exos) {
    const m = exos.get(l.exo)?.principaux[0];
    if (m && MUSCLES[m]) n[MUSCLES[m].groupe] = (n[MUSCLES[m].groupe] || 0) + 1;
  }
  return GROUPES.filter((g) => n[g.id]).sort((a, b) => n[b.id] - n[a.id]);
}
function nomSeance(s, exos) {
  if (s.nom) return s.nom;
  const tops = groupesSeance(s, exos).slice(0, 2).map((g) => g.nom);
  if (!tops.length) return "Séance";
  return tops.length === 1 ? tops[0] : `${tops[0]} et ${tops[1].toLowerCase()}`;
}
/* Un ou deux mots, pour tenir dans une petite case de calendrier */
function nomCourt(s, exos) {
  if (s.nom && s.nom.length <= 8) return [s.nom];
  const tops = groupesSeance(s, exos).slice(0, 2).map((g) => g.court);
  return tops.length ? tops : ["Séance"];
}

/* Kilos soulevés : séries × répétitions × charge, sur les exercices où une charge est notée */
const kilosDe = (s) => lignesFaites(s).reduce((t, l) => t + (l.charge && l.series && l.reps ? l.series * l.reps * l.charge : 0), 0);

/* Dernier jour où chaque catégorie a été travaillée comme muscle principal, et combien de fois */
function dernierTravail(seances, exos) {
  const r = {};
  for (const s of [...seances].sort(parOrdre)) {
    const vus = new Set(lignesFaites(s).flatMap((l) => (exos.get(l.exo)?.principaux || []).map((m) => MUSCLES[m]?.groupe)));
    for (const g of vus) if (g) r[g] = { date: s.date, fois: (r[g]?.fois || 0) + 1 };
  }
  return r;
}
const joursEntre = (a, b) => Math.round((lireDate(b) - lireDate(a)) / 864e5);

/* La meilleure valeur de chaque séance pour un exercice, dans l'ordre des dates */
const SUIVI = { charge: ["charge", "kg"], corps: ["reps", "répétitions"], temps: ["secondes", "s"], cardio: ["minutes", "min"] };
function courbeDe(id, seances, exos) {
  const champ = SUIVI[exos.get(id)?.mesure || "charge"][0], r = [];
  for (const s of [...seances].sort(parOrdre)) for (const l of lignesFaites(s)) {
    if (l.exo !== id || l[champ] == null) continue;
    const d = r.at(-1), p = { date: s.date, y: l[champ], series: l.series, reps: l.reps, ligne: l };
    if (d?.date === s.date) { if (p.y > d.y) r[r.length - 1] = p; } else r.push(p);
  }
  return r;
}

/* Trois séances solides au même poids : il est prêt pour un peu plus lourd. Rend ce poids et le suivant, ou null. */
function palierDe(id, seances, exos, jour) {
  const e = exos.get(id), d = courbeDe(id, seances, exos).slice(-3);
  if (e?.mesure !== "charge" || d.length < 3 || joursEntre(d[2].date, jour) > 28) return null;
  const { y, reps, series } = d[0];
  return d.every((p) => p.y === y && p.reps >= reps && p.series >= series) ? { y, vers: y + (e.pas || (y < 15 ? 1 : 2)) } : null;
}
/* Machine prise : les exercices qui travaillent le même muscle, ceux qu'il fait déjà d'abord, puis les plus proches */
function remplacants(id, seances, exos, sauf = [], combien = 2) {
  const e = exos.get(id), fois = comptes(seances);
  if (!e) return [];
  const communs = (l, m) => l.filter((x) => m.includes(x)).length, groupe = (x) => MUSCLES[x.principaux[0]]?.groupe;
  // Un exercice qui fait travailler d'autres muscles en plus ressemble moins à un exercice qui n'en vise qu'un
  const proche = (x) => { const p = communs(x.principaux, e.principaux), c = communs(x.secondaires, e.secondaires); return (p ? 4 : 0) + x.principaux.includes(e.principaux[0]) + 2 * p + .5 * c - .3 * (x.secondaires.length + e.secondaires.length - 2 * c) - .3 * (x.principaux.length + e.principaux.length - 2 * p) + (x.mesure === e.mesure ? .5 : 0); };
  return [...exos.values()].filter((x) => x.id !== id && !x.masque && !sauf.includes(x.id) && groupe(x) === groupe(e) && (communs(x.principaux, e.principaux) || proche(x) > 0))
    .sort((a, b) => !!communs(b.principaux, e.principaux) - !!communs(a.principaux, e.principaux) || !!fois[b.id] - !!fois[a.id] || proche(b) - proche(a) || (fois[b.id] || 0) - (fois[a.id] || 0) || CLASSIQUES.includes(b.id) - CLASSIQUES.includes(a.id)).slice(0, combien);
}
/* Combien de fois il a fait chaque exercice */
function comptes(seances) {
  const n = {};
  for (const s of seances) for (const l of lignesFaites(s)) n[l.exo] = (n[l.exo] || 0) + 1;
  return n;
}

const enPhrase = (nom) => nom.charAt(0).toLowerCase() + nom.slice(1);
const EN_LETTRES = ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"];

/* Semaines d'affilée avec au moins une séance. La semaine en cours ne casse rien. */
function semainesDaffilee(seances, jour) {
  const semaines = new Set(seances.filter(estFaite).map((s) => lundiDe(s.date)));
  let l = lundiDe(jour), n = 0;
  if (!semaines.has(l)) l = plusJours(l, -7);
  while (semaines.has(l)) { n++; l = plusJours(l, -7); }
  return n;
}

/* La matrice statistique : sa force estimée sur chaque partie du corps, comparée aux gens qui s'entraînent.
   Chaque repère est la moyenne de trois bases indépendantes, relevées le 25 décembre 2026 : Strength Level (niveau intermédiaire), Gravitus (médiane
   au même poids de corps) et Symmetric Strength (médiane des membres). Le soulevé roumain n'est que dans les deux premières, les dips et les tractions
   que dans la première et la dernière. Entre les bases, l'écart avec le repère est de 10 % au plus. Un exercice connu d'une seule base n'entre pas ici : c'est le cas des curls,
   des haltères et des machines.
   [charge maximale d'un homme de 80 kg, celle d'une femme de 63 kg, écart type]. Au poids du corps, le repère compte la personne et le poids ajouté. */
const AXES = {
  pecs: { nom: "Pecs", les: "les pecs", exos: { "developpe-couche": [98, 46, .3], "developpe-incline": [83, 38, .3], dips: [126, 76, .2] } },
  epaules: { nom: "Épaules", les: "les épaules", exos: { "developpe-militaire": [60, 30, .3] } },
  cuisses: { nom: "Cuisses", les: "les cuisses", exos: { squat: [125, 73, .33] } },
  fessiers: { nom: "Fessiers et ischios", les: "les fessiers et les ischios", exos: { "souleve-de-terre": [148, 86, .33], "souleve-roumain": [122, 68, .38] } },
  dos: { nom: "Dos", les: "le dos", exos: { "rowing-barre": [87, 45, .32], tractions: [110, 69, .2] } },
};
/* Le profil : { sexe: "h" ou "f", poids, naissance (année, facultative) }. Rend null s'il manque de quoi comparer. */
function lireProfil(p) {
  const annee = new Date().getFullYear();
  if (!["h", "f"].includes(p?.sexe) || !(p.poids >= 30 && p.poids <= 250)) return null;
  return { sexe: p.sexe, poids: p.poids, age: p.naissance >= annee - 99 && p.naissance <= annee - 12 ? annee - p.naissance : null };
}
/* Ce qu'on garde de sa force avec l'âge, par rapport à 35 ans (haltérophiles vétérans, étude PMC7028478) */
function forceSelonAge(age, sexe) {
  if (!age || age <= 35) return 1;
  if (age <= 40) return 1 - .01 * (age - 35);
  return Math.max(.4, .95 - (age - 40) * (sexe === "f" ? .0175 : .0115));
}
/* Charge maximale estimée à partir d'une série (formule d'Epley). Au-delà de 15 répétitions, elle ne veut plus rien dire. */
const maxEstime = (kg, reps) => reps > 1 ? kg * (1 + Math.min(reps, 15) / 30) : kg;
/* Sa meilleure série à côté de ce que la moyenne ferait : la même chose, avec le même nombre de répétitions.
   Au poids du corps et sans poids ajouté, on compare le nombre de répétitions. */
function contreMoyenne({ ligne, kg, corps }, moyenne, poids) {
  const aReps = moyenne / maxEstime(1, ligne.reps);
  if (corps && !ligne.lest) return { toi: ligne.reps, eux: Math.max(0, Math.round(30 * (moyenne / poids - 1))), unite: "rép.", reps: null };
  if (corps) return { toi: ligne.lest, eux: Math.max(0, Math.round(aReps - poids)), unite: "kg", reps: ligne.reps };
  return { toi: kg, eux: aReps < 15 ? Math.round(aReps * 2) / 2 : Math.round(aReps), unite: "kg", reps: ligne.reps };
}
/* Pour chaque axe : z, l'écart avec la médiane (0 = au milieu), et les exercices qui ont compté. */
function pointsForts(seances, profil, jour) {
  const debut = plusJours(jour, -120), tops = {}, r = {};
  for (const s of seances) if (s.date >= debut && s.date <= jour) for (const l of lignesFaites(s)) {
    const corps = l.exo === "tractions" || l.exo === "dips", kg = corps ? (l.reps ? profil.poids + (l.lest || 0) : 0) : l.charge;
    if (!kg) continue;
    const max = maxEstime(kg, l.reps);
    if (!(tops[l.exo]?.max >= max)) tops[l.exo] = { max, ligne: l, kg, corps };
  }
  const f = profil.sexe === "f", echelle = Math.pow(profil.poids / (f ? 63 : 80), f ? .55 : .8) * forceSelonAge(profil.age, profil.sexe);
  for (const [id, axe] of Object.entries(AXES)) {
    let total = 0, parts = 0; const exos = [];
    for (const [exo, [h, fe, ecart]] of Object.entries(axe.exos)) {
      if (!tops[exo]) continue;
      const t = tops[exo], moyenne = (f ? fe : h) * echelle;
      total += Math.log(t.max / moyenne) / ecart; parts++;
      exos.push({ exo, ligne: t.ligne, ...contreMoyenne(t, moyenne, profil.poids) });
    }
    if (parts) { const z = Math.max(-3, Math.min(3, total / parts)); r[id] = { z, exos }; }
  }
  return r;
}
/* Son point fort, et l'endroit où il a le plus à gagner. Rien si tout se tient : dans ce cas, il est équilibré. */
function fortEtFaible(points) {
  const l = Object.entries(points).sort((a, b) => b[1].z - a[1].z);
  if (l.length < 3) return null;
  return l[0][1].z - l.at(-1)[1].z < .5 ? { equilibre: true } : { fort: l[0][0], faible: l.at(-1)[0] };
}
