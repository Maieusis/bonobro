/* Lancer avec : node --test tests/ */
const test = require("node:test"), ok = require("node:assert/strict"), fs = require("fs"), path = require("path");
const lis = (f) => fs.readFileSync(path.join(__dirname, "../js", f), "utf8");
const A = new Function(lis("bibliotheque.js") + lis("calculs.js") + `;return { BIBLIOTHEQUE, MUSCLES, MESURES, memoire, valeurs, resume, relireRecords, bananes, gradeDe, repartition, nomSeance, semainesDaffilee, plusJours, lundiDe, GRADES, GROUPES, kilosDe, dernierTravail, nomCourt, courbeDe, palierDe, remplacants, AXES, lireProfil, pointsForts, fortEtFaible, forceSelonAge }`)();
const exos = new Map(A.BIBLIOTHEQUE.map((e) => [e.id, e]));
let n = 0;
const l = (exo, plus = {}) => ({ k: "k" + ++n, exo, fait: true, ...plus });
const s = (date, lignes, plus = {}) => ({ id: "s" + ++n, date, cree: n, validee: true, exos: lignes, ...plus });
const dc = (charge, plus) => l("developpe-couche", { series: 4, reps: 10, charge, ...plus });

test("la bibliothèque est cohérente", () => {
  ok.equal(exos.size, A.BIBLIOTHEQUE.length);
  for (const e of A.BIBLIOTHEQUE) {
    ok.ok(A.MESURES[e.mesure] && e.principaux.length, e.id);
    for (const m of [...e.principaux, ...e.secondaires]) ok.ok(A.MUSCLES[m], `${e.id} ${m}`);
    ok.equal(new Set([...e.principaux, ...e.secondaires]).size, e.principaux.length + e.secondaires.length, e.id);
  }
});
test("un objectif prévu ne remplace pas la charge habituelle", () => {
  const h = [s("2026-12-01", [dc(60)]), s("2026-12-30", [dc(70, { fait: false })], { validee: false })];
  ok.equal(A.memoire("developpe-couche", h).charge, 60);
  ok.equal(A.valeurs(h[1].exos[0], h).charge, 70);
  ok.equal(A.valeurs(l("developpe-couche", { fait: false }), h).charge, 60);
});
test("un exercice juste coché n'efface pas la dernière charge", () => {
  ok.equal(A.memoire("developpe-couche", [s("2026-12-01", [dc(60)]), s("2026-12-03", [l("developpe-couche")])]).charge, 60);
});
test("records : la première charge n'en est pas un, il faut dépasser", () => {
  const h = [s("2026-12-05", [dc(65)]), s("2026-12-01", [dc(60)]), s("2026-12-07", [dc(65)])];
  const r = A.relireRecords(h, exos);
  ok.deepEqual(r.battus.map((x) => [x.date, x.charge, x.avant]), [["2026-12-05", 65, 60]]);
  ok.equal(r.meilleurs["developpe-couche"].charge, 65);
  const m = new Map(exos).set("developpe-couche", { ...exos.get("developpe-couche"), recordManuel: 80 });
  ok.equal(A.relireRecords(h, m).battus.length, 0);
});
test("bananes : deux par exercice d'une séance validée, cinq de plus par record", () => {
  const h = [s("2026-12-01", [dc(60)]), s("2026-12-03", [dc(65)]), s("2026-12-05", [dc(70)], { validee: false }), s("2026-12-07", [dc(70, { fait: false })])];
  ok.equal(A.bananes(h, exos), 9);
  ok.equal(A.bananes([s("2026-12-01", [l("squat"), l("presse"), l("leg-curl")])], exos), 6);
  ok.equal(A.gradeDe(29).nom, "Nouveau venu"); ok.equal(A.gradeDe(30).nom, "Habitué"); ok.equal(A.gradeDe(99999).suivant, null);
});
test("muscles : 1 pour le principal, un quart pour les secondaires", () => {
  const r = A.repartition([s("2026-12-01", [dc(60), l("squat")])], exos);
  ok.deepEqual([r.groupes.pecs, r.groupes.bras, r.groupes.epaules, r.groupes.jambes], [1, .25, .25, 1]);
  ok.equal(r.muscles.fessiers, .25);
});
test("textes de performance", () => {
  ok.equal(A.resume({ series: 4, reps: 10, charge: 37.5 }, "charge"), "4 × 10 à 37,5 kg");
  ok.equal(A.resume({ series: 3, reps: 8, lest: 5 }, "corps"), "3 × 8 avec 5 kg");
  ok.equal(A.resume({ minutes: 20 }, "cardio"), "20 min");
  ok.equal(A.resume({}, "charge"), "");
});
test("dates : semaines, changement d'heure et d'année", () => {
  ok.equal(A.lundiDe("2027-01-03"), "2026-12-28"); ok.equal(A.plusJours("2026-10-24", 2), "2026-10-26"); ok.equal(A.plusJours("2027-03-27", 7), "2027-04-03");
  const h = ["2026-12-09", "2026-12-16"].map((d) => s(d, [dc(50)]));
  ok.equal(A.semainesDaffilee(h, "2026-12-22"), 2); ok.equal(A.semainesDaffilee(h, "2026-12-29"), 0);
});
test("kilos soulevés : seulement ce qui est fait et noté", () => {
  ok.equal(A.kilosDe(s("2026-12-01", [dc(60), dc(70, { fait: false }), l("dips", { series: 3, reps: 10 }), l("squat")])), 2400);
});
test("les questions de l'orang-outan tiennent dans sa carte", () => {
  const { questions, timbrees, premieres } = new Function(lis("textes.js") + ";return TEXTES")();
  ok.equal(questions.length, 28);
  for (const p of premieres) ok.ok(questions.some((q) => q[1] === p), p);
  for (const i of [0, 1, 4]) ok.equal(new Set(questions.map((q) => q[i])).size, 28);
  for (const q of [...questions, ...timbrees]) {
    const enonce = q.length === 2 ? q[0] : q[1];
    ok.ok(q.length === 6 || q.length === 2, enonce); ok.ok(q.every((x) => x && !/[—–]/.test(x)), enonce); ok.ok(enonce.length <= 73 && enonce.endsWith("?"), enonce);
    if (q.length === 6) ok.ok(q[2].length + q[3].length <= 640, enonce);
  }
});
test("nom court pour les petites cases", () => {
  ok.deepEqual(A.nomCourt(s("2026-12-01", [dc(60), l("curl-barre")]), exos), ["Pecs", "Bras"]);
  ok.deepEqual(A.nomCourt(s("2026-12-01", [dc(60)], { nom: "Push" }), exos), ["Push"]);
});
test("le corps montre tous les muscles, sauf le cœur", () => {
  const C = new Function(lis("corps.js") + ";return { CORPS, ORDRE_CORPS }")(), vus = new Set([...Object.keys(C.CORPS.face.pieces), ...Object.keys(C.CORPS.dos.pieces)]);
  for (const m of Object.keys(A.MUSCLES)) if (m !== "coeur") ok.ok(vus.has(m), m);
  for (const v of ["face", "dos"]) for (const m of Object.keys(C.CORPS[v].pieces)) ok.ok(fs.existsSync(path.join(__dirname, `../images/corps/${v}-${m}.webp`)), m);
});
test("tous les fichiers de la page sont gardés pour le hors ligne", () => {
  const racine = path.join(__dirname, ".."), sw = fs.readFileSync(racine + "/sw.js", "utf8"), html = fs.readFileSync(racine + "/index.html", "utf8");
  const liste = [...sw.match(/FICHIERS = \[(.*?)\]/s)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  for (const [, f] of html.matchAll(/(?:src|href)="([^"]+)"/g)) ok.ok(liste.includes(f), f);
  for (const f of liste) ok.ok(fs.existsSync(path.join(racine, f)), f);
});

test("trois séances solides au même poids proposent un peu plus lourd, sinon rien", () => {
  const h = (...c) => c.map((x, i) => s(A.plusJours("2026-12-01", 3 * i), [typeof x === "number" ? dc(x) : dc(70, x)]));
  const p = (l, jour = "2026-12-12", e = exos) => A.palierDe("developpe-couche", l, e, jour);
  ok.deepEqual(p(h(70, 70, 70)), { y: 70, vers: 72 });
  ok.deepEqual(p(h(60, 70, 70, 70)), { y: 70, vers: 72 });
  ok.deepEqual(p(h(10, 10, 10)), { y: 10, vers: 11 });
  ok.equal(p(h(70, 70)), null); ok.equal(p(h(70, 72, 70)), null); ok.equal(p(h(70, 70, { reps: 8 })), null); ok.equal(p(h(70, 70, { series: 3 })), null);
  ok.equal(p(h(70, 70, 70), "2027-02-01"), null);
  ok.equal(p(h(70, 70, 70), "2026-12-12", new Map(exos).set("developpe-couche", { ...exos.get("developpe-couche"), pas: 5 })).vers, 75);
});
test("machine prise : le même muscle, ses exercices habituels d'abord, jamais un exercice déjà dans la séance", () => {
  const r = A.remplacants("developpe-couche", [], exos);
  ok.equal(r.length, 2);
  for (const e of A.BIBLIOTHEQUE) for (const x of A.remplacants(e.id, [], exos)) ok.ok(x.id !== e.id && A.MUSCLES[x.principaux[0]].groupe === A.MUSCLES[e.principaux[0]].groupe, e.id);
  const connu = [s("2026-12-01", [l("chest-press", { charge: 55 })])];
  ok.equal(A.remplacants("developpe-couche", connu, exos)[0].id, "chest-press");
  ok.ok(!A.remplacants("developpe-couche", connu, exos, ["chest-press"]).some((x) => x.id === "chest-press"));
});

test("la matrice compare à son poids, à son sexe et à son âge, sans jamais demander la taille", () => {
  for (const a of Object.values(A.AXES)) for (const id of Object.keys(a.exos)) ok.ok(exos.has(id), id);
  const j = "2026-12-20", force = (seances, p) => A.pointsForts(seances, { age: null, ...p }, j), h = { sexe: "h", poids: 80 };
  const un = [s("2026-12-10", [l("developpe-couche", { charge: 98, series: 1, reps: 1 })])];
  ok.ok(Math.abs(force(un, h).pecs.z) < .01); ok.equal(force(un, h).pecs.exos[0].eux, 98);
  ok.ok(force(un, { ...h, poids: 100 }).pecs.z < 0); ok.ok(force(un, { sexe: "f", poids: 63 }).pecs.z > 1); ok.ok(force(un, { ...h, age: 60 }).pecs.z > .5);
  ok.deepEqual(Object.keys(force(un, h)), ["pecs"]); ok.deepEqual(force([s("2026-06-01", [l("squat", { charge: 100, series: 3, reps: 8 })])], h), {});
  const trois = [s("2026-12-10", [l("developpe-couche", { charge: 100, series: 3, reps: 8 }), l("squat", { charge: 60, series: 3, reps: 8 }), l("tractions", { series: 3, reps: 8 })])];
  ok.deepEqual(A.fortEtFaible(force(trois, h)), { fort: "pecs", faible: "cuisses" }); ok.equal(A.fortEtFaible(force(un, h)), null);
  const x = force(trois, h).dos.exos[0]; ok.deepEqual([x.toi, x.eux, x.unite], [8, 11, "rép."]);
  const dix = force([s("2026-12-10", [l("developpe-couche", { charge: 60, series: 3, reps: 10 })])], h).pecs.exos[0]; ok.deepEqual([dix.toi, dix.eux, dix.reps], [60, 74, 10]);
  ok.equal(A.lireProfil({ sexe: "h" }), null); ok.equal(A.lireProfil({ sexe: "h", poids: 5 }), null); ok.equal(A.lireProfil(null), null); ok.equal(A.lireProfil({ sexe: "f", poids: 60 }).age, null);
});

test("versions.json correspond aux fichiers", () => {
  ok.deepEqual(JSON.parse(require("node:fs").readFileSync(require("node:path").join(__dirname, "../versions.json"), "utf8")), require("../outils/versions.cjs").empreintes());
});
