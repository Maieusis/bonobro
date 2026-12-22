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
  h.insertAdjacentHTML("beforeend", `<button id="bulle" data-a="chut" class="${texte.length > 85 ? "bavarde" : ""} ${chimp.allonge() ? "" : "etroite"}">${net(texte)}</button>`);
  h.classList.add("parle");
  bulleFin = setTimeout(ACTIONS.chut, 2600 + texte.length * 65);
}
ACTIONS.chut = () => { clearTimeout(bulleFin); $("#bulle")?.remove(); $(".haut")?.classList.remove("parle"); };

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
  if (n < 0) return chimp.banane() || lancerBanane();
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
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
/* Un bébé gorille à l'écran : son film, sa largeur en points, et de quel côté il regarde (1 : vers la droite) */
const DISTRIBUTION = {};
async function acteur(film, { rang = 0, large = 150, x = 0, sens = 1, classe = "", boucle = true, depart = 0 } = {}) {
  const p = DISTRIBUTION[film + rang] ??= projecteur(film, { boucle }), o = document.createElement("div");
  await p.pret();
  p.caler(depart);
  o.className = classe; o.style.width = large + "px"; o.style.transform = `translateX(${x}px)`;
  p.toile.style.transform = sens < 0 ? "scaleX(-1)" : "";
  p.toile.classList.remove("vu");
  o.append(p.toile); $("#piste").append(o);
  p.jouer();
  return { o, p, bouger: (images, opt) => o.animate(images, { fill: "both", ...opt }).finished };
}
const versX = (a, b) => [{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }];
/* À cette allure, les mains et les pieds accrochent le sol : une demi-largeur par seconde */
const allure = (distance, large) => Math.abs(distance) / (large * .5) * 1000;
/* Quelques-uns traversent l'écran en courant */
function traverser(troupe, sens, L) {
  return Promise.all(troupe.map(async ([retard, large, film], rang) => {
    await dormir(retard);
    const a = sens > 0 ? -large - 10 : L + 10, b = sens > 0 ? L + 10 : -large - 10;
    const s = await acteur(film, { rang, large, sens, x: a, depart: rang * 1.7 });
    await s.bouger(versX(a, b), { duration: allure(b - a, large) });
    s.o.remove();
  }));
}
const SCENES = {
  /* Le premier a la banane, les deux autres la veulent */
  course: (L) => traverser([[0, 156, "bebe-banane"], [1900 + Math.random() * 500, 144, "bebe-court"], [3500 + Math.random() * 700, 128, "bebe-court"]], Math.random() < .6 ? 1 : -1, L),
  /* Celui à la banane s'arrête et cherche les autres. Ils arrivent quand il est parti, et du mauvais côté. */
  async perdu(L) {
    const l = 156, m = L * .45 - l / 2, a = await acteur("bebe-banane", { large: l, x: -l - 10 });
    await a.bouger(versX(-l - 10, m), { duration: allure(m + l + 10, l) });
    const d = 112, b = await acteur("bebe-perdu", { large: d, x: m + (l - d) / 2, boucle: false });
    a.o.style.visibility = "hidden";
    await dormir(7900);
    a.o.style.visibility = ""; b.o.remove();
    await a.bouger(versX(m, L + 10), { duration: allure(L + 10 - m, l) });
    a.o.remove();
    await dormir(500);
    await traverser([[0, 144, "bebe-court"], [1500, 128, "bebe-court"]], -1, L);
  },
  /* Une tête sort du bord, regarde, et repart. Les doigts s'accrochent au bord une fois en haut. */
  async tete(L, bord = auHasard(["bas", "bas", "gauche", "droite"])) {
    const l = 168, t = await acteur("bebe-tete", { large: l, classe: `coucou ${bord}`, boucle: false });
    t.o.style.transform = "";
    if (bord === "bas") t.o.style.left = 16 + Math.random() * (L - l - 32) + "px"; else t.o.style.top = 30 + Math.random() * 26 + "vh";
    const toile = t.p.toile, cache = { transform: "translateY(86%)" }, sorti = { transform: "none" };
    await toile.animate([cache, sorti], { duration: 900, easing: "cubic-bezier(.3,1.2,.5,1)", fill: "both" }).finished;
    t.o.classList.add("accroche");
    await dormir(6900);
    t.o.classList.remove("accroche");
    await toile.animate([sorti, cache], { duration: 600, easing: "ease-in", fill: "both" }).finished;
    t.o.remove();
    toile.getAnimations().forEach((x) => x.cancel());
  },
};
const peutJouer = () => !enScene && !calme.matches && !document.hidden && !feuilles.length && document.body.classList.contains("avec-onglets") && reglage("gorilles", true);
async function jouerScene(nom, ...suite) {
  if (!peutJouer()) return;
  enScene = true;
  derniereScene = nom || auHasard(["course", "course", "tete", "tete", "perdu"].filter((x) => x !== derniereScene));
  try { await SCENES[derniereScene]($("#piste").clientWidth, ...suite); }
  finally { $("#piste").innerHTML = ""; enScene = false; }
}
/* La première juste après l'ouverture, puis quelques secondes de calme entre deux. S'il touche l'écran, on attend qu'il ait fini. */
(async () => {
  for (let attente = 3500; ; attente = 5000 + Math.random() * 5000) {
    await dormir(attente);
    while (Date.now() - dernierGeste < 1500 || !peutJouer()) await dormir(1000);
    await jouerScene().catch(() => {});
  }
})();
