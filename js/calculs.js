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
/* Ce que l'orang-outan lit dans les données. Il constate ou encourage, jamais il ne reproche. */
const EN_LETTRES = ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"];
function lectures(seances, exos, jour) {
  const faites = seances.filter(estFaite).sort(parOrdre), r = [];
  if (!faites.length) return r;
  const suivis = [...new Set(faites.flatMap((s) => lignesFaites(s).map((l) => l.exo)))].filter((id) => exos.get(id)?.mesure === "charge")
    .map((id) => ({ id, nom: exos.get(id).nom, pts: courbeDe(id, faites, exos).filter((p) => joursEntre(p.date, jour) <= 70) })).filter((x) => x.pts.length >= 3);
  const montee = suivis.map((x) => ({ ...x, gain: Math.round((x.pts.at(-1).y - x.pts[0].y) * 100) / 100, part: (x.pts.at(-1).y - x.pts[0].y) / x.pts[0].y })).filter((x) => x.gain > 0).sort((a, b) => b.gain - a.gain || b.part - a.part)[0];
  if (montee) {
    const j = joursEntre(montee.pts[0].date, montee.pts.at(-1).date), n = Math.round(j / 7);
    r.push({ id: "montee", titre: `+${nombre(montee.gain)} kg`, texte: `C'est ce que t'as gagné en ${enPhrase(montee.nom)} depuis ${n >= 2 ? `${EN_LETTRES[n] || n} semaines` : `${j} jours`}.`, ligne: montee.pts.map((p) => p.y), vers: "exo-" + montee.id });
  }
  const record = relireRecords(faites, exos).battus.filter((b) => joursEntre(b.date, jour) <= 7 && b.exo !== montee?.id).at(-1);
  if (record) r.push({ id: "record", titre: `${nombre(record.charge)} kg`, texte: `C'est ton nouveau record en ${enPhrase(exos.get(record.exo)?.nom || "exercice")}.`, vers: "exo-" + record.exo });
  const palier = suivis.map((x) => ({ ...x, ...palierDe(x.id, faites, exos, jour) })).find((x) => x.y && joursEntre(x.pts.at(-1).date, jour) <= 14);
  if (palier) r.push({ id: "palier", titre: `Prêt pour ${nombre(palier.vers)} kg ?`, texte: `Ça fait trois fois que tu passes ${nombre(palier.y)} kg en ${enPhrase(palier.nom)}, tu peux monter.`, vers: "exo-" + palier.id });
  const travail = dernierTravail(faites, exos);
  const repose = GROUPES.filter((g) => travail[g.id]?.fois >= 2 && g.id !== "cardio").map((g) => ({ g, j: joursEntre(travail[g.id].date, jour) })).filter((x) => x.j >= 6 && x.j <= 60).sort((a, b) => b.j - a.j)[0];
  if (repose) {
    const prevue = seances.filter((s) => s.date >= jour && !estFaite(s) && groupesSeance(s, exos)[0]?.id === repose.g.id).sort(parOrdre)[0];
    r.push({ id: "repos", titre: repose.g.nom, texte: prevue ? `T'y as pas touché depuis ${repose.j} jours, donc ta séance ${prevue.date === jour ? "d'aujourd'hui" : `de ${lireDate(prevue.date).toLocaleDateString("fr-FR", { weekday: "long" })}`} tombe bien.` : `T'y as pas touché depuis ${repose.j} jours, pense à y retourner.` });
  }
  const suite = semainesDaffilee(faites, jour);
  if (suite >= 2) r.push({ id: "suite", titre: `${suite} semaines`, texte: "que tu viens sans en rater une seule, lâche rien." });
  const jours = [0, 0, 0, 0, 0, 0, 0];
  for (const s of faites) jours[(lireDate(s.date).getDay() + 6) % 7]++;
  const m = Math.max(...jours);
  if (faites.length >= 6 && jours.filter((x) => x === m).length === 1 && m / faites.length >= .3)
    r.push({ id: "jour", titre: `Le ${["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"][jours.indexOf(m)]}`, texte: `C'est ton jour, t'as fait ${m} séances sur ${faites.length} ce jour-là.`, barres: jours });
  if (!r.length) r.push({ id: "debut", titre: "Bon début", texte: "Encore une séance ou deux et j'aurai des choses à te dire." });
  return r;
}

/* Semaines d'affilée avec au moins une séance. La semaine en cours ne casse rien. */
function semainesDaffilee(seances, jour) {
  const semaines = new Set(seances.filter(estFaite).map((s) => lundiDe(s.date)));
  let l = lundiDe(jour), n = 0;
  if (!semaines.has(l)) l = plusJours(l, -7);
  while (semaines.has(l)) { n++; l = plusJours(l, -7); }
  return n;
}

/* La matrice statistique : sa force estimée sur chaque partie du corps, comparée aux gens qui s'entraînent.
   Repères arrondis d'après les tableaux publics de strengthlevel.com : [charge maximale médiane d'un homme de 78 kg, celle d'une femme de 66 kg, écart].
   Les haltères se notent pour un seul haltère. Au poids du corps, le repère compte la personne et le poids ajouté.
   Les machines changent d'une salle à l'autre, elles pèsent donc deux fois moins dans le résultat. */
const AXES = {
  pecs: { nom: "Pecs", les: "les pecs", libre: { "developpe-couche": [96, 51, .4], "developpe-incline": [86, 43, .42], "developpe-couche-halteres": [38, 20, .45], dips: [127, 83, .24] }, machine: { "chest-press": [86, 38, .5], "pec-deck": [85, 40, .48] } },
  epaules: { nom: "Épaules", les: "les épaules", libre: { "developpe-militaire": [63, 33, .38], "developpe-epaules-halteres": [30, 15, .44], "elevations-laterales": [16, 9, .52] }, machine: { "shoulder-press": [73, 31, .55] } },
  bras: { nom: "Bras", les: "les bras", libre: { "curl-barre": [45, 24, .48], "curl-halteres": [21, 12, .55], "curl-marteau": [23, 12, .46], "curl-pupitre": [43, 25, .46] }, machine: { "triceps-corde": [44, 25, .53] } },
  cuisses: { nom: "Cuisses", les: "les cuisses", libre: { squat: [131, 76, .39] }, machine: { presse: [227, 151, .47], "hack-squat": [152, 92, .52] } },
  fessiers: { nom: "Fessiers et ischios", les: "les fessiers et les ischios", libre: { "souleve-de-terre": [154, 91, .37], "souleve-roumain": [123, 69, .39], "hip-thrust": [140, 102, .52] }, machine: { "leg-curl": [80, 49, .43] } },
  dos: { nom: "Dos", les: "le dos", libre: { "rowing-barre": [87, 44, .4], tractions: [109, 74, .2], "t-bar": [81, 44, .47], "rowing-haltere": [41, 22, .44] }, machine: { "tirage-vertical": [82, 47, .36], "tirage-horizontal": [84, 48, .39] } },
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
  const f = profil.sexe === "f", echelle = Math.pow(profil.poids / (f ? 66 : 78), .8) * forceSelonAge(profil.age, profil.sexe);
  for (const [id, axe] of Object.entries(AXES)) {
    let total = 0, parts = 0; const exos = [];
    for (const [part, liste] of [[1, axe.libre], [.5, axe.machine]]) for (const [exo, [h, fe, ecart]] of Object.entries(liste)) {
      if (!tops[exo]) continue;
      const t = tops[exo], moyenne = (f ? fe : h) * echelle;
      total += part * Math.log(t.max / moyenne) / ecart; parts += part;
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
