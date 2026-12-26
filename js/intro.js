/* Le tout premier lancement : le cadeau des petits gorilles, l'orang-outan qui se présente avec sa vanne, à quoi sert l'appli, puis la démo des onglets (js/demo.js). Le guide prend la suite sur le vrai accueil.
   Rien n'avance tout seul : on lit à son rythme, et on peut toujours revenir en arrière.
   On peut la revoir depuis les paramètres. */
let etape = "";
const petitsNoel = `<span class="petits filme" data-film="bebes-noel"><img src="images/bebes-noel.webp" alt=""></span>`;
const UN_AN = "M12 94 38 90 62 80 88 82 112 71 138 66 162 68 188 55 212 50 238 44 262 33 282 32 304 22";
/* Le bouton pour continuer, avec « Précédent » à côté pour revenir d'une page */
const suiteIntro = (avant, bouton) => `<div class="deux-boutons"><button class="grand doux" data-a="etape" data-v="${avant}">Précédent</button>${bouton}</div>`;
const ETAPES = {
  paquet: () => `<div class="scene-cadeau"><button data-a="ouvrirCadeau" aria-label="Ouvrir le cadeau">${petitsNoel}<img class="boite" src="images/cadeau-boite.webp" alt=""><img class="couvercle" src="images/cadeau-couvercle.webp" alt=""></button></div>
    <h2>Les petits ont un truc pour toi</h2><p>Touche le paquet.</p>`,
  noel: () => `<div class="pluie" aria-hidden="true">${calme.matches ? "" : Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;animation-delay:${(i * .13) % 1.4}s;--t:${(i * 83) % 360}deg">${banane()}</i>`).join("")}</div>
    <div class="espace"></div><div class="scene-cadeau ouvert"><div>${petitsNoel}<img class="boite" src="images/cadeau-boite.webp" alt=""><img class="couvercle" src="images/cadeau-couvercle.webp" alt=""></div></div>
    <h2 class="noel">${net(TEXTES.cadeau.titre)}</h2><p>${net(TEXTES.cadeau.mot)}</p><div class="espace"></div><button class="grand" data-a="etape" data-v="micro">Voir ce que c'est</button>`,
  micro: () => `<button class="lien passer" data-a="etape" data-v="pitch">Passer</button><div class="loge">${vivant("orang")}</div><h2>Moi je suis là pour te guider</h2><p>Pour commencer, dis à voix haute :</p><p class="a-dire">« Démarrer la séance »</p>
    <div class="ecoute"><span class="ondes" aria-hidden="true">${"<i></i>".repeat(9)}</span><span>J'écoute…</span></div><div class="espace"></div><div class="tard"><p>Un problème ?</p>${suiteIntro("noel", `<button class="grand" data-a="etape" data-v="vanne">Activer le micro</button>`)}</div>`,
  vanne: () => `<div class="loge">${vivant("orang")}</div><div class="espace"></div><h2 class="grosse">C'est une vanne, faut pas abuser, y a pas de micro</h2><div class="espace"></div>${suiteIntro("micro", `<button class="grand" data-a="etape" data-v="pitch">OK, et ça sert à quoi ?</button>`)}`,
  /* La seule page qui dit à quoi sert l'appli : ceux qui la reçoivent n'en savent rien. Elle n'a donc pas de bouton « Passer ». */
  pitch: () => `<div class="loge">${vivant("orang")}</div><h2>Voici BonoBro, l'appli pour suivre tes performances à la salle</h2>
    <p>Tu peux y noter et planifier tes exercices, et plus tu l'utilises, plus t'as de statistiques sur toi.</p>
    <figure class="un-an" role="img" aria-label="Exemple : 20 kilos de plus au développé couché en un an"><figcaption><span>Développé couché</span><b>+20 kg en un an</b></figcaption>
      <svg viewBox="0 0 320 112" aria-hidden="true"><path class="sous" d="${UN_AN}V112H12z"/><path class="trait" pathLength="1" d="${UN_AN}"/><circle class="debut" cx="12" cy="94" r="5"/><circle cx="304" cy="22" r="6.5"/><text x="10" y="80">60 kg</text><text class="fin" x="288" y="17">80 kg</text></svg>
      <div><small>Janvier</small><small>Juin</small><small>Décembre</small></div></figure>
    <p class="but">L'objectif, c'est pas simplement d'organiser tes séances, c'est surtout de voir ton évolution sur la durée (et gagner des bananes).</p><div class="espace"></div>${suiteIntro("vanne", `<button class="grand" data-a="etape" data-v="demo">Montre-moi</button>`)}`,
};
function montrerEtape(nom) {
  etape = nom;
  const f = feuilles.at(-1);
  f.el.className = nom === "demo" ? "feuille-demo" : "feuille pleine";
  f.dessiner();
  if (nom === "demo") lancerDemo();
  $("section", f.el).focus({ preventScroll: true });
}
function introduction() {
  etape = "paquet";
  const f = ouvrirFeuille(() => etape === "demo" ? demoHtml() : `<div class="intro ${etape}">${ETAPES[etape]()}</div>`, { pleine: true, titre: "Bienvenue" });
  f.apres.push(() => { regler1("intro", true); setTimeout(guider, 350); });
}
ACTIONS.etape = (b) => { demoSeule = false; pageDemo = 0; montrerEtape(b.dataset.v); };
ACTIONS.ouvrirCadeau = () => {
  if (etape !== "paquet") return;
  crier("chimpanze");
  montrerEtape("noel");
};
ACTIONS.finIntro = () => fermerFeuille();
ACTIONS.revoirIntro = () => introduction();

/* Le guide : l'orang-outan montre lui-même les vrais boutons de l'accueil, en cinq bulles. On peut passer à tout moment. */
const GUIDE_ENTIER = [
  { cible: "#creer i", rond: true, titre: "Ici tu peux ajouter ta séance", texte: "Tu peux faire une séance sur mesure, ou créer tes propres séances préenregistrées." },
  { cible: "#semaine .sept", titre: "Là c'est la semaine en cours", texte: "Tu peux toucher les jours pour revoir tes séances ou en ajouter de nouvelles." },
  { cible: "#compte", rond: true, titre: "Ici c'est ton stock de bananes", texte: () => `T'en gagneras en fonction de tes exercices : ${BANANES_EXO} si tu complètes un exercice, et ${BANANES_RECORD} si tu bats un record. On t'a mis une petite boutique si tu veux acheter des conneries.` },
  { cible: "#muscles7 .corps-et-parties", titre: "Et lui c'est le gorille", texte: "Pour suivre les muscles que t'as sollicités sur tes dernières séances, tu peux regarder ce gorille. Il est pratique, et assez sympa." },
  { cible: "#sage", titre: "Moi, Julien m'a posé ici", texte: "Je vais essayer de te faire réfléchir. Et si je te fais chier j'comprends, tu peux m'enlever dans les paramètres." },
];
/* L'orang-outan ne parle de lui que s'il est encore sur l'accueil */
let GUIDE = GUIDE_ENTIER;
let pasGuide = 0;
function guider() {
  if (feuilles.length) return;
  if (adresse()[0] !== "accueil") { aller("accueil"); return setTimeout(guider, 250); }
  GUIDE = GUIDE_ENTIER.filter((e) => { const c = $(e.cible)?.getBoundingClientRect(); return c?.height && (e.rond || c.bottom <= $("#onglets").getBoundingClientRect().top + 30); });
  pasGuide = 0; ACTIONS.chut(); scrollTo(0, 0);
  const f = ouvrirFeuille(() => {
    const { titre, texte } = GUIDE[pasGuide], fin = pasGuide === GUIDE.length - 1;
    return `<div class="loge">${vivant("orang")}<h2>${titre}</h2></div><p>${typeof texte === "function" ? texte() : texte}</p><span class="points" role="img" aria-label="${pasGuide + 1} sur ${GUIDE.length}">${GUIDE.map((_, i) => `<i class="${i === pasGuide ? "ici" : ""}"></i>`).join("")}</span><div class="suite">${pasGuide ? `<button class="lien" data-a="avantGuide">Précédent</button>` : ""}<i class="espace"></i>${fin ? "" : `<button class="lien" data-a="fermerFeuille">Passer</button>`}<button class="grand" data-a="suiteGuide">${fin ? "C'est parti" : "Suivant"}</button></div>`;
  }, { titre: "Le guide" });
  f.el.classList.add("guide");
  $(".voile", f.el).dataset.a = "suiteGuide";
  $(".voile", f.el).insertAdjacentHTML("afterend", '<i class="trou"></i>');
  poserGuide();
  f.apres.push(() => { regler1("guide", true); setTimeout(saluer, 900); });
}
/* La bulle se met du côté où il y a de la place, et sa pointe vise le bouton */
function poserGuide() {
  const g = $(".guide");
  if (!g) return;
  const { cible, rond } = GUIDE[pasGuide], r = $(cible).getBoundingClientRect(), m = 7, trou = $(".trou", g).style, b = $("section", g), haut = b.offsetHeight + 32, enBas = r.top > innerHeight / 2 || (innerHeight - r.bottom < haut && r.top > innerHeight - r.bottom);
  trou.left = r.left - m + "px"; trou.top = r.top - m + "px"; trou.width = r.width + 2 * m + "px"; trou.height = r.height + 2 * m + "px"; trou.borderRadius = rond ? "99px" : "20px";
  const large = b.offsetWidth, x = r.left + r.width / 2, gauche = Math.max(14, Math.min(innerWidth - large - 14, x - large / 2));
  b.style.left = gauche + "px"; b.style.top = enBas ? "auto" : r.bottom + 24 + "px"; b.style.bottom = enBas ? Math.min(innerHeight - r.top + 24, innerHeight - haut + 24) + "px" : "auto";
  b.style.setProperty("--pointe", Math.max(26, Math.min(large - 26, x - gauche)) + "px");
  b.classList.toggle("dessus", enBas);
}
addEventListener("resize", () => poserGuide());
ACTIONS.avantGuide = () => { pasGuide = Math.max(0, pasGuide - 1); feuilles.at(-1).dessiner(); poserGuide(); };
ACTIONS.suiteGuide = () => {
  if (++pasGuide >= GUIDE.length) { pasGuide = GUIDE.length - 1; return fermerFeuille(); }
  feuilles.at(-1).dessiner(); poserGuide();
};
