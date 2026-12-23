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

/* Le pari de l'orang-outan : chaque semaine, il parie quelques bananes que tu n'y arriveras pas. Perdre ne coûte rien.
   Tout se recalcule depuis les séances : rien à accepter, rien à enregistrer. Une semaine ne regarde que ce qui la précède. */
const BANANES_PARI = 10;
const PARI_MUSCLE = { pecs: ["aux pecs", "les pecs"], dos: ["au dos", "le dos"], epaules: ["aux épaules", "les épaules"], bras: ["aux bras", "les bras"], jambes: ["aux jambes", "les jambes"], abdos: ["aux abdos", "les abdos"] };
function paris(seances, exos, jour) {
  const faites = seances.filter((s) => s.validee && estFaite(s)).sort(parOrdre), r = [];
  if (!faites.length) return r;
  const { battus } = relireRecords(faites, exos), debut = lundiDe(faites[0].date);
  for (let l = plusJours(debut, 7); l <= lundiDe(jour); l = plusJours(l, 7)) {
    const fin = plusJours(l, 6), avant = faites.filter((s) => s.date < l), la = faites.filter((s) => s.date >= l && s.date <= fin);
    const tour = ((joursEntre("2026-12-28", l) / 7) % 3 + 3) % 3, p = { lundi: l };
    if (tour === 1) {
      const vus = dernierTravail(avant, exos);
      const g = GROUPES.filter((x) => PARI_MUSCLE[x.id] && vus[x.id]?.fois >= 2 && joursEntre(vus[x.id].date, l) >= 5).sort((a, b) => vus[a.id].date < vus[b.id].date ? -1 : 1)[0];
      if (g) Object.assign(p, { type: "muscle", groupe: g.id, gagnante: la.find((s) => lignesFaites(s).some((x) => exos.get(x.exo)?.principaux.some((m) => MUSCLES[m]?.groupe === g.id))) });
    } else if (tour === 2 && battus.some((b) => b.date < l && joursEntre(b.date, l) <= 42)) {
      const b = battus.find((x) => x.date >= l && x.date <= fin);
      Object.assign(p, { type: "record", gagnante: b && la.find((s) => s.id === b.seance) });
    }
    if (!p.type) {
      const n = Math.min(4, joursEntre(debut, l) / 7), but = Math.min(5, Math.max(2, Math.ceil(avant.filter((s) => s.date >= plusJours(l, -7 * n)).length / n)));
      Object.assign(p, { type: "seances", but, fait: la.length, gagnante: la[but - 1] });
    }
    r.push(p);
  }
  return r;
}
/* Les paris gagnés rapportent à la séance qui les a fait gagner */
const parisGagnes = (seances, exos, jour) => new Map(paris(seances, exos, jour).filter((p) => p.gagnante).map((p) => [p.gagnante.id, p]));
function motDuPari(p) {
  const [au, le] = PARI_MUSCLE[p.groupe] || [], n = EN_LETTRES[p.but];
  if (p.gagnante) return { titre: "Pari gagné", texte: `${{ seances: `${n?.[0].toUpperCase()}${n?.slice(1)} séances cette semaine`, muscle: `Tu as bossé ${le}`, record: "Tu as battu un record" }[p.type]}, voilà tes ${BANANES_PARI} bananes.` };
  return { titre: "Je parie", texte: `${BANANES_PARI} bananes ` + { seances: `que tu fais pas ${n} séances cette semaine.${p.fait ? ` Tu en es à ${EN_LETTRES[p.fait]}.` : ""}`, muscle: `que tu touches pas ${au} cette semaine.`, record: "que tu bats aucun record cette semaine." }[p.type] };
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
    r.push({ id: "montee", titre: `+${nombre(montee.gain)} kg`, texte: `${montee.nom}, en ${n >= 2 ? `${EN_LETTRES[n] || n} semaines` : `${j} jours`}.`, ligne: montee.pts.map((p) => p.y), vers: "exo-" + montee.id });
  }
  const record = relireRecords(faites, exos).battus.filter((b) => joursEntre(b.date, jour) <= 7 && b.exo !== montee?.id).at(-1);
  if (record) r.push({ id: "record", titre: `${nombre(record.charge)} kg`, texte: `C'est ton nouveau record sur cet exercice : ${exos.get(record.exo)?.nom || "exercice"}.`, vers: "exo-" + record.exo });
  const palier = suivis.map((x) => ({ ...x, ...palierDe(x.id, faites, exos, jour) })).find((x) => x.y && joursEntre(x.pts.at(-1).date, jour) <= 14);
  if (palier) r.push({ id: "palier", titre: `Prêt pour ${nombre(palier.vers)} kg ?`, texte: `${palier.nom} : tu as tenu ${nombre(palier.y)} kg trois séances de suite.`, vers: "exo-" + palier.id });
  const travail = dernierTravail(faites, exos);
  const repose = GROUPES.filter((g) => travail[g.id]?.fois >= 2 && g.id !== "cardio").map((g) => ({ g, j: joursEntre(travail[g.id].date, jour) })).filter((x) => x.j >= 6 && x.j <= 60).sort((a, b) => b.j - a.j)[0];
  if (repose) {
    const prevue = seances.filter((s) => s.date >= jour && !estFaite(s) && groupesSeance(s, exos)[0]?.id === repose.g.id).sort(parOrdre)[0];
    r.push({ id: "repos", titre: `${repose.g.nom} : ${repose.j} jours`, texte: prevue ? `sans les travailler, ta séance ${prevue.date === jour ? "d'aujourd'hui" : `de ${lireDate(prevue.date).toLocaleDateString("fr-FR", { weekday: "long" })}`} tombe bien.` : "sans les travailler, tu peux y retourner quand tu veux." });
  }
  const suite = semainesDaffilee(faites, jour);
  if (suite >= 2) r.push({ id: "suite", titre: `${suite} semaines`, texte: "d'affilée avec au moins une séance, continue comme ça." });
  const jours = [0, 0, 0, 0, 0, 0, 0];
  for (const s of faites) jours[(lireDate(s.date).getDay() + 6) % 7]++;
  const m = Math.max(...jours);
  if (faites.length >= 6 && jours.filter((x) => x === m).length === 1 && m / faites.length >= .3)
    r.push({ id: "jour", titre: `Le ${["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"][jours.indexOf(m)]}`, texte: `C'est ton jour préféré, avec ${m} séances sur ${faites.length}.`, barres: jours });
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
