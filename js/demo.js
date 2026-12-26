/* La démo : un faux téléphone qui montre les vrais écrans de l'appli, remplis avec un an de séances inventées.
   Ces séances n'existent que le temps de dessiner un écran. Elles ne sont jamais enregistrées et ne se mélangent jamais aux siennes. */
let exemple = null;
function donneesExemple() {
  const j = aujourdhui();
  if (exemple?.jour === j) return exemple;
  const S = { Push: ["developpe-couche", "developpe-incline-halteres", "poulie-vis-a-vis", "dips"], Pull: ["rowing-barre", "tirage-vertical", "tractions", "face-pull"], Jambes: ["squat", "presse", "leg-curl", "mollets-debout"], "Épaules": ["developpe-militaire", "elevations-laterales", "oiseau"], Bras: ["curl-barre", "triceps-corde", "curl-marteau"] };
  /* Son poids au bout d'un an, et de combien il montait à chaque fois */
  const KILOS = { "developpe-couche": [80, 2.5], "developpe-incline-halteres": [26, 2], "poulie-vis-a-vis": [18, 1], "rowing-barre": [65, 2.5], "tirage-vertical": [60, 2.5], "face-pull": [25, 2.5], squat: [105, 2.5], presse: [180, 5], "leg-curl": [45, 2.5], "mollets-debout": [80, 5], "developpe-militaire": [47.5, 2.5], "elevations-laterales": [10, 1], oiseau: [9, 1], "curl-barre": [32.5, 2.5], "triceps-corde": [27.5, 2.5], "curl-marteau": [16, 1] };
  const types = Object.keys(S).map((nom, i) => ({ id: "demo" + i, nom, exos: S[nom] })), lundi = lundiDe(j), seances = [], N = 51;
  const poser = (date, nom, n, fait) => seances.push({ ...nouvelleSeance(date, S[nom].map((x) => {
    const [haut, cran] = KILOS[x] ?? [], creux = (n * 7 + x.length) % 9 === 0 ? cran : 0;
    return { ...nouvelleLigne(x), fait, series: haut ? 4 : 3, reps: haut ? 10 : 7 + Math.floor(n / 9), ...(haut && { charge: Math.round((haut * (.74 + .26 * (n / N) ** .85) - creux) / cran) * cran }) };
  }), { validee: fait, nom, type: types.find((t) => t.nom === nom).id }), cree: seances.length });
  for (let n = 0; n <= N; n++) for (const [i, [g, nom]] of [[0, "Push"], [2, "Pull"], [4, "Jambes"], [5, n % 2 ? "Bras" : "Épaules"]].entries()) {
    const d = plusJours(lundi, -7 * (N - n) + g);
    if (d < j && n % 13 !== 6 && (n + i * 3) % 8 !== 5) poser(d, nom, n, true);
  }
  poser(j, "Pull", N, false); poser(plusJours(j, 2), "Jambes", N, false); poser(plusJours(j, 4), "Push", N, false);
  const table = (l) => new Map(l.map((x) => [x.id, x]));
  return exemple = { jour: j, seances: table(seances), types: table(types), profil: { sexe: "h", poids: 78, naissance: new Date().getFullYear() - 28 } };
}
/* Ses choix d'affichage restent, mais pas ce qui dépend de ses vraies séances */
function reglagesExemple(e) {
  const l = new Map(D.reglages);
  for (const id of ["boutique", "pasFaite", "basAccueil", "semaineStats"]) l.delete(id);
  return l.set("profil", { id: "profil", valeur: e.profil });
}
/* Dessine un écran comme si ces séances étaient les siennes, puis remet tout en place aussitôt */
function avecExemple(rendre) {
  const e = donneesExemple(), j = aujourdhui(), vrai = { ...D };
  const vues = [semaineVue, jourVu, partieVue, tour, jourChoisi, moisVu, lundiVu, vueCal, vueExos, filtreEcran, periode, muscleVu, barreVue, tousMuscles, axeVu, pointVu, echelle];
  Object.assign(D, { seances: e.seances, types: e.types, exos: new Map(D.exos), reglages: reglagesExemple(e), exemple: true, durable: true });
  semaineVue = lundiDe(j); jourVu = jourChoisi = j; moisVu = j.slice(0, 7); partieVue = muscleVu = barreVue = axeVu = null; vueExos = "types"; filtreEcran = { q: "", groupe: "" }; periode = "mois"; tousMuscles = false;
  /* En début de semaine il n'y a encore rien à voir : on montre la semaine d'avant */
  lundiVu = joursEntre(lundiDe(j), j) < 3 ? plusJours(lundiDe(j), -7) : lundiDe(j); vueCal = "semaine";
  try { return rendre(); }
  finally {
    Object.assign(D, vrai); D.exemple = false;
    [semaineVue, jourVu, partieVue, tour, jourChoisi, moisVu, lundiVu, vueCal, vueExos, filtreEcran, periode, muscleVu, barreVue, tousMuscles, axeVu, pointVu, echelle] = vues;
  }
}

/* Une page par onglet. Dans scene : montrer un écran, le faire défiler, poser le doigt sur un bouton. */
const DEMO = [
  { id: "accueil", titre: "Ton accueil", texte: "Ta semaine, les muscles que t'as bossés et ce qu'il te reste à faire, t'as tout sous les yeux.",
    async scene(t) {
      t.montrer("accueil", () => ECRANS.accueil());
      await t.attendre(1900);
      const j = aujourdhui(), jour = avecExemple(() => JOURS.map((_, i) => plusJours(lundiDe(j), i)).filter((d) => d !== j && seancesDe(d).length)[0]);
      if (!jour) return;
      await t.toucher(`[data-a=jourVu][data-v="${jour}"]`);
      t.montrer("accueil", () => { jourVu = jour; return ECRANS.accueil(); }, false);
    } },
  { id: "calendrier", titre: "Ton calendrier", texte: "Tu revois tout ce que t'as fait, sur une semaine, un mois ou toute l'année. Et tu peux prévoir la suite.",
    async scene(t) {
      const vue = (v) => () => { vueCal = v; return ECRANS.calendrier(); };
      t.montrer("calendrier", vue("semaine"));
      await t.attendre(1700);
      await t.toucher("[data-a=vueCal][data-v=mois]");
      t.montrer("calendrier", vue("mois"), false);
      await t.attendre(1500);
      await t.toucher("[data-a=vueCal][data-v='12']");
      t.montrer("calendrier", vue("12"), false);
      await t.attendre(700);
      await t.defiler(1, 1500);
    } },
  { id: "exercices", titre: "Tes exercices", texte: "Chaque exercice garde tes poids, ton record et ta courbe. Comme ça tu sais toujours où t'en es.",
    async scene(t) {
      const vue = (v) => () => { vueExos = v; return ECRANS.exercices(); };
      t.montrer("exercices", vue("types"));
      await t.attendre(1300);
      await t.toucher("[data-a=vueExos][data-v=exos]");
      t.montrer("exercices", vue("exos"), false);
      await t.attendre(450);
      await t.defiler("[data-v=exo-developpe-couche]", 900);
      await t.toucher("[data-v=exo-developpe-couche]");
      t.montrer("exo", () => ECRANS.exo("developpe-couche"));
      t.animer("#courbe svg", [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 1200, delay: 300 });
      await t.attendre(1300);
    } },
  { id: "stats", titre: "Tes stats", texte: "Ce que tu bosses, ce que t'oublies, et où t'es le plus fort. Plus tu notes, plus ça se remplit.",
    async scene(t) {
      t.montrer("stats", () => { periode = "3"; return ECRANS.stats(); });
      t.animer(".grand-corps [data-m]", (e) => [{ opacity: 0 }, { opacity: e.style.opacity }], { duration: 1100, delay: 300 });
      await t.attendre(1500);
      for (const [cible, pause] of [[".sous-titre", 700], ["#toile", 1100], [".tuiles", 700]]) { await t.defiler(cible, 650); await t.attendre(pause); }
      await t.defiler("#bananes-stats", 650);
    } },
];
let pageDemo = 0, tourDemo = 0, demoSeule = false;
const demoHtml = () => { const { titre, texte } = DEMO[pageDemo], fin = pageDemo === DEMO.length - 1;
  return `<div class="demo"><div class="barres" role="group" aria-label="Les pages">${DEMO.map((p, i) => `<button data-a="pageDemo" data-v="${i}" aria-label="${p.titre}" ${i === pageDemo ? 'aria-current="true"' : ""}><i class="${i <= pageDemo ? "vue-faite" : ""}"><u></u></i></button>`).join("")}${demoSeule || fin ? "" : `<button class="lien" data-a="finIntro">Passer</button>`}</div>
    <div class="dit" aria-live="polite"><h2>${titre}</h2><p>${texte}</p></div>
    <div class="scene-tel"><div class="telephone" inert aria-hidden="true"><div class="dans-tel avec-onglets"><div class="vues-tel"></div><nav id="onglets"></nav><i class="doigt"></i></div></div><span class="faux">Exemple avec de fausses séances</span></div>
    <div class="deux-boutons">${pageDemo || !demoSeule ? `<button class="grand doux" data-a="avantDemo">Précédent</button>` : ""}<button class="grand" data-a="suiteDemo">${fin ? demoSeule ? "OK, j'ai compris" : "OK, on commence" : "Suivant"}</button></div></div>`; };
/* Le téléphone a la taille du vrai, réduit pour tenir dans la place qui reste */
function cadrerDemo() {
  const s = $(".scene-tel"), t = $(".telephone");
  if (!s) return;
  const L = Math.min(innerWidth, 430), H = Math.min(innerHeight, L * 2.1), k = Math.min((s.clientWidth - 24) / L, (s.clientHeight - 34) / H);
  t.style.width = L * k + "px"; t.style.height = H * k + "px";
  Object.assign($(".dans-tel", t).style, { width: L + "px", height: H + "px", transform: `scale(${k})` });
  t.dataset.h = H;
}
addEventListener("resize", cadrerDemo);
class DemoFinie extends Error {}
function lancerDemo() {
  const n = ++tourDemo, page = DEMO[pageDemo], tel = $(".telephone"), calmee = calme.matches;
  if (!tel) return;
  cadrerDemo();
  const vues = $(".vues-tel", tel), doigt = $(".doigt", tel), H = +tel.dataset.h, nav = $("nav", tel);
  const encore = () => { if (n !== tourDemo || !tel.isConnected) throw new DemoFinie(); };
  let vue, haut = 0;
  const t = {
    async attendre(ms) { await dormir(ms); encore(); },
    /* glisse : le nouvel écran arrive de côté. Sinon il se fond dans l'ancien. */
    montrer(nom, rendre, glisse = true) {
      const avant = vue, m = document.createElement("main");
      m.className = "ecran-" + nom; m.innerHTML = avecExemple(rendre);
      vues.append(m);
      nav.innerHTML = ongletsHtml(nom === "exo" ? "exercices" : nom);
      if (nom === "accueil") ajuster($("#semaine", m), () => m.offsetHeight - H);
      if (glisse || !avant) haut = 0;
      haut = Math.min(haut, Math.max(0, m.offsetHeight - H));
      m.style.transform = `translateY(${-haut}px)`;
      vue = m;
      if (!avant) return;
      if (calmee) return avant.remove();
      const y = `translateY(${-haut}px)`;
      m.animate(glisse ? [{ opacity: 0, transform: `${y} translateX(40px)` }, { opacity: 1, transform: y }] : [{ opacity: 0 }, { opacity: 1 }], { duration: glisse ? 380 : 260, easing: "cubic-bezier(.2,.8,.2,1)" }).finished.then(() => avant.remove(), () => {});
    },
    animer(cible, images, reglages) { if (!calmee) for (const e of vue.querySelectorAll(cible)) e.animate(typeof images === "function" ? images(e) : images, { easing: "ease-in-out", fill: "backwards", ...reglages }); },
    /* cible : 1 pour descendre tout en bas, ou un élément à amener en haut de l'écran */
    async defiler(cible, ms) {
      const max = Math.max(0, vue.offsetHeight - H), e = cible === 1 ? null : $(cible, vue);
      const y = cible === 1 ? Math.min(max, H * 1.15) : e ? Math.max(0, Math.min(max, placeDans(e, vue)[1] - (cible.startsWith("[") ? H * .4 : 60))) : haut;
      if (Math.abs(y - haut) < 4) return;
      const a = vue.animate([{ transform: `translateY(${-haut}px)` }, { transform: `translateY(${-y}px)` }], { duration: ms, easing: "cubic-bezier(.45,.05,.25,1)", fill: "forwards" });
      haut = y; vue.style.transform = `translateY(${-y}px)`;
      await a.finished; a.cancel(); encore();
    },
    async toucher(cible) {
      const e = $(cible, vue);
      if (!e) return;
      const [x, y] = placeDans(e, vue);
      doigt.style.left = x + e.offsetWidth / 2 + "px"; doigt.style.top = y - haut + e.offsetHeight / 2 + "px";
      doigt.animate([{ opacity: 0, transform: "translate(26px,44px) scale(1.3)" }, { opacity: 1, transform: "none", offset: .5 }, { opacity: 1, transform: "scale(.72)", offset: .68 }, { opacity: 1, transform: "none", offset: .82 }, { opacity: 0, transform: "scale(1.5)" }], { duration: 900, easing: "ease-out" });
      await t.attendre(620);
    },
  };
  /* Sans les animations, chaque page montre juste son écran */
  if (calmee) t.attendre = t.toucher = t.defiler = () => { throw new DemoFinie(); };
  /* La démonstration recommence tant qu'on reste sur la page. C'est à lui de passer à la suivante. */
  (async () => { for (;;) { await page.scene(t); await t.attendre(1300); } })().catch((e) => { if (!(e instanceof DemoFinie)) console.error(e); });
}
/* Où est un élément dans son écran, sans tenir compte de la réduction ni du défilement */
function placeDans(e, dans) {
  const k = dans.getBoundingClientRect().width / dans.offsetWidth, a = e.getBoundingClientRect(), b = dans.getBoundingClientRect();
  return [(a.left - b.left) / k, (a.top - b.top) / k];
}
function allerPageDemo(i) {
  pageDemo = i;
  feuilles.at(-1).dessiner();
  lancerDemo();
}
ACTIONS.pageDemo = (b) => allerPageDemo(+b.dataset.v);
ACTIONS.avantDemo = () => pageDemo ? allerPageDemo(pageDemo - 1) : montrerEtape("pitch");
ACTIONS.suiteDemo = () => pageDemo < DEMO.length - 1 ? allerPageDemo(pageDemo + 1) : fermerFeuille();
/* Depuis un onglet encore vide, ou depuis les paramètres */
ACTIONS.voirExemple = (b) => {
  demoSeule = true; pageDemo = Math.max(0, DEMO.findIndex((p) => p.id === b.dataset.v));
  const f = ouvrirFeuille(demoHtml, { pleine: true, titre: "Un exemple" });
  f.el.className = "feuille-demo";
  f.apres.push(() => { tourDemo++; });
  lancerDemo();
};
const lienExemple = (page) => `<button class="lien" data-a="voirExemple" data-v="${page}">Voir ce que ça donne une fois rempli</button>`;

/* Le mode « données d'exemple », pour montrer l'appli à quelqu'un. Voir vraies dans js/donnees.js : ses séances à lui ne bougent pas. */
async function modeExemple(oui) {
  while (feuilles.length) await fermerFeuille();
  taire(); ACTIONS.chut();
  if (oui) {
    const e = donneesExemple(), favoris = ["squat", "developpe-couche", "tractions"].map((id) => ({ id, favori: true }));
    passerEnExemple(copie({ exercices: favoris, seances: [...e.seances.values()], types: [...e.types.values()], reglages: [...reglagesExemple(e).values()] }));
  } else revenirAuxVraies();
  semaineVue = jourVu = partieVue = jourChoisi = moisVu = lundiVu = vueCal = muscleVu = barreVue = axeVu = tour = null;
  vueExos = "types"; filtreEcran = { q: "", groupe: "" }; periode = "mois"; tousMuscles = false; progresVu = 0;
  document.documentElement.classList.toggle("exemple", !!vraies);
  $("#bandeau-exemple").hidden = !vraies;
  colorer(); dessiner();
  dire(oui ? "C'est rempli avec un an de fausses séances, va voir les onglets." : "T'as retrouvé tes données à toi.");
}
SAISIES.modeExemple = (i) => modeExemple(i.checked);
ACTIONS.finExemple = () => modeExemple(false);
/* S'il a oublié de le couper, ses vraies données reviennent toutes seules quand il rouvre l'appli plus tard */
let exempleCache = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) exempleCache = Date.now();
  else if (vraies && Date.now() - exempleCache > 36e5) modeExemple(false);
});
