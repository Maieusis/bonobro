/* Lancer avec : node --test tests/*.cjs */
const test = require("node:test"), ok = require("node:assert/strict"), fs = require("fs"), path = require("path");
const lis = (f) => fs.readFileSync(path.join(__dirname, "../js", f), "utf8");
const A = new Function(lis("bibliotheque.js") + lis("comprendre.js") + ";return { BIBLIOTHEQUE, SURNOMS, comprendre, estUnePhrase, ressemblances, motsUtiles }")();
const L = A.BIBLIOTHEQUE;
const lu = (t, fois) => A.comprendre(t, L, fois).map((x) => [x.id, x.vals]);

test("chaque surnom mène d'abord à son exercice", () => {
  for (const [id, l] of Object.entries(A.SURNOMS)) {
    ok.ok(L.some((e) => e.id === id), id);
    for (const s of l) ok.equal(A.ressemblances(A.motsUtiles(s), L)[0]?.e.id, id, s);
  }
  for (const e of L) ok.equal(A.ressemblances(A.motsUtiles(e.nom), L)[0]?.e.id, e.id, e.nom);
});
const CAS = {
  "dc 80 4x10, tractions, curl barre 25": [["developpe-couche", { series: 4, reps: 10, charge: 80 }], ["tractions", {}], ["curl-barre", { charge: 25 }]],
  "développé couché 80 kilos 4 séries de 10 tractions curl barre 25 kilos": [["developpe-couche", { series: 4, reps: 10, charge: 80 }], ["tractions", {}], ["curl-barre", { charge: 25 }]],
  "Développé couché, 82,5 kg, 4x10. Squat 100": [["developpe-couche", { series: 4, reps: 10, charge: 82.5 }], ["squat", { charge: 100 }]],
  "devloppé couché 82,5": [["developpe-couche", { charge: 82.5 }]],
  "4x10 dc 80": [["developpe-couche", { series: 4, reps: 10, charge: 80 }]],
  "quatre séries de dix de squat à 100 kg": [["squat", { series: 4, reps: 10, charge: 100 }]],
  "bench haltères 30 et papillon 40": [["developpe-couche-halteres", { charge: 30 }], ["pec-deck", { charge: 40 }]],
  "butterfly 45": [["pec-deck", { charge: 45 }]],
  "squat 5x5x100": [["squat", { series: 5, reps: 5, charge: 100 }]],
  "sdt 120x5": [["souleve-de-terre", { charge: 120, reps: 5 }]],
  "tractions 3x8 10kg": [["tractions", { series: 3, reps: 8, lest: 10 }]],
  "tractions 10": [["tractions", { reps: 10 }]],
  "gainage 3x45s, tapis 20 min": [["gainage", { series: 3, secondes: 45 }], ["tapis", { minutes: 20 }]],
  "rameur 15": [["rameur", { minutes: 15 }]],
  "tirage poulie 55\nface pull 20": [["tirage-vertical", { charge: 55 }], ["face-pull", { charge: 20 }]],
  "elevation laterale 8 kg 3x12": [["elevations-laterales", { series: 3, reps: 12, charge: 8 }]],
  "soulevé de terre roumain 90": [["souleve-roumain", { charge: 90 }]],
  "dc 80, trucmuche 20": [["developpe-couche", { charge: 80 }], [null, {}]],
  "": [],
};
for (const [t, attendu] of Object.entries(CAS)) test(`comprend « ${t.replace("\n", " / ")} »`, () => ok.deepEqual(lu(t), attendu));
test("il hésite quand le nom est vague, sauf si une seule réponse est dans ses habitudes", () => {
  ok.ok(A.comprendre("curl 25", L)[0].autres.length);
  const x = A.comprendre("curl 25", L, { "curl-marteau": 4 })[0];
  ok.equal(x.id, "curl-marteau"); ok.equal(x.autres.length, 0);
});
test("un nom seul est une recherche, pas une séance", () => {
  const p = (t) => A.estUnePhrase(t, A.comprendre(t, L));
  ok.equal(p("développé couché"), false); ok.equal(p("curl"), false); ok.equal(p("xyz 12"), false);
  ok.equal(p("dc 80"), true); ok.equal(p("squat, presse"), true);
});
