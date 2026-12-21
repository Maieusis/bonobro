/* L'écran d'une séance : en cours, passée ou prévue, c'est toujours le même. */
let ligneOuverte = null, vientDeCocher = null;

const seanceCourante = () => D.seances.get(adresse()[1]);
const ligneDe = (k) => { for (const s of D.seances.values()) { const l = s.exos.find((x) => x.k === k); if (l) return [s, l]; } return []; };
const nouvelleLigne = (exoId, valeursPrevues) => ({ k: nouvelId(), exo: exoId, fait: false, ...valeursPrevues });
const nouvelleSeance = (date, exos = [], plus = {}) => ({ id: nouvelId(), date, cree: Date.now(), nom: "", type: null, validee: false, exos, ...plus });
const estPrevue = (s) => s.date > aujourdhui();

ECRANS.seance = (id) => {
  const s = D.seances.get(id);
  if (!s) return null;
  const futur = estPrevue(s), faites = lignesFaites(s).length;
  const bas = !s.exos.length ? ""
    : futur ? `<button class="grand" data-a="retour">C'est prévu</button>`
    : s.validee ? `<p class="valide">${etiquette()}<span><b>Séance validée</b>Tu peux encore la corriger ici.</span></p>`
    : `<button class="grand" data-a="valider">${faites ? "Valider ma séance" : "Tout cocher et valider"}</button>`;
  return `<header class="tete"><button class="rond" data-a="retour" aria-label="Retour">${icone("retour")}</button>
      <div><h1>${net(nomSeance(s, D.exos))}</h1><p>${quand(s.date)}</p></div></header>
    ${futur && s.exos.length ? `<p class="note">${banane("verte")} Tu peux préparer tes charges ici. Tu cocheras le jour venu.</p>` : ""}
    <ul class="lignes">${s.exos.map((l) => ligneHtml(l, s)).join("")}</ul>
    <button class="ajouter" data-a="ajouterExos">${icone("plus")} Ajouter ${s.exos.length ? "un exercice" : "des exercices"}</button>
    <section class="reste">${actionsSeance(s)}</section>
    ${bas ? `<div class="pied">${bas}</div>` : ""}`;
};

const actionsSeance = (s) => `
    <label class="lien">Changer la date<input type="date" data-s="dateSeance" value="${s.date}" ${estFaite(s) ? `max="${aujourdhui()}"` : ""}></label>
    ${lienType(s)}
    <button class="lien" data-a="renommer">Donner un nom à cette séance</button>
    <button class="lien danger" data-a="supprimerSeance">Supprimer cette séance</button>`;

function ligneHtml(l, s) {
  const e = exo(l.exo), v = valeurs(l, toutesSeances()), txt = resume(v, e.mesure), ouverte = ligneOuverte === l.k;
  const futur = estPrevue(s);
  return `<li class="ligne ${l.fait ? "faite" : ""} ${ouverte ? "ouverte" : ""} ${vientDeCocher === l.k ? "colle" : ""}" data-k="${l.k}">
    <div class="rang">
      ${futur ? `<span class="case">${banane("verte")}</span>` : `<button class="case" data-a="cocher" role="checkbox" aria-checked="${l.fait}" aria-label="${net(e.nom)} : fait">${l.fait ? etiquette() : "<i></i>"}</button>`}
      <button class="corps" data-a="deplier" aria-expanded="${ouverte}"><b>${net(e.nom)}</b><span class="perf ${txt ? "" : "vide"}">${txt || `Noter ${e.mesure === "cardio" ? "la durée" : "les séries"}, si tu veux`}</span></button>
      <span class="fleche">${icone("bas")}</span>
    </div>${ouverte ? `<div class="detail">${MESURES[e.mesure].champs.map((c) => compteur(c, v[c], CHAMPS[c].defaut, l.k)).join("")}
      <button class="lien danger" data-a="retirer">Retirer cet exercice</button></div>` : ""}</li>`;
}

/* Fige sur la ligne ce qui est affiché, pour que l'historique ne bouge plus ensuite */
function figer(l, completer) {
  const champs = MESURES[exo(l.exo).mesure].champs, v = valeurs(l, toutesSeances());
  if (!aDesValeurs(v) && !completer) return;
  for (const c of champs) l[c] = v[c] ?? CHAMPS[c].defaut;
}

ACTIONS.cocher = (b) => {
  const [s, l] = ligneDe(b.closest("[data-k]").dataset.k);
  if (!l.fait) figer(l);
  l.fait = !l.fait;
  if (!estFaite(s)) s.validee = false;
  garder("seances", s);
  vientDeCocher = l.fait ? l.k : null;
  if (l.fait) navigator.vibrate?.(15);
  dessiner();
  vientDeCocher = null;
  $(`[data-k="${l.k}"] [data-a=cocher]`)?.focus({ preventScroll: true });
};
ACTIONS.deplier = (b) => {
  const k = b.closest("[data-k]").dataset.k;
  ligneOuverte = ligneOuverte === k ? null : k;
  dessiner();
  $(`[data-k="${k}"]`)?.scrollIntoView({ block: "nearest" });
};
ACTIONS.retirer = (b) => {
  const s = seanceCourante(), avant = copie(s), k = b.closest("[data-k]").dataset.k;
  s.exos = s.exos.filter((l) => l.k !== k);
  if (!estFaite(s)) s.validee = false;
  garder("seances", s);
  dessiner();
  dire("Exercice retiré.", () => garder("seances", avant));
};
ACTIONS.ajouterExos = async () => {
  const s = seanceCourante();
  const ids = await choisirExos({ deja: s.exos.map((l) => l.exo) });
  if (!ids) return;
  s.exos.push(...ids.map((id) => nouvelleLigne(id)));
  await garder("seances", s);
  dessiner();
};
ACTIONS.supprimerSeance = () => {
  const s = seanceCourante();
  effacer("seances", s.id);
  retour();
  dire("Séance supprimée.", () => garder("seances", s));
};
SAISIES.dateSeance = (i) => {
  const s = seanceCourante();
  if (!i.value || (estFaite(s) && i.value > aujourdhui())) { dessiner(); return dire("Une séance déjà faite ne peut pas passer dans le futur."); }
  s.date = i.value;
  garder("seances", s);
  dessiner();
  dire(`Séance mise à cette date : ${quand(s.date).toLowerCase()}.`);
};
ACTIONS.renommer = async () => {
  const s = seanceCourante();
  const nom = await demanderNom("Nom de la séance", s.nom);
  if (nom == null) return;
  s.nom = nom;
  garder("seances", s);
  dessiner();
};

/* Petite feuille avec un seul champ texte */
function demanderNom(titre, valeur = "") {
  return new Promise((ok) => {
    let rendu = null;
    const f = ouvrirFeuille(() => `${enteteFeuille(titre)}<form data-f="nom"><input id="champ-nom" class="texte" maxlength="60" autocomplete="off" value="${net(valeur)}" aria-label="${net(titre)}"><button class="grand">Enregistrer</button></form>`, { titre });
    $("input", f.el).focus();
    $("form", f.el).onsubmit = (e) => { e.preventDefault(); rendu = $("input", f.el).value.trim(); fermerFeuille(); };
    f.apres.push(() => ok(rendu));
  });
}

/* Les boutons + et − et le clavier, pour toutes les lignes d'une séance */
function reglerLigne(k, champ, valeur, depuisClavier) {
  const [s, l] = ligneDe(k);
  if (!l) return;
  figer(l, true);
  l[champ] = valeur ?? CHAMPS[champ].defaut;
  garder("seances", s);
  const li = $(`[data-k="${k}"]`), e = exo(l.exo);
  for (const i of li.querySelectorAll("input[data-champ]")) if (!(depuisClavier && i.dataset.champ === champ)) i.value = l[i.dataset.champ] != null ? nombre(l[i.dataset.champ]) : "";
  const p = $(".perf", li);
  p.textContent = resume(l, e.mesure);
  p.classList.remove("vide");
}
const lireLigne = (k, champ) => { const [, l] = ligneDe(k); return l && valeurs(l, toutesSeances())[champ]; };

ACTIONS.valider = async () => {
  const s = seanceCourante();
  await validerSeance(s);
};
async function validerSeance(s) {
  const avant = bananes(toutesSeances(), D.exos);
  if (!estFaite(s)) for (const l of s.exos) { figer(l); l.fait = true; }
  s.validee = true;
  ligneOuverte = null;
  await garder("seances", s);
  dessiner();
  const { battus } = relireRecords(toutesSeances(), D.exos);
  feter(s, battus.filter((r) => r.seance === s.id), bananesDe(s, battus), avant);
}

function feter(s, records, gain, avant) {
  const total = bananes(toutesSeances(), D.exos), g = gradeDe(total), monte = g.rang > gradeDe(avant).rang;
  const pluie = Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;animation-delay:${(i * 0.13) % 1.1}s;--t:${(i * 83) % 360}deg">${banane()}</i>`).join("");
  ouvrirFeuille(() => `<div class="fete"><div class="pluie">${pluie}</div>
    <div class="portrait">${singe(g.rang, "ravi")}</div>
    <h2>${net(auHasard(TEXTES.finDeSeance))}</h2>
    <p class="gain">${banane()}<b>+${gain}</b> bananes</p>
    ${records.map((r) => `<p class="record"><b>Record sur ${net(exo(r.exo).nom)}</b>${nombre(r.charge)} kg, contre ${nombre(r.avant)} kg avant. ${net(auHasard(TEXTES.record))}</p>`).join("")}
    ${monte ? `<p class="record"><b>Tu montes en grade</b>Ton nouveau titre : ${net(g.nom)}.</p>` : ""}
    ${suggestionType(s)}
    <button class="grand" data-a="finFete">Terminer</button></div>`, { pleine: true, titre: "Séance validée" });
}
let lienType = () => "";
let suggestionType = () => "";
ACTIONS.finFete = async () => { await fermerFeuille(); retour(); };
