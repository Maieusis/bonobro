/* Glisser : on reste appuyé, l'élément se décolle, on le pose ailleurs.
   data-tri="nom" sur une liste : on change l'ordre de ses éléments (data-k), puis TRIS[nom](ordre).
   data-porte="id" sur un élément et data-depot="valeur" sur les zones : on le pose dans une zone, puis DEPOTS.poser(id, valeur).
   La poignée .poignee fait partir le geste tout de suite, sans attendre. */
const TRIS = {}, DEPOTS = {};
let G = null, attente = null, clicMort = 0;

document.addEventListener("pointerdown", (e) => {
  if (G || attente || e.button || e.target.closest("input, select, [data-pas]")) return;
  const tri = e.target.closest("[data-tri] > [data-k]"), porte = e.target.closest("[data-porte]"), el = tri || porte;
  if (!el || (tri && tri.parentNode.children.length < 2)) return;
  const depart = { x: e.clientX, y: e.clientY, el, tri: !!tri, id: e.pointerId };
  if (e.target.closest(".poignee")) return decoller(depart);
  attente = { ...depart, t: setTimeout(() => { attente = null; decoller(depart); }, 380) };
});
document.addEventListener("pointermove", (e) => {
  if (attente && Math.hypot(e.clientX - attente.x, e.clientY - attente.y) > 9) annulerAttente();
  if (G && e.pointerId === G.id) { G.cx = e.clientX; G.cy = e.clientY; }
});
const annulerAttente = () => { clearTimeout(attente?.t); attente = null; };
for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, (e) => { annulerAttente(); if (G && e.pointerId === G.id) lacher(t === "pointerup"); });
document.addEventListener("touchmove", (e) => { if (G) e.preventDefault(); }, { passive: false });
document.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-tri], [data-porte], [data-pas]")) e.preventDefault(); });
/* Le clic qui suit un glisser ne doit rien ouvrir */
document.addEventListener("click", (e) => { if (Date.now() - clicMort < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

function decoller({ x, y, el, tri, id }) {
  if (!el.isConnected) return;
  navigator.vibrate?.(18);
  const place = (n) => { const r = n.getBoundingClientRect(); return { n, haut: r.top + scrollY, bas: r.bottom + scrollY, milieu: (r.top + r.bottom) / 2 + scrollY }; };
  G = { el, tri, id, cx: x, cy: y, x0: x, y0: y + scrollY };
  if (tri) {
    G.liste = [...el.parentNode.children].filter((n) => n.dataset.k).map(place);
    G.i = G.cible = G.liste.findIndex((p) => p.n === el);
    G.pas = G.i + 1 < G.liste.length ? G.liste[G.i + 1].haut - G.liste[G.i].haut : G.liste[G.i].bas - G.liste[G.i - 1].bas;
    el.parentNode.classList.add("en-tri");
  } else { G.zones = [...document.querySelectorAll("[data-depot]")].map(place); document.body.classList.add("en-depot"); }
  el.classList.add("en-main");
  suivre();
}
function suivre() {
  if (!G) return;
  const bord = 90, vite = G.cy < bord ? G.cy - bord : G.cy > innerHeight - bord ? G.cy - innerHeight + bord : 0;
  if (vite) scrollBy(0, vite / 7);
  const dy = G.cy + scrollY - G.y0;
  G.el.style.transform = `translate(${G.tri ? 0 : G.cx - G.x0}px,${dy}px) scale(1.02)`;
  if (G.tri) {
    const moi = G.liste[G.i], centre = moi.milieu + dy;
    let c = 0;
    G.liste.forEach((p, i) => {
      if (i === G.i) return;
      const passe = i > G.i ? centre > p.milieu - (moi.bas - moi.haut) / 4 : centre < p.milieu + (moi.bas - moi.haut) / 4;
      p.n.style.transform = passe ? `translateY(${i > G.i ? -G.pas : G.pas}px)` : "";
      if (i > G.i ? passe : !passe) c++;
    });
    if (c !== G.cible) { G.cible = c; navigator.vibrate?.(6); }
  } else {
    const py = G.cy + scrollY, z = G.zones.find((p) => py >= p.haut && py < p.bas);
    if (z !== G.zone) { G.zone?.n.classList.remove("survol"); z?.n.classList.add("survol"); G.zone = z; }
  }
  requestAnimationFrame(suivre);
}
function lacher(pose) {
  const g = G;
  G = null; clicMort = Date.now();
  g.el.classList.remove("en-main");
  document.body.classList.remove("en-depot");
  if (g.tri) {
    const ul = g.el.parentNode, ordre = g.liste.map((p) => p.n.dataset.k);
    ul.classList.remove("en-tri");
    for (const p of g.liste) p.n.style.transform = "";
    if (pose && g.cible !== g.i) { ordre.splice(g.cible, 0, ...ordre.splice(g.i, 1)); TRIS[ul.dataset.tri](ordre); }
  } else {
    g.zone?.n.classList.remove("survol");
    g.el.style.transform = "";
    if (pose && g.zone) DEPOTS.poser(g.el.dataset.porte, g.zone.n.dataset.depot);
  }
}
/* Au clavier : flèches haut et bas sur la poignée */
document.addEventListener("keydown", (e) => {
  const li = e.target.closest?.(".poignee")?.closest("[data-tri] > [data-k]"), sens = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (!li || !sens) return;
  e.preventDefault();
  const ul = li.parentNode, ordre = [...ul.children].map((n) => n.dataset.k), i = ordre.indexOf(li.dataset.k), nom = ul.dataset.tri;
  if (!ordre[i + sens]) return;
  ordre.splice(i + sens, 0, ...ordre.splice(i, 1));
  TRIS[nom](ordre);
  $(`[data-tri="${nom}"] > [data-k="${li.dataset.k}"] .poignee`)?.focus();
});
const ranger = (liste, ordre, cle = (x) => x.k) => ordre.map((k) => liste.find((x) => cle(x) === k)).filter(Boolean);
const poignee = (nom) => `<button class="poignee" aria-label="Déplacer ${net(nom)}, avec les flèches haut et bas">${icone("poignee")}</button>`;
