/* Ce qui rend les singes vivants : les phrases du chimpanzé, ses humeurs, les cris et les bébés gorilles. */

/* Une phrase au hasard, en évitant les dernières déjà dites */
function piocher(liste) {
  const dits = reglage("dits", []), neuves = liste.filter((t) => !dits.includes(t));
  const t = auHasard(neuves.length ? neuves : liste.filter((x) => x !== dits.at(-1)).concat(liste.length === 1 ? liste : []));
  regler1("dits", [...dits.filter((x) => x !== t), t].slice(-28));
  return t;
}

/* Les cris. Un téléphone peut les refuser tant qu'on n'a rien touché, et ce n'est pas grave. */
function crier(nom, volume = .8) {
  if (!reglage("cris", true)) return;
  const a = new Audio(`sons/${nom}.mp3`);
  a.volume = volume;
  a.play().catch(() => {});
}

/* Ce qu'il a envie de dire quand on ouvre l'appli : ça dépend de l'heure et des séances */
function humeur(maintenant = new Date()) {
  const T = TEXTES.chimpanze, j = aujourdhui(), h = maintenant.getHours(), faites = toutesSeances().filter(estFaite).sort(parOrdre), der = faites.at(-1);
  const groupes = (s) => groupesSeance(s, D.exos).map((g) => g.id), prevue = seancesDe(j).find((s) => !s.validee), hasard = Math.random();
  if (h >= 23 || h < 4) return T.nuit;
  if (der && joursEntre(der.date, j) >= 5 && hasard < .75) return T.absent;
  if (prevue && groupes(prevue)[0] === "jambes" && hasard < .5) return T.jambes;
  if (prevue && hasard < .7) return T.prevu;
  if (h < 8 && hasard < .6) return T.matin;
  if (maintenant.getDay() === 1 && hasard < .4) return T.lundi;
  if (faites.length >= 2 && faites.slice(-2).every((s) => groupes(s)[0] === "pecs") && hasard < .5) return T.pecs;
  if (faites.length && !prevue && der.date !== j && hasard < .35) return T.rien;
  return T.ouvre;
}

let bulleFin = 0, aParle = false, vexeJusqua = 0, touches = [];
function parler(texte) {
  const h = $(".ecran-accueil .haut");
  if (!h) return;
  clearTimeout(bulleFin);
  $("#bulle")?.remove();
  h.insertAdjacentHTML("beforeend", `<button id="bulle" data-a="chut" class="${texte.length > 85 ? "bavarde" : ""}">${net(texte)}</button>`);
  h.classList.add("parle"); $("#chimp").classList.add("parle");
  bulleFin = setTimeout(ACTIONS.chut, 2600 + texte.length * 65);
}
ACTIONS.chut = () => { clearTimeout(bulleFin); $("#bulle")?.remove(); for (const x of document.querySelectorAll(".haut, #chimp")) x.classList.remove("parle"); };

/* Il parle une fois par ouverture, puis quand on revient après une demi-heure */
function saluer() {
  if (aParle || vexe() || adresse()[0] !== "accueil" || feuilles.length || document.hidden) return;
  aParle = true;
  parler(piocher(humeur()));
  if (Math.random() < .12) crier("rale", .5);
}
let parti = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) parti = Date.now();
  else if (parti && Date.now() - parti > 18e5) { aParle = false; setTimeout(saluer, 900); }
});

/* Le toucher : une banane, puis il s'agace, puis il se casse deux minutes derrière la carte */
const vexe = () => Date.now() < vexeJusqua;
ACTIONS.toucherChimp = () => {
  const c = $("#chimp");
  if (vexe()) { if (!calme.matches) c.animate([{ translate: "0 0" }, { translate: "0 16px", offset: .3 }, { translate: "0 0" }], 900); return; }
  const t = Date.now();
  touches = [...touches.filter((x) => t - x < 15000), t];
  const n = touches.length - 2, suite = TEXTES.chimpanze.touche;
  if (n < 0) return lancerBanane();
  parler(auHasard(suite[Math.min(n, suite.length - 1)]));
  if (!calme.matches) c.animate([{ rotate: "0deg" }, { rotate: "-4deg" }, { rotate: "4deg" }, { rotate: "0deg" }], 260);
  if (n < suite.length - 1) return;
  touches = [];
  crier("rale", .6);
  vexeJusqua = t + 12e4;
  setTimeout(() => { ACTIONS.chut(); $("#chimp")?.classList.add("vexe"); }, 1700);
  setTimeout(() => $("#chimp")?.classList.remove("vexe"), 12e4);
};

/* L'anecdote du jour : la même toute la journée, une autre demain */
const anecdote = (j = aujourdhui()) => TEXTES.anecdotes[Math.abs(joursEntre("2026-12-26", j)) % TEXTES.anecdotes.length];

/* Les bébés gorilles : seulement sur les écrans à onglets, jamais pendant un geste, une saisie ou une séance */
let dernierGeste = 0, enScene = false, derniereScene = "";
for (const t of ["pointerdown", "scroll", "input"]) addEventListener(t, () => { dernierGeste = Date.now(); }, { capture: true, passive: true });
const LARGE = 116;
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
function acteur(image, { taille = 1, x = 0, cadre = null, sens = 1, classe = "" } = {}) {
  const o = document.createElement("div"), g = document.createElement("i");
  o.className = classe; g.className = image;
  g.style.transform = `scale(${sens * taille},${taille})`;
  if (cadre != null) { g.style.animation = "none"; poserCadre(g, cadre); }
  o.style.transform = `translateX(${x}px)`;
  o.append(g); $("#piste").append(o);
  return { o, g, bouger: (images, opt) => o.animate(images, { fill: "both", ...opt }).finished };
}
const CADRES = { perdu: 5, bagarre: 8, curieux: 4 };
const poserCadre = (g, n) => { g.style.backgroundPositionX = `${n / (CADRES[g.className] - 1) * 100}%`; };
const versX = (a, b) => [{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }];
/* Quelques-uns traversent l'écran en courant */
function traverser(troupe, sens, L, vitesse = .085) {
  const a = sens > 0 ? -LARGE - 20 : L + 20, b = sens > 0 ? L + 20 : -LARGE - 20;
  return Promise.all(troupe.map(async ([retard, taille, image], n) => {
    await dormir(retard);
    const s = acteur(image, { taille, sens, x: a });
    s.g.style.animationDelay = `${-n * .19}s`;
    await s.bouger(versX(a, b), { duration: Math.abs(b - a) / (vitesse * (1 + .03 * n)) });
    s.o.remove();
  }));
}
const SCENES = {
  /* Le premier a la banane, les deux autres la veulent */
  course: (L) => traverser([[0, 1.1, "gorille-banane"], [1300 + Math.random() * 400, .98, "gorille"], [2300 + Math.random() * 500, .88, "gorille"]], Math.random() < .6 ? 1 : -1, L),
  /* Celui à la banane s'arrête et cherche les autres. Ils arrivent quand il est parti, et du mauvais côté. */
  async perdu(L) {
    const m = L * .42 - LARGE / 2, a = acteur("gorille-banane", { taille: 1.1, x: -LARGE - 20 });
    await a.bouger(versX(-LARGE - 20, m), { duration: (m + LARGE + 20) / .085 });
    a.g.className = "perdu"; a.g.style.animation = "none";
    for (const [n, t] of [[0, 700], [1, 170], [2, 900], [3, 170], [4, 1800], [3, 170], [2, 1300], [1, 170], [0, 1200]]) { poserCadre(a.g, n); await dormir(t); }
    a.g.className = "gorille-banane"; a.g.style.animation = "";
    await a.bouger(versX(m, L + 20), { duration: (L - m) / .085 });
    a.o.remove();
    await dormir(500);
    await traverser([[0, .98, "gorille"], [1000, .88, "gorille"]], -1, L);
  },
  /* Deux petits se mettent des claques, puis l'un des deux se sauve */
  async bagarre(L) {
    const m = LARGE + Math.random() * (L - LARGE * 2.6), bas = "translateY(110px)";
    const a = acteur("bagarre", { taille: 1.06, x: m - 32 }), b = acteur("bagarre", { taille: 1, sens: -1, x: m + 32 });
    b.g.style.animationDelay = "-.4s";
    const pose = (x, y) => ({ transform: `translateX(${x}px) ${y || ""}` });
    await Promise.all([a.bouger([pose(m - 32, bas), pose(m - 32)], { duration: 600, easing: "ease-out" }), b.bouger([pose(m + 32, bas), pose(m + 32)], { duration: 600, delay: 300, easing: "ease-out" })]);
    a.bouger([0, 9, -4, 12, 0, 7, -3, 10, 0, 6, 0].map((d) => pose(m - 32 + d)), { duration: 5600 });
    await b.bouger([0, -8, 6, -11, 3, -6, 5, -9, 2, -5, 0].map((d) => pose(m + 32 + d)), { duration: 5600 });
    for (const [s, x, retard, taille] of [[b, m + 32, 0, 1], [a, m - 32, 700, 1.06]]) setTimeout(() => {
      s.g.className = "gorille"; s.g.style.animationDelay = ""; s.g.style.transform = `scale(${taille})`;
      s.bouger(versX(x, L + 20), { duration: (L + 20 - x) / .1 }).then(() => s.o.remove());
    }, retard);
    await dormir((L + 60 - m) / .1 + 500);
  },
  /* Une tête sort du bord, regarde, et repart */
  async tete(L, bord = auHasard(["bas", "bas", "gauche", "droite"])) {
    const t = acteur("curieux", { classe: `coucou ${bord}`, cadre: 0 });
    t.o.style.transform = "";
    if (bord === "bas") t.o.style.left = 20 + Math.random() * (L - 160) + "px"; else t.o.style.top = 34 + Math.random() * 26 + "vh";
    const cache = { transform: "translateY(100%)" }, sorti = { transform: "translateY(0)" };
    await t.bouger([cache, sorti], { duration: 1100, easing: "cubic-bezier(.3,1.3,.5,1)" });
    const cote = Math.random() < .5 ? [1, 2] : [2, 1];
    for (const [n, ms] of [[0, 1100], [3, 150], [0, 700], [cote[0], 1600], [0, 500], [cote[1], 1500], [0, 900], [3, 150], [0, 800]]) { poserCadre(t.g, n); await dormir(ms); }
    await t.bouger([sorti, cache], { duration: 700, easing: "ease-in" });
    t.o.remove();
  },
};
const peutJouer = () => !enScene && !calme.matches && !document.hidden && !feuilles.length && document.body.classList.contains("avec-onglets") && reglage("gorilles", true);
async function jouerScene(nom, ...suite) {
  if (!peutJouer()) return;
  enScene = true;
  derniereScene = nom || auHasard(["course", "course", "tete", "tete", "perdu", "bagarre"].filter((x) => x !== derniereScene));
  try { await SCENES[derniereScene]($("#piste").clientWidth, ...suite); }
  finally { $("#piste").innerHTML = ""; enScene = false; }
}
/* La première peu après l'ouverture, puis une toutes les demi-minutes environ */
(function hasard(attente) { setTimeout(() => { if (Date.now() - dernierGeste > 1500) jouerScene(); hasard(16000 + Math.random() * 16000); }, attente); })(9000);
