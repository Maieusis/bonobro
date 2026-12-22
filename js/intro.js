/* Le tout premier lancement : le cadeau des petits gorilles, puis l'orang-outan qui explique, en trois écrans.
   On peut passer à tout moment, et la revoir depuis les paramètres. */
let etape = "", minuteries = [];
const plusTard = (f, ms) => minuteries.push(setTimeout(f, calme.matches ? ms / 3 : ms));
const petitNoel = (c) => `<i class="petit ${c}" aria-hidden="true"></i>`;
const passer = `<button class="lien passer" data-a="finIntro">Passer</button>`;
const ETAPES = {
  paquet: () => `<div class="scene-cadeau"><button data-a="ouvrirCadeau" aria-label="Ouvrir le cadeau">${petitNoel("un")}${petitNoel("deux")}<img class="boite" src="images/cadeau-boite.webp" alt=""><img class="couvercle" src="images/cadeau-couvercle.webp" alt=""></button></div>
    <h2>Les petits ont un truc pour toi</h2><p>Touche le paquet.</p>`,
  noel: () => `<div class="pluie" aria-hidden="true">${calme.matches ? "" : Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;animation-delay:${(i * .13) % 1.4}s;--t:${(i * 83) % 360}deg">${banane()}</i>`).join("")}</div>
    <div class="scene-cadeau ouvert"><div>${petitNoel("un")}${petitNoel("deux")}<img class="boite" src="images/cadeau-boite.webp" alt=""><img class="couvercle" src="images/cadeau-couvercle.webp" alt=""></div></div>
    <h2 class="noel">${net(TEXTES.cadeau.titre)}</h2><p>${net(TEXTES.cadeau.mot)}</p><div class="espace"></div><button class="grand" data-a="etape" data-v="micro">Voir ce que c'est</button>`,
  micro: () => `${passer}${vivant("orang")}<h2>Moi, je lis tes données. Lui, il mange des bananes.</h2><p>Pour commencer, dis à voix haute :</p><p class="a-dire">« Démarrer séance »</p>
    <div class="ecoute" role="status"><span class="ondes" aria-hidden="true">${"<i></i>".repeat(9)}</span><span id="ecoute">J'écoute…</span></div><div class="espace"></div><button class="grand doux tard" data-a="etape" data-v="vanne">Problème ?</button>`,
  vanne: () => `${passer}${vivant("orang")}<h2 class="grosse">C'est une vanne mec, il y a pas de micro</h2><div class="espace"></div><button class="grand" data-a="etape" data-v="regles">OK, bien joué</button>`,
  regles: () => `${vivant("orang")}<h2>Pour de vrai, c'est simple</h2><ol>
    <li>${icone("plus")}<span><b>Crée ta séance</b>Touche tes exercices, ou une séance que tu as enregistrée. Les kilos, c'est si tu veux.</span></li>
    <li>${icone("coche")}<span><b>Valide-la</b>${BANANES_EXO} bananes par exercice, ${BANANES_RECORD} de plus pour un record.</span></li>
    <li>${banane()}<span><b>Dépense tes bananes</b>Touche ton total en haut de l'accueil pour habiller le chimpanzé.</span></li></ol><div class="espace"></div><button class="grand" data-a="finIntro">C'est parti</button>`,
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
  f.apres.push(() => { minuteries.forEach(clearTimeout); regler1("intro", true); setTimeout(saluer, 900); });
}
ACTIONS.etape = (b) => montrerEtape(b.dataset.v);
ACTIONS.ouvrirCadeau = () => {
  if (etape !== "paquet") return;
  crier("chimpanze");
  montrerEtape("noel");
};
ACTIONS.finIntro = () => fermerFeuille();
ACTIONS.revoirIntro = () => introduction();
