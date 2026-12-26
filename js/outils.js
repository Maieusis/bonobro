/* Petites briques communes : texte sûr, dates lisibles, feuilles, messages, navigation. */
const $ = (sel, dans = document) => dans.querySelector(sel);
const net = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const pluriel = (n, mot) => `${nombre(n)} ${mot}${n >= 2 ? "s" : ""}`;
const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)] || "";
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const minuscule = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const premier = (t) => t.replace(/(^|\s)1(?=\s)/, "$11er");
const dateLongue = (cle) => premier(majuscule(lireDate(cle).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })));
const dateCourte = (cle) => premier(lireDate(cle).toLocaleDateString("fr-FR", { day: "numeric", month: "short", ...(cle.slice(0, 4) !== aujourdhui().slice(0, 4) && { year: "numeric" }) }));
function quand(cle) {
  const j = aujourdhui();
  if (cle === j) return "Aujourd'hui";
  if (cle === plusJours(j, -1)) return "Hier";
  if (cle === plusJours(j, 1)) return "Demain";
  return dateLongue(cle);
}
const quandCourt = (cle) => { const j = aujourdhui(), n = joursEntre(cle, j); return n === 0 ? "aujourd'hui" : n === 1 ? "hier" : n === -1 ? "demain" : n > 1 && n < 7 ? lireDate(cle).toLocaleDateString("fr-FR", { weekday: "long" }) : `le ${dateCourte(cle)}`; };
const exo = (id) => D.exos.get(id) || { id, nom: "Exercice supprimé", mesure: "charge", principaux: [], secondaires: [] };
const nomsMuscles = (ids) => ids.map((m) => MUSCLES[m]?.nom).filter(Boolean).join(", ");

/* ACTIONS : chaque bouton porte data-a="nom", la fonction reçoit l'élément touché.
   REGLABLES : un chiffre à boutons + et − qui n'appartient pas à une ligne de séance.
   ECRANS : chaque écran est une fonction qui rend du HTML, appelée d'après l'adresse (#seance-xyz). */
const ACTIONS = {}, ECRANS = {}, SAISIES = {}, REGLABLES = {};
let ecranActuel = null, pas = 0;

const adresse = () => { const h = location.hash.slice(1) || "accueil"; const i = h.indexOf("-"); return i < 0 ? [h, null] : [h.slice(0, i), h.slice(i + 1)]; };
function aller(h, remplacer) {
  if (location.hash.slice(1) === h) return dessiner();
  if (remplacer) location.replace("#" + h); else { pas++; location.hash = h; }
}
function retour() { if (pas > 0) { pas--; history.back(); } else aller("accueil", true); }

const ongletsHtml = (nom) => ONGLETS.map((o, i) => `${i === 2 ? `<button id="creer" data-a="creerIci" aria-label="Créer une séance"><i>${icone("plus")}</i></button>` : ""}<button data-a="onglet" data-v="${o.id}" ${o.id === nom ? 'aria-current="page"' : ""}>${icone(o.icone)}<span>${o.nom}</span></button>`).join("");
function dessiner() {
  let [nom, id] = adresse();
  if (!ECRANS[nom]) { nom = "accueil"; id = null; }
  const change = ecranActuel !== nom + id;
  const html = ECRANS[nom](id);
  if (html == null) return aller("accueil", true);
  $("#ecran").innerHTML = html;
  $("#ecran").className = "ecran-" + nom;
  const onglet = ONGLETS.some((o) => o.id === nom);
  document.body.classList.toggle("avec-onglets", onglet);
  document.body.classList.toggle("avec-pied", !!$("#ecran .pied"));
  $("#onglets").innerHTML = onglet ? ongletsHtml(nom) : "";
  if (nom === "accueil") ajuster();
  chimp.installer();
  colorerBarre();
  if (change) { scrollTo(0, 0); ecranActuel = nom + id; }
}

/* Feuilles : panneaux posés par-dessus l'écran. Le bouton retour du téléphone les ferme. */
const feuilles = [];
function ouvrirFeuille(rendu, { pleine = false, titre = "" } = {}) {
  const el = document.createElement("div");
  el.className = "feuille" + (pleine ? " pleine" : "");
  el.innerHTML = `<div class="voile" data-a="fermerFeuille"></div><section role="dialog" aria-modal="true" aria-label="${net(titre)}" tabindex="-1"></section>`;
  const boite = $("section", el);
  const f = { el, dessiner: () => { boite.innerHTML = rendu(); }, avant: document.activeElement, apres: [] };
  f.dessiner();
  $("#feuilles").append(el);
  feuilles.push(f);
  document.body.classList.add("bloque");
  history.pushState({ feuille: feuilles.length }, "");
  boite.focus({ preventScroll: true });
  return f;
}
function fermerFeuille() {
  const f = feuilles.at(-1);
  if (!f) return Promise.resolve();
  return new Promise((ok) => { f.apres.push(ok); if (f.part) return; f.part = true; history.back(); });
}
addEventListener("popstate", (e) => {
  const reste = e.state?.feuille || 0;
  while (feuilles.length > reste) {
    const f = feuilles.pop();
    f.el.remove();
    for (const suite of f.apres) suite();
    if (f.avant?.isConnected) f.avant.focus({ preventScroll: true });
  }
  document.body.classList.toggle("bloque", feuilles.length > 0);
  chimp.installer();
});
addEventListener("hashchange", () => { if (!feuilles.length) { menage(); dessiner(); } });
ACTIONS.fermerFeuille = () => fermerFeuille();
ACTIONS.retour = () => retour();
ACTIONS.aller = (b) => aller(b.dataset.v);
ACTIONS.onglet = (b) => aller(b.dataset.v, adresse()[0] !== "accueil");

const enteteFeuille = (titre) => `<header class="tete-feuille"><h2>${net(titre)}</h2><button class="rond" data-a="fermerFeuille" aria-label="Fermer">${icone("fermer")}</button></header>`;

/* Message en bas d'écran, avec un bouton Annuler si on lui donne de quoi annuler */
let minuterie, annulation;
function dire(texte, annuler) {
  annulation = annuler;
  $("#message").innerHTML = `<p>${net(texte)}</p>${annuler ? '<button data-a="annuler">Annuler</button>' : ""}`;
  $("#message").classList.add("vu");
  clearTimeout(minuterie);
  minuterie = setTimeout(() => $("#message").classList.remove("vu"), annuler ? 7000 : 3500);
}
const taire = () => { $("#message").classList.remove("vu"); annulation = null; };
ACTIONS.annuler = async () => { $("#message").classList.remove("vu"); const f = annulation; annulation = null; await f?.(); dessiner(); };
const copie = (x) => JSON.parse(JSON.stringify(x));

/* Bouton + ou − : un appui avance d'un pas, un appui long défile */
function pasAPas(nomChamp, valeur, sens, pas) {
  const c = { ...CHAMPS[nomChamp], ...(pas && { pas }) };
  if (valeur == null) return sens > 0 ? (c.defaut == null ? c.depart : c.defaut) : c.defaut;
  const v = Math.round((valeur + sens * c.pas) * 100) / 100;
  if (v <= 0 && c.defaut == null) return null;
  return Math.min(c.max, Math.max(c.min, v));
}
function lireNombre(nomChamp, texte) {
  const c = CHAMPS[nomChamp];
  const n = parseFloat(texte.replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return null;
  const v = c.decimal ? Math.round(n * 100) / 100 : Math.round(n);
  if (v === 0) return null;
  return Math.min(c.max, v);
}
const compteur = (nomChamp, valeur, estime, cible) => {
  const c = CHAMPS[nomChamp];
  return `<div class="compteur c-${nomChamp}"><span class="libelle" id="l-${cible}-${nomChamp}">${c.nom}${c.unite ? ` <small>(${c.unite})</small>` : ""}</span>
    <button data-pas="-1" data-champ="${nomChamp}" data-cible="${cible}" aria-label="Moins, ${c.nom}">${icone("moins")}</button>
    <input id="i-${cible}-${nomChamp}" data-champ="${nomChamp}" data-cible="${cible}" inputmode="${c.decimal ? "decimal" : "numeric"}" autocomplete="off" enterkeyhint="done" aria-labelledby="l-${cible}-${nomChamp}" value="${valeur != null ? nombre(valeur) : ""}" placeholder="${estime ?? "–"}">
    <button data-pas="1" data-champ="${nomChamp}" data-cible="${cible}" aria-label="Plus, ${c.nom}">${icone("plus")}</button></div>`;
};
