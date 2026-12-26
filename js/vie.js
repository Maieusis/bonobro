/* Ce qui rend les singes vivants : les phrases du chimpanzé, ses humeurs, les cris et les bébés gorilles. */

/* Une phrase au hasard, en évitant les dernières déjà dites */
function piocher(liste) {
  const dits = reglage("dits", []), neuves = liste.filter((t) => !dits.includes(t));
  const t = auHasard(neuves.length ? neuves : liste.filter((x) => x !== dits.at(-1)).concat(liste.length === 1 ? liste : []));
  regler1("dits", [...dits.filter((x) => x !== t), t].slice(-60));
  return t;
}

/* Les cris, jamais deux fois le même de suite. Un téléphone peut les refuser tant qu'on n'a rien touché, et ce n'est pas grave. */
const CRIS = {
  chimpanze: ["chimpanze", "chimpanze-5", "chimpanze-6", "chimpanze-7"], court: ["chimpanze-2", "chimpanze-3", "chimpanze-4"],
  gorille: ["gorille", "gorille-3", "gorille-4"], grogne: ["gorille-2"], rale: ["rale", "rale-2", "rale-3", "rale-4"],
};
const dernierCri = {};
function crier(nom, volume = .8) {
  if (!reglage("cris", true)) return;
  const cri = dernierCri[nom] = auHasard(CRIS[nom].filter((x) => CRIS[nom].length < 2 || x !== dernierCri[nom])), a = new Audio(`sons/${cri}.mp3`);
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

let bulleFin = 0, motA = 0, prochainMot = 0, aParle = false, vexeJusqua = 0, touches = [];
function parler(texte) {
  const h = $(".ecran-accueil .haut");
  if (!h) return;
  clearTimeout(bulleFin);
  $("#bulle")?.remove();
  h.insertAdjacentHTML("beforeend", `<button id="bulle" data-a="chut" class="${texte.length > 85 ? "bavarde" : ""} ${chimp.allonge() ? "" : "etroite"}">${net(texte).replace(/\S+-\S+/g, "<nobr>$&</nobr>")}</button>`);
  h.classList.add("parle");
  motA = Date.now(); prochainMot = 3e4 + Math.random() * 3e4;
  bulleFin = setTimeout(ACTIONS.chut, 2600 + texte.length * 65);
}
ACTIONS.chut = () => { clearTimeout(bulleFin); $("#bulle")?.remove(); $(".haut")?.classList.remove("parle"); };

/* Il parle à l'ouverture, et quand on revient après quelques minutes */
function saluer() {
  if (aParle || vexe() || adresse()[0] !== "accueil" || feuilles.length || document.hidden) return;
  aParle = true;
  parler(piocher(humeur()));
  if (Math.random() < .2) crier(auHasard(["rale", "court"]), .5);
}
/* Ensuite il relance de temps en temps, tant qu'on le voit et qu'on ne touche à rien : toutes les 30 à 60 secondes.
   De retour sur l'accueil, il attend moins longtemps. */
let accueilA = 0;
setInterval(() => {
  const c = $("#chimp"), t = Date.now();
  if (!c || document.hidden || feuilles.length) { accueilA = 0; return; }
  accueilA ||= t;
  if (!aParle || vexe() || !chimp.allonge() || $("#bulle") || t - dernierGeste < 2500 || c.getBoundingClientRect().bottom < 90) return;
  if (t - motA < (t - accueilA < 9000 ? 15000 : prochainMot)) return;
  const hasard = Math.random();
  parler(piocher(hasard < .15 ? TEXTES.anecdotes : hasard < .75 ? TEXTES.chimpanze.ennui : humeur()));
  if (Math.random() < .3) crier(auHasard(["rale", "court"]), .4);
}, 1500);
let parti = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) parti = Date.now();
  else if (parti && Date.now() - parti > 18e4) { aParle = false; setTimeout(saluer, 900); }
});

/* Le toucher : une banane, puis il s'agace, puis il se redresse et te fixe. Il ne quitte jamais le bandeau. */
const vexe = () => Date.now() < vexeJusqua;
ACTIONS.toucherChimp = () => {
  if (vexe()) return;
  const t = Date.now();
  touches = [...touches.filter((x) => t - x < 15000), t];
  const n = touches.length - 2, suite = TEXTES.chimpanze.touche;
  if (n < 0) return chimp.banane() || lancerBanane();
  parler(auHasard(suite[Math.min(n, suite.length - 1)]));
  if (n < suite.length - 1) return;
  touches = [];
  crier("rale", .6);
  vexeJusqua = t + 12000;
  chimp.fixer();
};

/* Les bébés gorilles : seulement sur les écrans à onglets, jamais pendant un geste, une saisie ou une séance */
let dernierGeste = 0, enScene = false, derniereScene = "";
for (const t of ["pointerdown", "scroll", "input"]) addEventListener(t, () => { dernierGeste = Date.now(); }, { capture: true, passive: true });
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
/* Un bébé gorille à l'écran : son film, sa largeur en points, et de quel côté il regarde (1 : vers la droite) */
const DISTRIBUTION = {};
async function acteur(film, { rang = 0, large = 150, x = 0, sens = 1, classe = "", boucle = true, depart = 0, attend = false } = {}) {
  const p = DISTRIBUTION[film + rang] ??= projecteur(film, { boucle }), o = document.createElement("div");
  await p.pret();
  p.caler(depart);
  o.className = classe; o.style.width = large + "px"; o.style.transform = `translateX(${x}px)`;
  p.toile.style.transform = sens < 0 ? "scaleX(-1)" : "";
  p.toile.classList.remove("vu");
  o.append(p.toile); $("#piste").append(o);
  if (!attend) p.jouer();
  return { o, p, bouger: (images, opt) => o.animate(images, { fill: "both", ...opt }).finished };
}
const versX = (a, b) => [{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }];
/* Des petits qui filent à travers l'écran. Le film boucle sans raccord visible, et tous sont prêts avant le premier départ.
   [départ en millisecondes, film, largeur en points, moment du film où il commence : ils ne courent pas au même pas] */
const TROUPE = () => [[0, "bebe-banane", 92, 0], [440 + Math.random() * 180, "bebe-court", 80, .17], [820 + Math.random() * 260, "bebe-court", 69, .33]];
async function traverser(sens, L, troupe = TROUPE(), duree = 2050 + Math.random() * 450) {
  const coureurs = [];
  for (const [rang, [retard, film, large, depart]] of troupe.entries()) {
    const a = sens > 0 ? -large - 8 : L + 8, b = sens > 0 ? L + 8 : -large - 8;
    coureurs.push([retard, a, b, await acteur(film, { rang, large, sens, x: a, depart, attend: true })]);
  }
  await Promise.all(coureurs.map(async ([retard, a, b, s], n) => {
    await dormir(retard);
    await s.p.jouer();
    await s.bouger(versX(a, b), { duration: duree * (1 - .03 * n) });
    s.o.remove();
  }));
}
const SCENES = {
  /* Le premier a la banane, les deux autres la veulent */
  course: (L) => traverser(Math.random() < .6 ? 1 : -1, L),
  /* Il file seul avec la banane, tombe sur les deux autres hors de l'écran, et revient à fond avec eux aux fesses */
  async demiTour(L) {
    const sens = Math.random() < .5 ? 1 : -1;
    await traverser(sens, L, [[0, "bebe-banane", 92, 0]], 2300);
    await dormir(650);
    await traverser(-sens, L, [[0, "bebe-banane", 92, .2], [260, "bebe-court", 80, .17], [520, "bebe-court", 69, .33]], 1550);
  },
  /* Une tête surgit du côté, regarde, et disparaît. Les doigts s'accrochent au bord. */
  async tete(L, bord = auHasard(["gauche", "droite"])) {
    const t = await acteur("bebe-tete", { large: 112, classe: `coucou ${bord}`, boucle: false, depart: .4 });
    t.o.style.transform = "";
    t.o.style.top = 30 + Math.random() * 26 + "vh";
    const toile = t.p.toile, cache = { transform: "translateY(88%)" }, sorti = { transform: "none" };
    await toile.animate([cache, { transform: "translateY(-5%)", offset: .72 }, sorti], { duration: 300, easing: "cubic-bezier(.2,.7,.3,1)", fill: "both" }).finished;
    t.o.classList.add("accroche");
    await dormir(2100);
    t.o.classList.remove("accroche");
    await toile.animate([sorti, cache], { duration: 190, easing: "cubic-bezier(.6,0,1,.6)", fill: "both" }).finished;
    t.o.remove();
    toile.getAnimations().forEach((x) => x.cancel());
  },
};
/* Jamais sur l'accueil, où il y a déjà assez de monde qui bouge */
const peutJouer = () => !enScene && adresse()[0] !== "accueil" && !calme.matches && !document.hidden && !feuilles.length && document.body.classList.contains("avec-onglets") && reglage("gorilles", true);
addEventListener("hashchange", () => { $("#piste").hidden = adresse()[0] === "accueil"; });
async function jouerScene(nom, ...suite) {
  if (!peutJouer()) return;
  enScene = true;
  derniereScene = nom || auHasard(["course", "demiTour", "tete"].filter((x) => x !== derniereScene));
  try { await SCENES[derniereScene]($("#piste").clientWidth, ...suite); }
  finally { $("#piste").innerHTML = ""; enScene = false; }
}
/* Quelques secondes après l'ouverture, puis quelques secondes de calme entre deux. S'il touche l'écran, on attend qu'il ait fini. */
(async () => {
  for (let attente = 3500; ; attente = 5000 + Math.random() * 5000) {
    await dormir(attente);
    while (Date.now() - dernierGeste < 1500 || !peutJouer()) await dormir(1000);
    await jouerScene().catch(() => {});
  }
})();
