/* Le tout premier lancement : le cadeau des petits gorilles, puis la vanne de l'orang-outan, puis à quoi sert l'appli. Le guide prend la suite.
   On peut la revoir depuis les paramètres. */
let etape = "";
const petitsNoel = `<span class="petits filme" data-film="bebes-noel"><img src="images/bebes-noel.webp" alt=""></span>`;
const passer = `<button class="lien passer" data-a="etape" data-v="pitch">Passer</button>`;
const ETAPES = {
  paquet: () => `<div class="scene-cadeau"><button data-a="ouvrirCadeau" aria-label="Ouvrir le cadeau">${petitsNoel}<img class="boite" src="images/cadeau-boite.webp" alt=""><img class="couvercle" src="images/cadeau-couvercle.webp" alt=""></button></div>
    <h2>Les petits ont un truc pour toi</h2><p>Touche le paquet.</p>`,
  noel: () => `<div class="pluie" aria-hidden="true">${calme.matches ? "" : Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;animation-delay:${(i * .13) % 1.4}s;--t:${(i * 83) % 360}deg">${banane()}</i>`).join("")}</div>
    <div class="scene-cadeau ouvert"><div>${petitsNoel}<img class="boite" src="images/cadeau-boite.webp" alt=""><img class="couvercle" src="images/cadeau-couvercle.webp" alt=""></div></div>
    <h2 class="noel">${net(TEXTES.cadeau.titre)}</h2><p>${net(TEXTES.cadeau.mot)}</p><div class="espace"></div><button class="grand" data-a="etape" data-v="micro">Voir ce que c'est</button>`,
  micro: () => `${passer}<div class="loge">${vivant("orang")}</div><h2>Salut, moi je suis là pour te guider</h2><p>Pour commencer, dis à voix haute :</p><p class="a-dire">« Démarrer la séance »</p>
    <div class="ecoute"><span class="ondes" aria-hidden="true">${"<i></i>".repeat(9)}</span><span>J'écoute…</span></div><div class="espace"></div><div class="tard"><p>Un problème ?</p><button class="grand" data-a="etape" data-v="vanne">Activer le micro</button></div>`,
  vanne: () => `${passer}<div class="loge">${vivant("orang")}</div><div class="espace"></div><h2 class="grosse">C'est une vanne, faut pas abuser, y a pas de micro</h2><p>J'espère que personne t'a vu parler à un singe.</p><div class="espace"></div><button class="grand" data-a="etape" data-v="pitch">Bon, c'est quoi cette appli ?</button>`,
  /* La seule page qui dit à quoi sert l'appli : ceux qui la reçoivent n'en savent rien. « Passer » mène donc ici. */
  pitch: () => `<div class="loge">${vivant("orang")}</div><h2>BonoBro, c'est l'appli pour suivre ta muscu</h2><ul class="promesses">
      <li><span class="mini-semaine" aria-hidden="true">${["lun", "mar", "mer"].map((j, i) => `<i class="${["fait", "", "prevu"][i]}">${["" + banane(), "", icone("horloge")][i]}<small>${j}</small></i>`).join("")}</span><div><b>Tu notes tes séances</b><p>Avant, pendant ou après la salle. Tu peux aussi les prévoir.</p></div></li>
      <li><svg class="mini-courbe" viewBox="0 0 92 64" aria-hidden="true"><path class="sous" d="M4 54 24 47 44 39 64 25 86 10V64H4z"/><path class="trait" pathLength="1" d="M4 54 24 47 44 39 64 25 86 10"/><circle cx="86" cy="10" r="4.5"/></svg><div><b>Tu vois si tu progresses</b><p>Tes charges, tes records et tes stats, séance après séance.</p></div></li>
      <li><span class="mini-gorille" aria-hidden="true">${corpsHtml({ "pecs-bas": 3, "pecs-haut": 2.4, quadriceps: 1.8, "epaules-avant": 1.6 }, { vues: ["face"] })}</span><div><b>Tu sais quoi travailler</b><p>Le gorille montre les muscles que t'as fait bosser, et ceux que t'oublies.</p></div></li>
    </ul><p class="paye">Et chaque séance rapporte des bananes ${banane()}</p><div class="espace"></div><button class="grand" data-a="finIntro">Allez, montre-moi</button>`,
};
function montrerEtape(nom) {
  etape = nom;
  const f = feuilles.at(-1);
  f.dessiner();
  $("section", f.el).focus({ preventScroll: true });
}
function introduction() {
  etape = "paquet";
  const f = ouvrirFeuille(() => `<div class="intro ${etape}">${ETAPES[etape]()}</div>`, { pleine: true, titre: "Bienvenue" });
  f.apres.push(() => { regler1("intro", true); setTimeout(guider, 350); });
}
ACTIONS.etape = (b) => montrerEtape(b.dataset.v);
ACTIONS.ouvrirCadeau = () => {
  if (etape !== "paquet") return;
  crier("chimpanze");
  montrerEtape("noel");
};
ACTIONS.finIntro = () => fermerFeuille();
ACTIONS.revoirIntro = () => introduction();

/* Le guide : l'orang-outan montre lui-même les vrais boutons de l'accueil, en quatre bulles. On peut passer à tout moment. */
const GUIDE = [
  { cible: "#creer i", rond: true, titre: "Ajoute ta séance ici", texte: "Touche les exercices que tu fais, ou écris-les tous d'un coup. Les poids c'est seulement si t'as envie." },
  { cible: "#semaine .sept", titre: "Là c'est ta semaine", texte: "Touche un jour pour revoir ta séance, ou pour en ajouter une si t'as oublié de la noter." },
  { cible: "#compte", rond: true, titre: "Tes bananes", texte: () => `T'en gagnes ${BANANES_EXO} par exercice quand tu valides ta séance, et ${BANANES_RECORD} de plus si tu bats un record. Touche ici pour nous habiller, moi et l'autre.` },
  { cible: "#onglets [data-v=stats]", titre: "Tes muscles", texte: "Le gorille se colore selon ce que tu travailles le plus. Moi je reste sur l'accueil, avec des questions qui font réfléchir." },
];
let pasGuide = 0;
function guider() {
  if (feuilles.length) return;
  if (adresse()[0] !== "accueil") { aller("accueil"); return setTimeout(guider, 250); }
  pasGuide = 0; ACTIONS.chut(); scrollTo(0, 0);
  const f = ouvrirFeuille(() => {
    const { titre, texte } = GUIDE[pasGuide], fin = pasGuide === GUIDE.length - 1;
    return `<div class="loge">${vivant("orang")}<h2>${titre}</h2></div><p>${typeof texte === "function" ? texte() : texte}</p><div class="suite"><span class="points" role="img" aria-label="${pasGuide + 1} sur ${GUIDE.length}">${GUIDE.map((_, i) => `<i class="${i === pasGuide ? "ici" : ""}"></i>`).join("")}</span>${fin ? "" : `<button class="lien" data-a="fermerFeuille">Passer</button>`}<button class="grand" data-a="suiteGuide">${fin ? "C'est parti" : "Suivant"}</button></div>`;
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
