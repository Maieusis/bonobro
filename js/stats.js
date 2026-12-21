/* L'onglet Stats : le seul endroit de l'appli où il y a des chiffres partout. */
let periode = "mois", groupeOuvert = null, exoSuivi = null, pointVu = null;
const PERIODES = { mois: "Ce mois-ci", trimestre: "3 mois", annee: "Cette année", tout: "Tout" };
const debutPeriode = (p) => {
  const d = new Date();
  return p === "mois" ? cleDate(new Date(d.getFullYear(), d.getMonth(), 1)) : p === "trimestre" ? cleDate(new Date(d.getFullYear(), d.getMonth() - 2, 1)) : p === "annee" ? `${d.getFullYear()}-01-01` : "0000";
};
const SUIVI = { charge: ["charge", "kg"], corps: ["reps", "répétitions"], temps: ["secondes", "s"], cardio: ["minutes", "min"] };

/* Une valeur par séance : la meilleure du jour */
function courbeDe(id) {
  const [champ] = SUIVI[exo(id).mesure], r = [];
  for (const s of toutesSeances().sort(parOrdre)) {
    const v = lignesFaites(s).filter((l) => l.exo === id && l[champ] != null).map((l) => l[champ]);
    if (!v.length) continue;
    const y = Math.max(...v), d = r.at(-1);
    if (d?.date === s.date) d.y = Math.max(d.y, y); else r.push({ date: s.date, y });
  }
  return r;
}

ECRANS.stats = () => {
  const faites = toutesSeances().filter(estFaite), j = aujourdhui();
  if (!faites.length) return `<section class="vide-page">${singe(gradeDe(bananes(toutesSeances(), D.exos)).rang)}<h1>Rien à compter pour l'instant</h1><p>Tes graphiques pousseront ici dès ta première séance.</p></section>`;
  const duMois = faites.filter((s) => s.date.slice(0, 7) === j.slice(0, 7)), { meilleurs, battus } = relireRecords(toutesSeances(), D.exos);
  const recordsMois = battus.filter((r) => r.date.slice(0, 7) === j.slice(0, 7)).length, suite = semainesDaffilee(faites, j);
  return `<h1 class="titre-stats">${duMois.length ? `${pluriel(duMois.length, "séance")} <span>ce mois-ci</span>` : "Tes séances"}</h1>
    <ul class="chiffres"><li><b>${faites.length}</b>au total</li><li><b>${suite}</b>semaine${suite >= 2 ? "s" : ""} d'affilée</li><li><b>${recordsMois}</b>record${recordsMois >= 2 ? "s" : ""} <span>ce mois-ci</span></li></ul>
    <section class="carte"><h2>Séances par mois</h2>${barresMois(faites)}</section>
    <section class="carte" id="muscles">${sectionMuscles(faites)}</section>
    <section class="carte" id="progression">${sectionProgression(faites)}</section>
    ${sectionRecords(meilleurs)}`;
};

function barresMois(faites) {
  const d = new Date(), n = {};
  for (const s of faites) n[s.date.slice(0, 7)] = (n[s.date.slice(0, 7)] || 0) + 1;
  const premier = faites.reduce((a, s) => s.date < a ? s.date : a, "9999").slice(0, 7);
  const mois = Array.from({ length: 12 }, (_, i) => cleDate(new Date(d.getFullYear(), d.getMonth() - 11 + i, 1)).slice(0, 7)).filter((m, i) => i >= 6 || m >= premier);
  const max = Math.max(...mois.map((m) => n[m] || 0), 1);
  return `<div class="colonnes">${mois.map((m) => { const nom = lireDate(m + "-01"); return `<div role="img" aria-label="${nom.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })} : ${pluriel(n[m] || 0, "séance")}"><b>${n[m] || ""}</b><i style="height:${(n[m] || 0) / max * 120}px"></i><span>${nom.toLocaleDateString("fr-FR", { month: "short" }).slice(0, mois.length > 8 ? 1 : 4).replace(".", "")}</span></div>`; }).join("")}</div>`;
}

function sectionMuscles(faites) {
  const { groupes, muscles } = repartition(faites.filter((s) => s.date >= debutPeriode(periode)), D.exos);
  const somme = Object.values(groupes).reduce((a, b) => a + b, 0), max = Math.max(...Object.values(groupes), 0);
  const pc = (x, t) => { const v = x / t * 100; return v > 0 && v < 1 ? "moins de 1 %" : `${Math.round(v)} %`; };
  const rangs = GROUPES.filter((g) => groupes[g.id]).sort((a, b) => groupes[b.id] - groupes[a.id]).map((g) => {
    const details = Object.entries(g.muscles).filter(([id]) => muscles[id]).sort((a, b) => muscles[b[0]] - muscles[a[0]]), t = details.reduce((a, [id]) => a + muscles[id], 0), ouvert = groupeOuvert === g.id;
    return `<li><button class="barre" data-a="groupe" data-v="${g.id}" aria-expanded="${ouvert}"><span>${g.nom}</span><b>${pc(groupes[g.id], somme)}</b><i><u style="width:${groupes[g.id] / max * 100}%"></u></i></button>
      ${ouvert ? `<ul class="fins">${details.map(([id, nom]) => `<li class="barre"><span>${nom}</span><b>${pc(muscles[id], t)}</b><i><u style="width:${muscles[id] / t * 100}%"></u></i></li>`).join("")}</ul>` : ""}</li>`;
  }).join("");
  return `<h2>Ce que tu as travaillé</h2><div class="puces serre" role="group" aria-label="Période">${Object.entries(PERIODES).map(([id, nom]) => `<button class="puce" data-a="periode" data-v="${id}" aria-pressed="${id === periode}">${nom}</button>`).join("")}</div>
    ${rangs ? `<ul class="barres">${rangs}</ul><p class="explique">Touche une ligne pour voir le détail des muscles.</p>` : `<p class="vide-texte">Pas de séance sur cette période.</p>`}`;
}
const faitesTriees = () => toutesSeances().filter(estFaite);
ACTIONS.periode = (b) => { periode = b.dataset.v; $("#muscles").innerHTML = sectionMuscles(faitesTriees()); };
ACTIONS.groupe = (b) => { groupeOuvert = groupeOuvert === b.dataset.v ? null : b.dataset.v; $("#muscles").innerHTML = sectionMuscles(faitesTriees()); $(`[data-a=groupe][data-v=${b.dataset.v}]`).focus({ preventScroll: true }); };

function sectionProgression() {
  const n = {};
  for (const s of faitesTriees()) for (const l of lignesFaites(s)) if (l[SUIVI[exo(l.exo).mesure][0]] != null) n[l.exo] = (n[l.exo] || 0) + 1;
  const ids = Object.keys(n).sort((a, b) => n[b] - n[a]);
  if (!ids.length) return `<h2>Ta progression</h2><p class="vide-texte">Note une charge pendant une séance, et sa courbe apparaîtra ici.</p>`;
  if (!n[exoSuivi]) exoSuivi = ids[0];
  const pts = courbeDe(exoSuivi), [, unite] = SUIVI[exo(exoSuivi).mesure];
  pointVu = pts.length - 1;
  return `<h2>Ta progression</h2><select id="exo-suivi" data-s="suivre" class="texte" aria-label="Exercice suivi">${ids.map((id) => `<option value="${net(id)}" ${id === exoSuivi ? "selected" : ""}>${net(exo(id).nom)}</option>`).join("")}</select>
    <p class="lecture" id="lecture">${lecture(pts, unite)}</p>
    ${pts.length > 1 ? `<div id="courbe">${courbe(pts, unite)}</div>` : `<p class="explique">La courbe démarrera à ta prochaine séance avec cet exercice.</p>`}
    ${pts.length > 1 ? `<details><summary>Voir tous les chiffres</summary><ul class="chiffres-liste">${[...pts].reverse().map((p) => `<li><span>${dateCourte(p.date)}</span><b>${nombre(p.y)} ${unite}</b></li>`).join("")}</ul></details>` : ""}`;
}
const lecture = (pts, unite) => { const p = pts[pointVu]; return `<b>${nombre(p.y)} ${unite}</b> ${quand(p.date).toLowerCase()}`; };
SAISIES.suivre = (i) => { exoSuivi = i.value; $("#progression").innerHTML = sectionProgression(); };
ACTIONS.voirProgression = (b) => { exoSuivi = b.dataset.v; aller("stats"); setTimeout(() => $("#progression")?.scrollIntoView({ block: "start" }), 60); };

let echelle = null;
function courbe(pts, unite) {
  const L = Math.min(innerWidth, 560) - 64, H = 190, g = 40, dr = 14, ht = 14, b = 26;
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
    ${pts.length <= 25 ? pts.map((p, k) => `<circle cx="${X(k)}" cy="${Y(p.y)}" r="4"/>`).join("") : ""}<circle class="vu" id="point-vu" cx="${X(i)}" cy="${Y(pts[i].y)}" r="7"/></svg>`;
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
addEventListener("resize", () => { if (innerWidth !== largeur) { largeur = innerWidth; if (adresse()[0] === "stats" && !feuilles.length) dessiner(); } });

function sectionRecords(meilleurs) {
  const l = Object.entries(meilleurs).filter(([id]) => D.exos.has(id)).map(([id, r]) => ({ nom: exo(id).nom, ...r })).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  if (!l.length) return "";
  return `<section class="carte"><h2>Tes records</h2><ul class="chiffres-liste">${l.map((r) => `<li><span>${net(r.nom)}<small>${r.manuel ? "avant l'appli" : dateCourte(r.date)}</small></span><b>${nombre(r.charge)} kg</b></li>`).join("")}</ul></section>`;
}
