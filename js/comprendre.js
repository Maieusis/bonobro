/* Comprendre ce qu'il écrit ou dicte : un nom d'exercice, même abrégé ou mal tapé, ou toute une séance d'un coup,
   comme « dc 80 4x10, tractions, curl 25 ». Aucun accès à l'écran ni au stockage. */
/* Les autres noms d'un exercice. Écrits sans accent, en minuscules. */
const SURNOMS = {
  "developpe-couche": ["couche", "bench press"], "developpe-couche-halteres": ["couche halteres"],
  "developpe-incline": ["developpe couche incline", "couche incline"], "developpe-incline-halteres": ["developpe couche incline halteres", "couche incline halteres"],
  "developpe-decline": ["developpe couche decline"], "chest-press": ["chest press", "presse pecs", "developpe machine", "developpe couche machine"],
  "pec-deck": ["butterfly", "papillon", "pec fly", "ecarte machine"], "ecarte-halteres": ["ecarte", "ecarte couche"], "poulie-vis-a-vis": ["poulies", "ecarte poulie", "cable crossover", "vis a vis"],
  pompes: ["push up"], tractions: ["pull up", "tractions pronation"], "tractions-supination": ["chin up", "tractions supination"],
  "tirage-vertical": ["tirage poulie", "tirage poulie haute", "tirage poitrine", "tirage dos", "lat pulldown"], "tirage-horizontal": ["tirage poulie basse", "rowing poulie", "rowing assis"],
  "rowing-haltere": ["rowing unilateral", "rowing un bras"], "t-bar": ["t bar"], "pull-over-poulie": ["pull over", "pullover"], shrugs: ["shrugs", "haussements epaules"],
  "souleve-de-terre": ["souleve"], "extensions-lombaires": ["lombaires", "hyperextensions", "banc lombaires"], "developpe-militaire": ["militaire", "developpe epaules", "overhead press"],
  "developpe-epaules-halteres": ["developpe militaire halteres"], "shoulder-press": ["shoulder press", "presse epaules", "developpe epaules machine"],
  "elevations-laterales": ["laterales", "lateral raises"], "elevations-laterales-poulie": ["laterales poulie"], "elevations-frontales": ["frontales"], oiseau: ["oiseau", "rear delt"], "face-pull": ["facepull"],
  "curl-pupitre": ["pupitre", "larry scott"], "curl-marteau": ["marteau", "hammer curl"], "triceps-poulie": ["triceps poulie", "pushdown"], "triceps-corde": ["triceps corde", "corde triceps"],
  "barre-au-front": ["barre front", "skull crusher"], "triceps-nuque": ["triceps nuque", "extensions nuque"], "developpe-serre": ["developpe serre", "couche serre", "prise serree"],
  "squat-avant": ["front squat"], "squat-guide": ["smith", "squat machine"], presse: ["presse", "leg press", "presse jambes", "presse cuisses"], "squat-bulgare": ["fentes bulgares", "bulgare"],
  "leg-extension": ["extension jambes", "extension quadriceps"], "leg-curl": ["ischios machine"], "souleve-roumain": ["roumain", "souleve roumain", "rdl", "souleve jambes tendues"], "hip-thrust": ["hip trust", "pont fessier"],
  "machine-adducteurs": ["adducteurs"], "machine-abducteurs": ["abducteurs"], "mollets-debout": ["mollets"], crunch: ["abdos"], "releves-jambes": ["leg raises"],
  gainage: ["planche", "gainage"], "gainage-lateral": ["planche laterale"], roulette: ["ab wheel"], tapis: ["course", "courir", "footing", "tapis"], velo: ["velo"], elliptique: ["elliptique"], escaliers: ["stepper", "escaliers"], corde: ["corde sauter"],
};
/* Des mots qui en valent d'autres, où qu'ils soient dans la phrase */
const ABREVIATIONS = { dc: "developpe couche", bench: "developpe couche", di: "developpe incline", dm: "developpe militaire", dev: "developpe", sdt: "souleve terre", deadlift: "souleve terre", db: "halteres", tri: "triceps", pullup: "tractions", pullups: "tractions", pushups: "pompes", ohp: "developpe militaire" };
const MOTS_VIDES = new Set("a au aux de du des d l la le les en et avec sur pour un une j ai fait fais mon ma mes puis ensuite apres chaque par c est ete".split(" "));
const CHIFFRES_DITS = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100 };

const enClair = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, " ");
const motsUtiles = (t) => enClair(t).replace(/[^a-z0-9]+/g, " ").trim().split(" ").flatMap((m) => (ABREVIATIONS[m] || m).split(" ")).filter((m) => m && !MOTS_VIDES.has(m));

/* Nombre de lettres à changer pour passer d'un mot à l'autre, deux lettres inversées comptant pour une */
function ecart(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
const sansS = (m) => m.length > 3 ? m.replace(/s$/, "") : m;
function coutMot(dit, vrai) {
  const a = sansS(dit), b = sansS(vrai);
  if (a === b) return 0;
  if (a.length >= 2 && b.startsWith(a)) return .3;
  const permis = a.length >= 8 ? 2 : a.length >= 4 ? 1 : 0;
  if (!permis || Math.abs(a.length - b.length) > permis) return Infinity;
  const e = ecart(a, b);
  return e <= permis ? .5 * e : Infinity;
}
/* 0 : c'est exactement ce nom. Plus c'est haut, moins ça ressemble. Infinity : un mot ne va pas du tout. */
function coutNom(mots, nom) {
  const libres = [...nom];
  // « curl » veut dire curl barre plutôt que leg curl : le premier mot compte un peu plus
  let total = nom.length && coutMot(mots[0], nom[0]) < Infinity ? 0 : .2;
  for (const m of mots) {
    let i = -1, c = Infinity;
    libres.forEach((x, k) => { const y = coutMot(m, x); if (y < c) { c = y; i = k; } });
    if (i < 0) return Infinity;
    total += c; libres.splice(i, 1);
  }
  return total + .5 * libres.length;
}
const nomsConnus = new Map();
const formesDe = (e) => { const cle = e.id + e.nom; if (!nomsConnus.has(cle)) nomsConnus.set(cle, [e.nom, ...(SURNOMS[e.id] || [])].map(motsUtiles)); return nomsConnus.get(cle); };
/* Les exercices qui répondent à ces mots, du plus ressemblant au moins ressemblant. fois : combien de fois il a fait chacun. */
function ressemblances(mots, liste, fois = {}) {
  if (!mots.length) return [];
  return liste.map((e) => ({ e, cout: Math.min(...formesDe(e).map((f) => coutNom(mots, f))) })).filter((x) => x.cout < Infinity)
    .sort((a, b) => a.cout - b.cout || (fois[b.e.id] || 0) - (fois[a.e.id] || 0) || CLASSIQUES.includes(b.e.id) - CLASSIQUES.includes(a.e.id));
}

/* Les chiffres d'un exercice : 4x10, 4 séries de 10, 80 kg, 30 s, 20 min, ou des nombres seuls */
const NOMBRE = "(\\d+(?:\\.\\d+)?)";
const FORMES_CHIFFRES = [
  [new RegExp(`${NOMBRE} ?(?:x|fois) ?${NOMBRE} ?(?:x|fois|a) ?${NOMBRE}(?: ?(?:kg|kgs|kilos?|k)\\b)?`), (r, a, b, c) => { r.series = a; r.reps = b; r.charge = c; }],
  [new RegExp(`${NOMBRE} ?(?:kg|kgs|kilos?|k)\\b`), (r, a) => { r.charge = a; }],
  [new RegExp(`${NOMBRE} ?(?:x|fois) ?${NOMBRE} ?(?:s|sec|secondes?)\\b`), (r, a, b) => { r.series = a; r.secondes = b; }],
  [new RegExp(`${NOMBRE} ?(?:x|fois) ?${NOMBRE}`), (r, a, b) => { if (a >= 20 && a > b) { r.charge = a; r.reps = b; } else { r.series = a; r.reps = b; } }],
  [new RegExp(`${NOMBRE} ?series?(?: (?:de|a))? ?${NOMBRE}`), (r, a, b) => { r.series = a; r.reps = b; }],
  [new RegExp(`${NOMBRE} ?series?\\b`), (r, a) => { r.series = a; }],
  [new RegExp(`${NOMBRE} ?(?:reps?|repetitions?)\\b`), (r, a) => { r.reps = a; }],
  [new RegExp(`${NOMBRE} ?(?:min|mn|minutes?)\\b`), (r, a) => { r.minutes = a; }],
  [new RegExp(`${NOMBRE} ?(?:s|sec|secondes?)\\b`), (r, a) => { r.secondes = a; }],
];
/* Un nombre suivi de son unité. Sert aussi à voir où un exercice s'arrête et où le suivant commence. */
const UNITES = /^(x|fois|kg|kgs|kilos?|k|series?|reps?|repetitions?|min|mn|minutes?|s|sec|secondes?)$/;
function lireChiffres(texte) {
  const r = {};
  let t = texte;
  for (const [re, noter] of FORMES_CHIFFRES) { const m = t.match(re); if (m) { noter(r, ...m.slice(1).map(Number)); t = t.replace(m[0], " "); } }
  const seuls = [];
  t = t.replace(/(^| )(\d+(?:\.\d+)?)(?= |$)/g, (_, a, n) => { seuls.push(+n); return " "; });
  return { r, seuls, reste: t };
}
/* Range les nombres dans les bonnes cases, selon la façon de noter l'exercice */
function chiffresPour(e, { r, seuls }) {
  const v = {}, s = [...seuls];
  if (e.mesure === "cardio") v.minutes = r.minutes ?? s.shift();
  else if (e.mesure === "temps") { v.series = r.series; v.secondes = r.secondes ?? (r.minutes ? r.minutes * 60 : r.reps ?? s.shift()); }
  else {
    v.series = r.series; v.reps = r.reps;
    if (e.mesure === "corps") { v.lest = r.charge; v.reps ??= s.shift(); } else { v.charge = r.charge ?? s.shift(); v.reps ??= s.shift(); }
  }
  for (const c of Object.keys(v)) {
    const { min, max, decimal } = CHAMPS[c];
    if (v[c] == null || v[c] < min || v[c] > max || !v[c]) delete v[c]; else if (!decimal) v[c] = Math.round(v[c]);
  }
  return v;
}

/* Coupe une suite de mots en exercices, quand il n'a mis ni virgule ni chiffre entre deux : « tractions curl barre » */
function couper(mots, liste, fois) {
  const n = mots.length, mieux = [{ cout: 0, parts: [] }];
  if (n > 14) return [mots];
  for (let i = 1; i <= n; i++) for (let j = Math.max(0, i - 7); j < i; j++) {
    if (!mieux[j]) continue;
    const t = ressemblances(mots.slice(j, i), liste, fois)[0];
    if (!t) continue;
    const cout = mieux[j].cout + t.cout + 1.1;
    if (!mieux[i] || cout < mieux[i].cout) mieux[i] = { cout, parts: [...mieux[j].parts, mots.slice(j, i)] };
  }
  return mieux[n]?.parts || [mots];
}
/* Rend un élément par exercice : { dit, id, autres, vals }. id est null s'il ne reconnaît rien, autres liste les exercices possibles quand il hésite. */
function comprendre(texte, liste, fois = {}) {
  const t = enClair(texte).replace(/[×*]/g, "x").replace(/(\d),(\d)(?!\d* ?x)/g, "$1.$2").replace(/(\d)\s*x\s*(?=\d)/g, "$1x").replace(/\b[a-z]+\b/g, (m) => CHIFFRES_DITS[m] ?? m);
  const bouts = [];
  for (const morceau of t.split(/[,;\n+]|\.(?!\d)|\b(?:puis|ensuite|et)\b/)) {
    // Un mot après des chiffres commence l'exercice suivant : « couché 80 tractions »
    let ici = [], mot = false, chiffre = false;
    for (const x of morceau.replace(/(\d)(kg|kgs|kilos?|k|min|mn|sec|s)\b/g, "$1 $2").replace(/[^a-z0-9. ]+/g, " ").trim().split(/\s+/).filter(Boolean)) {
      const nombre = /^\d/.test(x), neutre = UNITES.test(x) || MOTS_VIDES.has(x);
      if (!nombre && !neutre) { if (mot && chiffre) { bouts.push(ici); ici = []; chiffre = false; } mot = true; }
      if (nombre && mot) chiffre = true;
      ici.push(x);
    }
    if (ici.length) bouts.push(ici);
  }
  const r = [];
  for (const b of bouts) {
    const lus = lireChiffres(b.join(" ")), mots = motsUtiles(lus.reste).filter((m) => !UNITES.test(m));
    if (!mots.length) {
      // Des chiffres seuls après une virgule complètent l'exercice d'avant : « couché 80, 4x10 »
      const d = r.at(-1);
      if (d?.id) { const e = liste.find((x) => x.id === d.id); d.vals = { ...chiffresPour(e, lus), ...d.vals }; }
      continue;
    }
    const parts = couper(mots, liste, fois);
    parts.forEach((m, i) => {
      const l = ressemblances(m, liste, fois), un = l[0], dernier = i === parts.length - 1;
      const pareils = un?.cout > 0 ? l.filter((x) => x.cout <= un.cout + .01) : [];
      const connus = pareils.filter((x) => fois[x.e.id]);
      r.push({ dit: m.join(" "), id: un?.e.id || null, autres: pareils.length > 1 && connus.length !== 1 ? pareils.slice(1, 4).map((x) => x.e.id) : [], vals: un && dernier ? chiffresPour(un.e, lus) : {} });
    });
  }
  // Un exercice dit deux fois ne compte qu'une fois
  const vus = new Map();
  return r.filter((x) => { if (!x.id) return true; const d = vus.get(x.id); if (d) { Object.assign(d.vals, x.vals); return false; } vus.set(x.id, x); return true; });
}
/* A-t-il écrit une séance, ou cherche-t-il juste un exercice ? */
const estUnePhrase = (texte, compris) => compris.some((x) => x.id) && (compris.length > 1 || Object.keys(compris[0].vals).length > 0);
