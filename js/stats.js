/* Les stats : d'abord le bilan de la période, ensuite la régularité, les muscles, puis la progression. */
let periode = "mois", groupeOuvert = null, pointVu = null, tousExos = false;
const PERIODES = { mois: "Mois", trimestre: "3 mois", annee: "Année", tout: "Tout" };
/* Début de la période, et début de la période d'avant pour comparer ce qui est comparable */
function bornes(p) {
  const j = aujourdhui(), n = { mois: 30, trimestre: 91, annee: 365 }[p];
  return n ? [plusJours(j, -n + 1), plusJours(j, -2 * n + 1)] : ["0000-00-00", null];
}
const faitesTriees = () => toutesSeances().filter(estFaite).sort(parOrdre);

ECRANS.stats = () => {
  const faites = faitesTriees();
  if (!faites.length) return `<section class="vide-page">${vivant("orang")}<h1>Rien à lire pour l'instant</h1><p>Après ta première séance, je te montrerai ici ta régularité, les muscles que tu travailles et tes progrès.</p><button class="grand" data-a="preparer" data-v="${aujourdhui()}">Commencer ma première séance</button></section>`;
  const [debut, avant] = bornes(periode), dans = faites.filter((s) => s.date >= debut), prec = avant ? faites.filter((s) => s.date >= avant && s.date < debut) : [];
  const { meilleurs, battus } = relireRecords(toutesSeances(), D.exos), compter = (l) => new Set(l.map((s) => s.id)), ids = compter(dans), idsP = compter(prec);
  const kg = (l) => l.reduce((t, s) => t + kilosDe(s), 0), k = kg(dans), kP = kg(prec), rec = battus.filter((r) => ids.has(r.seance)).length, recP = battus.filter((r) => idsP.has(r.seance)).length;
  const comparable = avant && faites[0].date <= avant;
  const ecart = (x, y, fmt = nombre) => !comparable ? "" : x > y ? `+${fmt(x - y)}` : x < y ? `${fmt(y)} avant` : "comme avant"; // jamais de reproche
  const t = (x) => x < 1000 ? `${nombre(Math.round(x))} kg` : `${nombre(Math.round(x / 100) / 10)} t`;
  return `<div class="bascule" role="group" aria-label="Période">${Object.entries(PERIODES).map(([id, nom]) => `<button data-a="periode" data-v="${id}" aria-pressed="${id === periode}">${nom}</button>`).join("")}</div>
    <section class="bilan-periode"><p>${{ mois: "Ces 30 derniers jours", trimestre: "Ces 3 derniers mois", annee: "Ces 12 derniers mois", tout: `Depuis le ${dateCourte(faites[0].date)}` }[periode]}</p>
      <h1>${pluriel(dans.length, "séance")}</h1>${comparable ? `<small>${dans.length > prec.length ? `${dans.length - prec.length} de plus que sur la période d'avant` : `${prec.length} sur la période d'avant`}</small>` : ""}</section>
    <dl class="trio">${k ? `<div><dt>Soulevé</dt><dd>${t(k)}</dd><small>${ecart(k, kP, t)}</small></div>` : ""}<div><dt>Records</dt><dd>${rec}</dd><small>${ecart(rec, recP)}</small></div><div><dt>À la suite</dt><dd>${semainesDaffilee(faites, aujourdhui())}</dd><small>semaines</small></div></dl>
    <section class="carte"><h2>Ta régularité</h2>${regularite(faites)}</section>
    <section class="carte" id="muscles">${sectionMuscles(dans)}</section>
    ${sectionProgres(dans)}
    ${sectionRecords(meilleurs)}`;
};
ACTIONS.periode = (b) => { periode = b.dataset.v; const y = scrollY; dessiner(); scrollTo(0, y); };

/* Quinze semaines, un carré par jour : on voit son rythme sans lire un seul chiffre */
function regularite(faites) {
  const j = aujourdhui(), l0 = plusJours(lundiDe(j), -7 * 14), jours = new Map();
  for (const s of faites) jours.set(s.date, s);
  const n = faites.filter((s) => s.date >= l0).length, premiere = faites[0].date > l0 ? Math.max(1, Math.ceil((joursEntre(lundiDe(faites[0].date), j) + 1) / 7)) : 15;
  let mois = "", c = "";
  for (let w = 0; w < 15; w++) {
    const lundi = plusJours(l0, 7 * w), dim = plusJours(lundi, 6), deb = +dim.slice(8) <= 7;
    mois += `<span>${deb ? lireDate(dim).toLocaleDateString("fr-FR", { month: "short" }).replace(".", "") : ""}</span>`;
    for (let d = 0; d < 7; d++) { const x = plusJours(lundi, d), s = jours.get(x); c += x > j ? "<i class='futur'></i>" : s ? `<button data-a="voirJour" data-v="${x}" aria-label="${dateLongue(x)}, ${net(nomSeance(s, D.exos))}"></button>` : "<i></i>"; }
  }
  return `<p class="explique">${nombre(Math.round(n / premiere * 10) / 10)} séances par semaine en moyenne${premiere < 15 ? "" : ", sur 15 semaines"}.</p><div class="chaleur"><div class="lm" aria-hidden="true">${"LMMJVSD".split("").map((x) => `<span>${x}</span>`).join("")}</div><div class="mois-ch" aria-hidden="true">${mois}</div><div class="carres">${c}</div></div>`;
}
ACTIONS.voirJour = (b) => { jourChoisi = b.dataset.v; moisVu = jourChoisi.slice(0, 7); vueCal = "mois"; aller("calendrier"); };

function sectionMuscles(dans) {
  const { groupes, muscles } = repartition(dans, D.exos), max = Math.max(...Object.values(groupes), 0), t = dernierTravail(toutesSeances(), D.exos), j = aujourdhui();
  const nb = (x) => `${nombre(Math.round(x * 10) / 10)}`;
  const rangs = GROUPES.filter((g) => groupes[g.id] || t[g.id]).sort((a, b) => (groupes[b.id] || 0) - (groupes[a.id] || 0)).map((g) => {
    const v = groupes[g.id] || 0, details = Object.entries(g.muscles).filter(([id]) => muscles[id]).sort((a, b) => muscles[b[0]] - muscles[a[0]]), ouvert = groupeOuvert === g.id, m = Math.max(...details.map(([id]) => muscles[id]), 1);
    return `<li><button class="barre" data-a="groupe" data-v="${g.id}" aria-expanded="${ouvert}"><span>${g.nom}<small>${t[g.id] ? quandCourt(t[g.id].date) : ""}</small></span><b>${nb(v)}</b><i><u style="width:${max ? v / max * 100 : 0}%"></u></i></button>
      ${ouvert && details.length ? `<ul class="fins">${details.map(([id, nom]) => `<li class="barre"><span>${nom}</span><b>${nb(muscles[id])}</b><i><u style="width:${muscles[id] / m * 100}%"></u></i></li>`).join("")}</ul>` : ""}</li>`;
  }).join("");
  return `<h2>Tes muscles</h2><p class="explique">En nombre d'exercices. Un muscle qui aide compte pour un quart.</p>${dans.length ? `<ul class="barres">${rangs}</ul>` : `<p class="vide-texte">Pas de séance sur cette période.</p>`}`;
}
ACTIONS.groupe = (b) => { groupeOuvert = groupeOuvert === b.dataset.v ? null : b.dataset.v; $("#muscles").innerHTML = sectionMuscles(faitesTriees().filter((s) => s.date >= bornes(periode)[0])); $(`[data-a=groupe][data-v=${b.dataset.v}]`).focus({ preventScroll: true }); };

/* Ses exercices, du plus pratiqué au moins pratiqué, avec leur évolution sur la période */
function sectionProgres(dans) {
  const n = {};
  for (const s of dans) for (const id of new Set(lignesFaites(s).map((l) => l.exo))) n[id] = (n[id] || 0) + 1;
  const l = Object.keys(n).map((id) => ({ e: exo(id), pts: courbeDe(id, dans, D.exos) })).filter((x) => x.pts.length > 1).sort((a, b) => n[b.e.id] - n[a.e.id]);
  if (!l.length) return `<section class="carte"><h2>Ta progression</h2><p class="explique">Elle apparaîtra ici dès que tu auras fait deux fois le même exercice en notant tes chiffres.</p></section>`;
  const vus = tousExos ? l : l.slice(0, 6);
  return `<section class="carte"><h2>Ta progression</h2><ul class="progres">${vus.map(({ e, pts }) => { const d = pts.at(-1).y - pts[0].y, u = SUIVI[e.mesure][1].replace("répétitions", "rép."); return `<li><button data-a="aller" data-v="exo-${net(e.id)}"><span><b>${net(e.nom)}</b><small>${nombre(pts.at(-1).y)} ${u}</small></span>${miniLigne(pts.map((p) => p.y))}<em class="${d > 0 ? "plus" : ""}">${d > 0 ? "+" : d < 0 ? "−" : ""}${d ? nombre(Math.abs(d)) : "="}</em></button></li>`; }).join("")}</ul>
    ${l.length > 6 && !tousExos ? `<button class="lien" data-a="tousExos">Voir les ${l.length} exercices</button>` : ""}</section>`;
}
ACTIONS.tousExos = () => { tousExos = true; dessiner(); };

/* La grande courbe d'un exercice */
function sectionCourbe(pts, unite) {
  pointVu = pts.length - 1;
  return `<h2>Ta progression</h2><p class="lecture" id="lecture">${lecture(pts, unite)}</p><div id="courbe">${courbe(pts, unite)}</div>`;
}
const lecture = (pts, unite) => { const p = pts[pointVu]; return `<b>${nombre(p.y)} ${unite}</b> ${p.series && p.reps && unite === "kg" ? `${p.series} × ${p.reps}, ` : ""}${dateCourte(p.date)}`; };
let echelle = null;
function courbe(pts, unite) {
  const L = Math.max(240, Math.min(innerWidth, 480) - 60), H = 190, g = 40, dr = 14, ht = 14, b = 26;
  const t = pts.map((p) => lireDate(p.date).getTime()), t0 = t[0], t1 = t.at(-1);
  const bas = Math.min(...pts.map((p) => p.y)), haut = Math.max(...pts.map((p) => p.y));
  const saut = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((p) => (haut - bas) / p <= 3) || 1000;
  const y0 = Math.max(0, Math.floor(bas / saut) * saut - (bas % saut ? 0 : saut)), y1 = Math.ceil(haut / saut) * saut + (haut % saut ? 0 : saut);
  const X = (i) => g + (t[i] - t0) / (t1 - t0 || 1) * (L - g - dr), Y = (v) => ht + (1 - (v - y0) / (y1 - y0 || 1)) * (H - ht - b);
  echelle = { pts, unite, xs: t.map((_, i) => X(i)), ys: pts.map((p) => Y(p.y)), L };
  let lignes = "";
  for (let v = y0; v <= y1 + 1e-9; v += saut) lignes += `<line x1="${g}" x2="${L - dr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${g - 8}" y="${Y(v) + 4}" text-anchor="end">${nombre(v)}</text>`;
  const i = pointVu;
  return `<svg class="courbe" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}" role="img" aria-label="De ${nombre(pts[0].y)} à ${nombre(pts.at(-1).y)} ${unite} entre le ${dateCourte(pts[0].date)} et le ${dateCourte(pts.at(-1).date)}">${lignes}
    <text x="${g}" y="${H - 4}">${dateCourte(pts[0].date)}</text><text x="${L - dr}" y="${H - 4}" text-anchor="end">${dateCourte(pts.at(-1).date)}</text>
    <line class="repere" id="repere" x1="${X(i)}" x2="${X(i)}" y1="${ht}" y2="${H - b}"/>
    <polyline points="${pts.map((p, k) => `${X(k).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" ")}"/>
    ${pts.length <= 25 ? pts.map((p, k) => `<circle cx="${X(k)}" cy="${Y(p.y)}" r="3.5"/>`).join("") : ""}<circle class="vu" id="point-vu" cx="${X(i)}" cy="${Y(pts[i].y)}" r="6"/></svg>`;
}
for (const quoi of ["pointerdown", "pointermove"]) document.addEventListener(quoi, (e) => {
  const c = e.target.closest?.(".courbe");
  if (!c || !echelle) return;
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * echelle.L;
  pointVu = echelle.xs.reduce((m, v, i) => Math.abs(v - x) < Math.abs(echelle.xs[m] - x) ? i : m, 0);
  const p = $("#point-vu"), l = $("#repere");
  p.setAttribute("cx", echelle.xs[pointVu]); p.setAttribute("cy", echelle.ys[pointVu]);
  l.setAttribute("x1", echelle.xs[pointVu]); l.setAttribute("x2", echelle.xs[pointVu]);
  $("#lecture").innerHTML = lecture(echelle.pts, echelle.unite);
});
let largeur = innerWidth;
addEventListener("resize", () => { if (innerWidth !== largeur) { largeur = innerWidth; if (["stats", "exo"].includes(adresse()[0]) && !feuilles.length) dessiner(); } });

const sectionRecords = (meilleurs) => {
  const l = Object.entries(meilleurs).filter(([id]) => D.exos.has(id)).map(([id, r]) => ({ id, nom: exo(id).nom, ...r })).sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.nom.localeCompare(b.nom, "fr"));
  return l.length ? `<section class="carte"><details><summary><h2>Tous tes records</h2></summary><ul class="chiffres-liste">${l.map((r) => `<li><span>${net(r.nom)}<small>${r.manuel ? "avant l'appli" : dateCourte(r.date)}</small></span><b>${nombre(r.charge)} kg</b></li>`).join("")}</ul></details></section>` : "";
};
