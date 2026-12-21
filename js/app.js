/* Le démarrage, et l'écoute des gestes. */
const ONGLETS = [
  { id: "accueil", nom: "Aujourd'hui", icone: "accueil" },
  { id: "calendrier", nom: "Calendrier", icone: "calendrier" },
  { id: "exercices", nom: "Exercices", icone: "exercices" },
  { id: "stats", nom: "Stats", icone: "stats" },
];
let MANIFESTE = window.MANIFESTE_INTEGRE || { short_name: "", name: "" };

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  // Tout autre geste referme le message : annuler plus tard écraserait ce qui a été fait entre-temps
  if (b?.dataset.a !== "annuler" && (b || e.target.closest("[data-pas], #message"))) taire();
  if (b && ACTIONS[b.dataset.a]) ACTIONS[b.dataset.a](b);
});
document.addEventListener("input", (e) => {
  const i = e.target;
  taire();
  if (i.dataset.s && i.type !== "date") SAISIES[i.dataset.s]?.(i);
  else if (i.dataset.champ) regler(i.dataset.cible, i.dataset.champ, lireNombre(i.dataset.champ, i.value), true);
});
document.addEventListener("change", (e) => { const i = e.target; if (i.dataset.s && (i.type === "date" || i.tagName === "SELECT")) SAISIES[i.dataset.s]?.(i); });
document.addEventListener("focusin", (e) => { if (e.target.dataset?.champ && e.target.tagName === "INPUT") e.target.select(); });
document.addEventListener("focusout", (e) => { const i = e.target; if (i.dataset?.champ && i.tagName === "INPUT") { const v = lire(i.dataset.cible, i.dataset.champ); i.value = v != null ? nombre(v) : ""; } });
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.dataset?.champ) e.target.blur();
  if (e.key === "Escape" && feuilles.length) fermerFeuille();
});

/* Une valeur réglable appartient à une ligne de séance, ou au record d'un exercice */
const REGLABLES = {};
const regler = (cible, champ, v, clavier) => (REGLABLES[cible]?.ecrire || ((x) => reglerLigne(cible, champ, x, clavier)))(v, clavier);
const lire = (cible, champ) => REGLABLES[cible] ? REGLABLES[cible].lire() : lireLigne(cible, champ);

let repete;
function unPas(b) { const { cible, champ, pas: sens } = b.dataset; regler(cible, champ, pasAPas(champ, lire(cible, champ), +sens)); }
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest("[data-pas]");
  if (!b || e.button) return;
  clearTimeout(repete);
  b.dataset.long = "";
  const suite = () => { b.dataset.long = "1"; unPas(b); repete = setTimeout(suite, 90); };
  repete = setTimeout(suite, 450);
});
for (const t of ["pointerup", "pointercancel", "blur", "scroll"]) addEventListener(t, () => clearTimeout(repete), true);
document.addEventListener("click", (e) => { const b = e.target.closest("[data-pas]"); if (b && !b.dataset.long) unPas(b); });
document.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-pas]")) e.preventDefault(); });

/* Une séance restée vide ne sert à rien : elle disparaît quand on la quitte */
function menage() {
  const ici = adresse()[1];
  for (const s of toutesSeances()) if (!s.exos.length && s.id !== ici) effacer("seances", s.id);
}

let jourAffiche = aujourdhui();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && jourAffiche !== aujourdhui() && !feuilles.length) { jourAffiche = aujourdhui(); dessiner(); }
});
if (canal) canal.onmessage = async () => { await charger(); if (!feuilles.length && document.activeElement?.tagName !== "INPUT") dessiner(); };
addEventListener("ecriture-ratee", () => dire("Attention, le téléphone n'a pas pu enregistrer. Vérifie qu'il reste de la place."));

(async () => {
  history.replaceState({}, "");
  if (!window.MANIFESTE_INTEGRE) try { MANIFESTE = await (await fetch("manifest.webmanifest")).json(); } catch { /* le nom manquera, rien d'autre */ }
  document.title = MANIFESTE.name || document.title;
  await charger();
  menage();
  dessiner();
  navigator.storage?.persist?.()?.catch?.(() => {});
  if ("serviceWorker" in navigator && !window.MANIFESTE_INTEGRE) {
    try {
      const deja = !!navigator.serviceWorker.controller;
      const r = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
      const rafraichir = () => r.active?.postMessage("rafraichir");
      if (deja) rafraichir();
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") rafraichir(); });
    } catch (e) { console.error(e); }
  }
})();
