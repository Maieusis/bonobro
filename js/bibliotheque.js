/* Les muscles et les exercices fournis avec l'appli.
   Ne jamais changer un identifiant déjà publié : l'historique s'en sert. */
const GROUPES = [
  { id: "pecs", nom: "Pectoraux", court: "Pecs", muscles: { "pecs-haut": "Haut des pecs", "pecs-bas": "Milieu et bas des pecs" } },
  { id: "dos", nom: "Dos", court: "Dos", muscles: { dorsaux: "Grand dorsal", "milieu-dos": "Milieu du dos", trapezes: "Trapèzes", lombaires: "Bas du dos" } },
  { id: "epaules", nom: "Épaules", court: "Épaules", muscles: { "epaules-avant": "Avant d'épaule", "epaules-cote": "Côté d'épaule", "epaules-arriere": "Arrière d'épaule" } },
  { id: "bras", nom: "Bras", court: "Bras", muscles: { biceps: "Biceps", triceps: "Triceps", "avant-bras": "Avant-bras" } },
  { id: "jambes", nom: "Jambes", court: "Jambes", muscles: { quadriceps: "Quadriceps", ischios: "Ischios", fessiers: "Fessiers", adducteurs: "Adducteurs", mollets: "Mollets" } },
  { id: "abdos", nom: "Abdos", court: "Abdos", muscles: { "grand-droit": "Abdominaux", obliques: "Obliques" } },
  { id: "cardio", nom: "Cardio", court: "Cardio", muscles: { coeur: "Cardio" } },
];
const MUSCLES = {};
for (const g of GROUPES) for (const [id, nom] of Object.entries(g.muscles)) MUSCLES[id] = { id, nom, groupe: g.id };

/* Façons de noter un exercice */
const CHAMPS = {
  series: { nom: "Séries", pas: 1, min: 1, max: 99, defaut: 3 },
  reps: { nom: "Répétitions", pas: 1, min: 1, max: 999, defaut: 10 },
  charge: { nom: "Charge", unite: "kg", pas: 1, min: 0, max: 999, defaut: null, depart: 10, decimal: true },
  lest: { nom: "Poids ajouté", unite: "kg", pas: 1, min: 0, max: 999, defaut: null, depart: 1, decimal: true },
  secondes: { nom: "Durée", unite: "s", pas: 5, min: 5, max: 3600, defaut: 30 },
  semaines: { nom: "Semaines", pas: 1, min: 1, max: 12, defaut: 4 },
  minutes: { nom: "Durée", unite: "min", pas: 1, min: 1, max: 600, defaut: 20 },
};
const MESURES = {
  charge: { nom: "Avec une charge", exemple: "4 × 10 à 60 kg", champs: ["charge", "series", "reps"] },
  corps: { nom: "Au poids du corps", exemple: "3 × 12", champs: ["series", "reps", "lest"] },
  temps: { nom: "En secondes", exemple: "3 × 45 s", champs: ["series", "secondes"] },
  cardio: { nom: "En minutes", exemple: "20 min", champs: ["minutes"] },
};

/* Ce que l'appli propose pour une catégorie tant qu'il n'a rien fait dedans */
const CLASSIQUES = {
  pecs: ["developpe-couche", "developpe-incline-halteres", "poulie-vis-a-vis", "dips"],
  dos: ["tirage-vertical", "rowing-barre", "tirage-horizontal", "face-pull"],
  epaules: ["developpe-epaules-halteres", "elevations-laterales", "oiseau", "shrugs"],
  bras: ["curl-barre", "triceps-corde", "curl-marteau", "barre-au-front"],
  jambes: ["squat", "presse", "leg-curl", "leg-extension", "mollets-debout"],
  abdos: ["crunch-poulie", "releves-jambes", "gainage"],
  cardio: ["tapis"],
};

const BIBLIOTHEQUE = [
  // id, nom, mesure, muscles principaux, muscles secondaires
  ["developpe-couche", "Développé couché", "charge", "pecs-bas", "triceps epaules-avant"],
  ["developpe-couche-halteres", "Développé couché haltères", "charge", "pecs-bas", "triceps epaules-avant"],
  ["developpe-incline", "Développé incliné", "charge", "pecs-haut", "triceps epaules-avant"],
  ["developpe-incline-halteres", "Développé incliné haltères", "charge", "pecs-haut", "triceps epaules-avant"],
  ["developpe-decline", "Développé décliné", "charge", "pecs-bas", "triceps"],
  ["chest-press", "Presse pectoraux (machine)", "charge", "pecs-bas", "triceps epaules-avant"],
  ["ecarte-halteres", "Écarté haltères", "charge", "pecs-bas", "epaules-avant"],
  ["pec-deck", "Butterfly (pec deck)", "charge", "pecs-bas", "epaules-avant"],
  ["poulie-vis-a-vis", "Poulie vis-à-vis", "charge", "pecs-bas", "epaules-avant"],
  ["pompes", "Pompes", "corps", "pecs-bas", "triceps epaules-avant grand-droit"],
  ["dips", "Dips", "corps", "pecs-bas", "triceps epaules-avant"],

  ["tractions", "Tractions", "corps", "dorsaux", "biceps milieu-dos avant-bras"],
  ["tractions-supination", "Tractions paumes vers soi", "corps", "dorsaux", "biceps milieu-dos"],
  ["tirage-vertical", "Tirage vertical", "charge", "dorsaux", "biceps milieu-dos"],
  ["tirage-horizontal", "Tirage horizontal", "charge", "milieu-dos", "dorsaux biceps epaules-arriere"],
  ["rowing-barre", "Rowing barre", "charge", "milieu-dos", "dorsaux biceps lombaires"],
  ["rowing-haltere", "Rowing haltère", "charge", "dorsaux", "milieu-dos biceps"],
  ["rowing-machine", "Rowing (machine)", "charge", "milieu-dos", "dorsaux biceps"],
  ["t-bar", "Rowing T-bar", "charge", "milieu-dos", "dorsaux biceps lombaires"],
  ["pull-over-poulie", "Pull-over à la poulie", "charge", "dorsaux", "triceps"],
  ["shrugs", "Haussements d'épaules (shrugs)", "charge", "trapezes", "avant-bras"],
  ["souleve-de-terre", "Soulevé de terre", "charge", "lombaires fessiers", "ischios quadriceps trapezes avant-bras"],
  ["extensions-lombaires", "Extensions au banc à lombaires", "corps", "lombaires", "fessiers ischios"],

  ["developpe-militaire", "Développé militaire", "charge", "epaules-avant", "epaules-cote triceps"],
  ["developpe-epaules-halteres", "Développé épaules haltères", "charge", "epaules-avant", "epaules-cote triceps"],
  ["shoulder-press", "Presse épaules (machine)", "charge", "epaules-avant", "epaules-cote triceps"],
  ["developpe-arnold", "Développé Arnold", "charge", "epaules-avant", "epaules-cote triceps"],
  ["elevations-laterales", "Élévations latérales", "charge", "epaules-cote", "trapezes"],
  ["elevations-laterales-poulie", "Élévations latérales à la poulie", "charge", "epaules-cote", "trapezes"],
  ["elevations-frontales", "Élévations frontales", "charge", "epaules-avant", "epaules-cote"],
  ["oiseau", "Oiseau haltères", "charge", "epaules-arriere", "milieu-dos"],
  ["pec-deck-inverse", "Butterfly inversé", "charge", "epaules-arriere", "milieu-dos"],
  ["face-pull", "Face pull", "charge", "epaules-arriere", "trapezes milieu-dos"],
  ["rowing-menton", "Rowing menton", "charge", "epaules-cote", "trapezes biceps"],

  ["curl-barre", "Curl barre", "charge", "biceps", "avant-bras"],
  ["curl-halteres", "Curl haltères", "charge", "biceps", "avant-bras"],
  ["curl-marteau", "Curl marteau", "charge", "biceps avant-bras", ""],
  ["curl-pupitre", "Curl au pupitre", "charge", "biceps", "avant-bras"],
  ["curl-incline", "Curl incliné", "charge", "biceps", "avant-bras"],
  ["curl-poulie", "Curl à la poulie", "charge", "biceps", "avant-bras"],
  ["triceps-poulie", "Extensions triceps à la poulie", "charge", "triceps", ""],
  ["triceps-corde", "Extensions triceps à la corde", "charge", "triceps", ""],
  ["barre-au-front", "Barre au front", "charge", "triceps", ""],
  ["triceps-nuque", "Extensions triceps au-dessus de la tête", "charge", "triceps", ""],
  ["developpe-serre", "Développé couché prise serrée", "charge", "triceps", "pecs-bas epaules-avant"],
  ["dips-banc", "Dips sur banc", "corps", "triceps", "epaules-avant pecs-bas"],
  ["curl-poignets", "Curl poignets", "charge", "avant-bras", ""],

  ["squat", "Squat", "charge", "quadriceps", "fessiers ischios adducteurs lombaires"],
  ["squat-avant", "Squat avant", "charge", "quadriceps", "fessiers grand-droit"],
  ["hack-squat", "Hack squat", "charge", "quadriceps", "fessiers"],
  ["squat-guide", "Squat guidé (Smith machine)", "charge", "quadriceps", "fessiers ischios"],
  ["presse", "Presse à cuisses", "charge", "quadriceps", "fessiers ischios"],
  ["fentes", "Fentes", "charge", "quadriceps", "fessiers ischios adducteurs"],
  ["squat-bulgare", "Squat bulgare", "charge", "quadriceps", "fessiers ischios"],
  ["leg-extension", "Leg extension", "charge", "quadriceps", ""],
  ["leg-curl", "Leg curl", "charge", "ischios", "mollets"],
  ["souleve-roumain", "Soulevé de terre roumain", "charge", "ischios", "fessiers lombaires"],
  ["hip-thrust", "Hip thrust", "charge", "fessiers", "ischios quadriceps"],
  ["machine-adducteurs", "Adducteurs (machine)", "charge", "adducteurs", ""],
  ["machine-abducteurs", "Abducteurs (machine)", "charge", "fessiers", ""],
  ["mollets-debout", "Mollets debout", "charge", "mollets", ""],
  ["mollets-assis", "Mollets assis", "charge", "mollets", ""],

  ["crunch", "Crunch", "corps", "grand-droit", ""],
  ["crunch-poulie", "Crunch à la poulie", "charge", "grand-droit", "obliques"],
  ["releves-jambes", "Relevés de jambes", "corps", "grand-droit", "obliques"],
  ["gainage", "Gainage (planche)", "temps", "grand-droit", "obliques lombaires"],
  ["gainage-lateral", "Gainage latéral", "temps", "obliques", "grand-droit"],
  ["russian-twist", "Russian twist", "corps", "obliques", "grand-droit"],
  ["roulette", "Roulette abdos", "corps", "grand-droit", "lombaires dorsaux"],

  ["tapis", "Tapis de course", "cardio", "coeur", "quadriceps mollets"],
  ["velo", "Vélo", "cardio", "coeur", "quadriceps"],
  ["rameur", "Rameur", "cardio", "coeur", "milieu-dos quadriceps"],
  ["elliptique", "Vélo elliptique", "cardio", "coeur", "quadriceps fessiers"],
  ["escaliers", "Escalier (stepper)", "cardio", "coeur", "fessiers quadriceps mollets"],
  ["corde", "Corde à sauter", "cardio", "coeur", "mollets"],
].map(([id, nom, mesure, p, s]) => ({
  id, nom, mesure, principaux: p.split(" "), secondaires: s ? s.split(" ") : [],
}));
