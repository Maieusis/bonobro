/* Les icônes et les singes. Les images des singes sont dans images/. */
const TRACES = {
  accueil: "M3 11 12 3.5 21 11v9.5h-6V15H9v5.5H3z", calendrier: "M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM3 10h18M8 2.5V7M16 2.5V7",
  stats: "M5 20v-7M12 20V4M19 20V9.5", exercices: "M7 6v12M17 6v12M7 12h10M3 9v6M21 9v6",
  reglages: "M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  retour: "M15 5l-7 7 7 7", suivant: "M9 5l7 7-7 7", bas: "M5 9l7 7 7-7", fermer: "M6 6l12 12M18 6L6 18", plus: "M12 4v16M4 12h16", moins: "M4 12h16", coche: "M5 12.5l4.5 4.5L19 7.5",
  hasard: "M3 7h4l10 10h4M18 14l3 3-3 3M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3",
  chercher: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5", poignee: "M5 9h14M5 15h14", menu: "M12 5v.01M12 12v.01M12 19v.01", horloge: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2",
  coeur: "M12 20S3.500 14.500 3.500 8.800A4.600 4.600 0 0 1 12 6.500a4.600 4.600 0 0 1 8.500 2.300C20.500 14.500 12 20 12 20z",
  etoile: "M12 3.5l2.6 5.400 5.9.8-4.300 4.100 1 5.9-5.200-2.8-5.200 2.8 1-5.9-4.300-4.100 5.9-.8z", echanger: "M4 8h14l-4-4M20 16H6l4 4", corbeille: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", crayon: "M4 20l1-5L16 4l4 4L9 19z", copier: "M9 9h11v11H9zM15 9V4H4v11h5", jouer: "M7 4.5v15l12-7.5z", coupe: "M7 4h10v5a5 5 0 0 1-10 0zM7 5H3.5c0 3 1.5 5 4 5M17 5h3.5c0 3-1.5 5-4 5M12 14v6M8 20h8",
};
const icone = (n) => `<svg class="icone i-${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACES[n]}"/></svg>`;
const banane = (c = "") => `<img class="banane ${c}" src="images/banane.webp" alt="">`;
/* Le chimpanzé porte ce qu'il a acheté : chaque accessoire est une image posée par-dessus, au même cadrage */
const vivant = (qui, porte = tenue(qui)) => qui === "orang" ? `<span class="vivant orang filme" data-film="orang"><img src="images/orang.webp" alt="">${porte.map((a) => `<img src="images/boutique/${a}.webp" alt="">`).join("")}</span>` : `<span class="vivant ${qui}"><img src="images/${qui}.webp" alt=""><img class="yeux" src="images/${qui}-clin.webp" alt="">${porte.map((a) => `<img src="images/boutique/${a}.webp" alt="">`).join("")}</span>`;

/* Les animations se coupent dans les paramètres de l'appli. On ne suit pas celui du téléphone :
   l'économie de batterie l'active souvent toute seule, et les singes seraient figés sans raison. */
const calme = { get matches() { return !reglage("animations", true); } };
/* Clignement : de temps en temps, au hasard */
(function cligner() {
  setTimeout(() => {
    const l = [...document.querySelectorAll(".vivant")], v = l[Math.floor(Math.random() * l.length)];
    v?.classList.add("clin");
    setTimeout(() => v?.classList.remove("clin"), 140);
    cligner();
  }, 1800 + Math.random() * 3200);
})();

/* Le père gorille, de face et de dos. Chaque muscle est une image posée sur le corps au repos :
   plus il a travaillé, plus on la voit. muscles : { biceps: 3, ... } */
const topMuscles = (muscles, n = 99) => Object.entries(muscles).filter(([m]) => ORDRE_CORPS.includes(m)).sort((a, b) => b[1] - a[1]).slice(0, n);
/* La courbe creuse l'écart : seuls les muscles vraiment sollicités virent à l'orange franc, sinon tout devient marron */
function chaleurs(muscles, choisi, maxi) {
  const max = maxi || Math.max(...topMuscles(muscles).map(([, v]) => v), 0), r = {};
  for (const m of ORDRE_CORPS) { const v = muscles[m] || 0, c = v ? .07 + .93 * Math.min(1, v / max) ** 1.35 : 0; r[m] = choisi ? (m === choisi ? Math.max(c, .55) : c * .22) : c; }
  return r;
}
const vueCorps = (c, v, { tout = false, cadre = "" } = {}) => {
  const pieces = Object.entries(CORPS[v].pieces).filter(([m]) => tout || c[m]);
  return `<span class="vue-corps" data-vue="${v}" style="aspect-ratio:${CORPS[v].ratio};${cadre}"><img src="images/corps/${v}-corps.webp" alt="">${pieces.map(([m, [x, y, l, h]]) => `<img src="images/corps/${v}-${m}.webp" alt="" data-m="${m}" style="left:${x}%;top:${y}%;width:${l}%;height:${h}%;opacity:${c[m].toFixed(2)}">`).join("")}</span>`;
};
function corpsHtml(muscles, { grand = false, complet = grand, max = 0, choisi = null, vues = ["face", "dos"] } = {}) {
  const c = chaleurs(muscles, choisi, max), dits = topMuscles(muscles, 3).map(([m]) => MUSCLES[m].nom.toLowerCase());
  return `<span class="corps-singe ${grand ? "grand-corps" : ""}" ${grand ? "" : `role="img" aria-label="${dits.length ? `Muscles travaillés : ${dits.join(", ")}` : "Corps au repos"}"`}>${vues.map((v) => vueCorps(c, v, { tout: complet })).join("")}</span>`;
}
/* Change les couleurs sans redessiner, pour que ça glisse d'un état à l'autre */
const chauffer = (el, muscles, choisi, max) => { const c = chaleurs(muscles, choisi, max); for (const i of el.querySelectorAll("[data-m]")) i.style.opacity = c[i.dataset.m].toFixed(2); };
/* Quel muscle est sous le doigt ? On cherche aussi un peu autour, un doigt n'est pas une aiguille. */
function muscleTouche(vue, x, y) {
  const { carte, large } = CORPS[vue.dataset.vue], r = vue.getBoundingClientRect(), cx = (x - r.left) / r.width * large, cy = (y - r.top) / r.height * carte.length;
  let mieux = null, d = 4;
  carte.forEach((rang, j) => { for (let i = 0; i < large; i++) if (rang[i] !== ".") { const e = Math.hypot(i + .5 - cx, j + .5 - cy); if (e < d) { d = e; mieux = rang[i]; } } });
  return mieux && ORDRE_CORPS[mieux.charCodeAt(0) - 97];
}

/* Un gros plan du gorille sur les muscles d'une séance ou d'un exercice, du côté où on les voit le mieux */
const DE_DOS = ["dorsaux", "milieu-dos", "trapezes", "lombaires", "epaules-arriere", "triceps", "ischios", "fessiers", "mollets"];
const musclesDe = (ids) => repartition([{ exos: ids.map((id) => ({ exo: id, fait: true })) }], D.exos).muscles;
function vignetteHtml(muscles, petite = false) {
  const l = topMuscles(muscles), c = petite ? "petite" : "";
  if (!l.length) return `<span class="vignette ${c}" aria-hidden="true">${icone("coeur")}</span>`;
  let mieux = null;
  for (const v of ["face", "dos"]) {
    let note = 0, y = 0, haut = 101, bas = 0, bord = 50;
    for (const [m, n] of l) {
      const p = CORPS[v].pieces[m];
      if (!p || p[2] * p[3] < 60) continue;
      const poids = n * (DE_DOS.includes(m) === (v === "dos") ? 1 : .4);
      note += poids; y += poids * (p[1] + p[3] / 2);
      if (n >= l[0][1] * .6) { haut = Math.min(haut, p[1]); bas = Math.max(bas, p[1] + p[3]); bord = Math.min(bord, p[0]); }
    }
    if (note && (!mieux || note > mieux.note)) mieux = { v, note, y: y / note, etendue: bas - haut, bord };
  }
  // Le cadre montre un peu plus que les muscles principaux, jamais moins que la carrure
  const { v, y, etendue, bord } = mieux, r = CORPS[v].ratio, large = Math.max(100, Math.min(165, 104 / (1 - bord / 50), 78 / Math.max(etendue / 100, .3) * r)), haut = large / r;
  const cadre = `width:${large.toFixed(0)}%;left:${(50 - large / 2).toFixed(0)}%;top:${Math.min(4, Math.max(98 - haut, 50 - haut * y / 100)).toFixed(0)}%;`;
  return `<span class="vignette ${c}" aria-hidden="true">${vueCorps(chaleurs(muscles), v, { cadre })}</span>`;
}
