/* Le démarrage, et l'écoute des gestes. */
const ONGLETS = [
  { id: "accueil", nom: "Accueil", icone: "accueil" },
  { id: "calendrier", nom: "Calendrier", icone: "calendrier" },
  { id: "exercices", nom: "Exercices", icone: "exercices" },
  { id: "stats", nom: "Stats", icone: "stats" },
];
let MANIFESTE = { short_name: "BonoBro", name: "BonoBro" };

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  // Tout autre geste referme le message : annuler plus tard écraserait ce qui a été fait entre-temps
  if (b?.dataset.a !== "annuler" && (b || e.target.closest("[data-pas], #message"))) taire();
  if (b && ACTIONS[b.dataset.a]) ACTIONS[b.dataset.a](b);
});
document.addEventListener("input", (e) => {
  const i = e.target;
  taire();
  if (i.dataset.s && i.type !== "date" && i.type !== "checkbox") SAISIES[i.dataset.s]?.(i);
  else if (i.dataset.champ) regler(i.dataset.cible, i.dataset.champ, lireNombre(i.dataset.champ, i.value), true);
});
document.addEventListener("change", (e) => { const i = e.target; if (i.dataset.s && (i.type === "date" || i.type === "checkbox")) SAISIES[i.dataset.s]?.(i); });
document.addEventListener("focusin", (e) => { if (e.target.dataset?.champ && e.target.tagName === "INPUT") e.target.select(); });
document.addEventListener("focusout", (e) => { const i = e.target; if (i.dataset?.champ && i.tagName === "INPUT") { const v = lire(i.dataset.cible, i.dataset.champ); i.value = v != null ? nombre(v) : ""; } });
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.dataset?.champ) e.target.blur();
  if (e.key === "Escape" && feuilles.length) fermerFeuille();
});

/* Une valeur réglable appartient à une ligne de séance, ou au record d'un exercice */
const regler = (cible, champ, v, clavier) => (REGLABLES[cible]?.ecrire || ((x) => reglerLigne(cible, champ, x, clavier)))(v, clavier, champ);
const lire = (cible, champ) => REGLABLES[cible] ? REGLABLES[cible].lire(champ) : lireLigne(cible, champ);

let repete;
/* En restant appuyé, on avance d'abord d'un pas, puis de cinq en cinq pour les grosses charges */
function unPas(b, long = 0) {
  const { cible, champ, pas: sens } = b.dataset, v = lire(cible, champ), [, l] = ligneDe(cible);
  const kilos = champ === "charge" || champ === "lest", p = kilos && l ? exo(l.exo).pas : 0;
  if (kilos && long > 8 && v != null) return regler(cible, champ, +sens > 0 ? Math.min(999, Math.floor(v / 5) * 5 + 5) : Math.ceil(v / 5) * 5 - 5 || null);
  regler(cible, champ, pasAPas(champ, v, +sens, p));
}
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest("[data-pas]");
  if (!b || e.button) return;
  clearTimeout(repete);
  b.dataset.long = "";
  let n = 0;
  const suite = () => { b.dataset.long = "1"; unPas(b, n++); repete = setTimeout(suite, n > 8 ? 170 : 110); };
  repete = setTimeout(suite, 450);
});
for (const t of ["pointerup", "pointercancel", "blur", "scroll"]) addEventListener(t, () => clearTimeout(repete), true);
document.addEventListener("click", (e) => { const b = e.target.closest("[data-pas]"); if (b && !b.dataset.long) unPas(b); });

/* Une séance restée vide ne sert à rien : elle disparaît quand on la quitte */
function menage() {
  const [ecran, ici] = adresse(), parti = ecran === "creer" || ONGLETS.some((o) => o.id === ecran);
  for (const s of [...D.seances.values()]) if (s.id !== ici) { if (!s.exos.length) effacer("seances", s.id); else if (s.brouillon && parti) laisserBrouillon(s); }
}

let jourAffiche = aujourdhui();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && jourAffiche !== aujourdhui() && !feuilles.length) { jourAffiche = aujourdhui(); semaineVue = jourVu = jourChoisi = moisVu = lundiVu = null; dessiner(); }
});
if (canal) canal.onmessage = async () => { await charger(); colorer(); if (!feuilles.length && document.activeElement?.tagName !== "INPUT") dessiner(); };
addEventListener("ecriture-ratee", () => dire("Attention, ça s'est pas enregistré. Regarde s'il te reste de la place sur ton téléphone."));

(async () => {
  history.replaceState({}, "");
  try { MANIFESTE = await (await fetch("manifest.webmanifest")).json(); } catch { /* le nom manquera, rien d'autre */ }
  document.title = MANIFESTE.name || document.title;
  await charger();
  colorer();
  if (window.APERCU && !D.seances.size && !reglage("essai", false)) { await regler1("essai", true); await remplirExemple(); }
  menage();
  if (reglage("brouillon", null)) effacer("reglages", "brouillon"); // reste d'une ancienne version
  dessiner();
  if (!reglage("intro", false)) introduction(); else if (!reglage("guide", false)) setTimeout(guider, 700); else setTimeout(saluer, 900);
  navigator.storage?.persist?.()?.catch?.(() => {});
  if ("serviceWorker" in navigator && !window.APERCU) {
    try {
      /* Au tout premier lancement, le film du cadeau se charge d'abord, et le reste de l'appli après */
      for (let i = 0; i < 40 && etape === "paquet" && !$(".petits .vu"); i++) await new Promise((ok) => setTimeout(ok, 250));
      const deja = !!navigator.serviceWorker.controller;
      const r = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
      const rafraichir = () => r.active?.postMessage("rafraichir");
      if (deja) rafraichir();
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") rafraichir(); });
    } catch (e) { console.error(e); }
  }
})();
