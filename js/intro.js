/* Le tout premier lancement : le cadeau des petits gorilles, puis la vanne de l'orang-outan. Le guide prend la suite.
   On peut passer à tout moment, et la revoir depuis les paramètres. */
let etape = "", minuteries = [];
const plusTard = (f, ms) => minuteries.push(setTimeout(f, calme.matches ? ms / 3 : ms));
const petitsNoel = `<span class="petits filme" data-film="bebes-noel"><img src="images/bebes-noel.webp" alt=""></span>`;
const passer = `<button class="lien passer" data-a="finIntro">Passer</button>`;
const ETAPES = {
  paquet: () => `<div class="scene-cadeau"><button data-a="ouvrirCadeau" aria-label="Ouvrir le cadeau">${petitsNoel}<img class="boite" src="images/cadeau-boite.webp" alt=""><img class="couvercle" src="images/cadeau-couvercle.webp" alt=""></button></div>
    <h2>Les petits ont un truc pour toi</h2><p>Touche le paquet.</p>`,
  noel: () => `<div class="pluie" aria-hidden="true">${calme.matches ? "" : Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;animation-delay:${(i * .13) % 1.4}s;--t:${(i * 83) % 360}deg">${banane()}</i>`).join("")}</div>
    <div class="scene-cadeau ouvert"><div>${petitsNoel}<img class="boite" src="images/cadeau-boite.webp" alt=""><img class="couvercle" src="images/cadeau-couvercle.webp" alt=""></div></div>
    <h2 class="noel">${net(TEXTES.cadeau.titre)}</h2><p>${net(TEXTES.cadeau.mot)}</p><div class="espace"></div><button class="grand" data-a="etape" data-v="micro">Voir ce que c'est</button>`,
  micro: () => `${passer}${vivant("orang")}<h2>Moi, je lis tes données. Lui, il mange des bananes.</h2><p>Pour commencer, dis à voix haute :</p><p class="a-dire">« Démarrer séance »</p>
    <div class="ecoute" role="status"><span class="ondes" aria-hidden="true">${"<i></i>".repeat(9)}</span><span id="ecoute">J'écoute…</span></div><div class="espace"></div><button class="grand doux tard" data-a="etape" data-v="vanne">Problème ?</button>`,
  vanne: () => `${passer}${vivant("orang")}<h2 class="grosse">C'est une vanne mec, il y a pas de micro</h2><div class="espace"></div><button class="grand" data-a="finIntro">OK, bien joué</button>`,
};
function montrerEtape(nom) {
  minuteries.forEach(clearTimeout); minuteries = [];
  etape = nom;
  const f = feuilles.at(-1);
  f.dessiner();
  $("section", f.el).focus({ preventScroll: true });
  if (nom === "micro") {
    for (const [ms, t] of [[3200, "Je n'entends rien…"], [6200, "Plus fort !"], [9200, "Plus près du téléphone."], [12500, "Les gens te regardent, continue."]]) plusTard(() => { const e = $("#ecoute"); if (e) e.textContent = t; }, ms);
  }
}
function introduction() {
  etape = "paquet";
  const f = ouvrirFeuille(() => `<div class="intro ${etape}">${ETAPES[etape]()}</div>`, { pleine: true, titre: "Bienvenue" });
  f.apres.push(() => { minuteries.forEach(clearTimeout); regler1("intro", true); setTimeout(guider, 350); });
}
ACTIONS.etape = (b) => montrerEtape(b.dataset.v);
ACTIONS.ouvrirCadeau = () => {
  if (etape !== "paquet") return;
  crier("chimpanze");
  montrerEtape("noel");
};
ACTIONS.finIntro = () => fermerFeuille();
ACTIONS.revoirIntro = () => introduction();

/* Le guide : quatre bulles posées sur les vrais boutons de l'accueil. On peut passer à tout moment. */
const GUIDE = [
  { cible: "#creer i", rond: true, titre: "Ajoute ta séance ici", texte: "Touche tes exercices, ou écris-les tous d'un coup. Les poids, c'est seulement si tu veux." },
  { cible: "#semaine .sept", titre: "Ta semaine", texte: "Touche un jour pour voir ta séance ou en ajouter une, même après coup." },
  { cible: "#compte", rond: true, titre: "Tes bananes", texte: () => `Tu en gagnes ${BANANES_EXO} par exercice quand tu valides ta séance, et ${BANANES_RECORD} de plus pour un record. Touche ici pour habiller les singes.` },
  { cible: "#onglets [data-v=stats]", titre: "Tes muscles", texte: "Ici, un gorille se colore selon les muscles que tu travailles le plus." },
];
let pasGuide = 0;
function guider() {
  if (feuilles.length) return;
  if (adresse()[0] !== "accueil") { aller("accueil"); return setTimeout(guider, 250); }
  pasGuide = 0; ACTIONS.chut(); scrollTo(0, 0);
  const f = ouvrirFeuille(() => {
    const { titre, texte } = GUIDE[pasGuide], fin = pasGuide === GUIDE.length - 1;
    return `<h2>${titre}</h2><p>${typeof texte === "function" ? texte() : texte}</p><div class="suite"><span class="points" role="img" aria-label="${pasGuide + 1} sur ${GUIDE.length}">${GUIDE.map((_, i) => `<i class="${i === pasGuide ? "ici" : ""}"></i>`).join("")}</span>${fin ? "" : `<button class="lien" data-a="fermerFeuille">Passer</button>`}<button class="grand" data-a="suiteGuide">${fin ? "C'est parti" : "Suivant"}</button></div>`;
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
  const { cible, rond } = GUIDE[pasGuide], r = $(cible).getBoundingClientRect(), m = 7, trou = $(".trou", g).style, b = $("section", g), enBas = r.top > innerHeight / 2;
  trou.left = r.left - m + "px"; trou.top = r.top - m + "px"; trou.width = r.width + 2 * m + "px"; trou.height = r.height + 2 * m + "px"; trou.borderRadius = rond ? "99px" : "20px";
  const large = b.offsetWidth, x = r.left + r.width / 2, gauche = Math.max(14, Math.min(innerWidth - large - 14, x - large / 2));
  b.style.left = gauche + "px"; b.style.top = enBas ? "auto" : r.bottom + 24 + "px"; b.style.bottom = enBas ? innerHeight - r.top + 24 + "px" : "auto";
  b.style.setProperty("--pointe", Math.max(26, Math.min(large - 26, x - gauche)) + "px");
  b.classList.toggle("dessus", enBas);
}
addEventListener("resize", () => poserGuide());
ACTIONS.suiteGuide = () => {
  if (++pasGuide >= GUIDE.length) { pasGuide = GUIDE.length - 1; return fermerFeuille(); }
  feuilles.at(-1).dessiner(); poserGuide();
};
