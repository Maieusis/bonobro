/* Le calendrier : banane mûre pour ce qui est fait, verte pour ce qui est prévu. */
let jourChoisi = null, moisVu = null;

ECRANS.calendrier = () => {
  const j = aujourdhui();
  jourChoisi ??= j;
  moisVu ??= jourChoisi.slice(0, 7);
  const [a, m] = moisVu.split("-").map(Number), premier = `${moisVu}-01`;
  const parJour = {};
  for (const s of toutesSeances()) if (s.exos.length) (parJour[s.date] ??= []).push(s);
  const debut = lundiDe(premier), dernier = cleDate(new Date(a, m, 0));
  let cases = "";
  for (let d = debut; d <= dernier || lireDate(d).getDay() !== 1; d = plusJours(d, 1)) {
    if (d.slice(0, 7) !== moisVu) { cases += "<span></span>"; continue; }
    const l = parJour[d] || [], faite = l.some(estFaite), prevue = l.length && !faite;
    const etat = faite ? "mure" : prevue ? (d < j ? "vide" : "verte") : "";
    const dit = faite ? "séance faite" : prevue ? (d < j ? "séance non faite" : "séance prévue") : "rien";
    cases += `<button data-a="jour" data-v="${d}" class="${d === j ? "auj" : ""} ${etat}" aria-pressed="${d === jourChoisi}" aria-label="${dateLongue(d)}, ${dit}"><b>${+d.slice(8)}</b>${etat ? banane(etat) : ""}</button>`;
  }
  const duJour = (parJour[jourChoisi] || []).sort(parOrdre), lundi = lundiDe(jourChoisi);
  const semaine = toutesSeances().some((s) => s.exos.length && lundiDe(s.date) === lundi);
  return `<header class="mois"><button class="rond" data-a="mois" data-v="-1" aria-label="Mois précédent">${icone("retour")}</button>
      <h1>${majuscule(lireDate(premier).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }))}</h1>
      <button class="rond" data-a="mois" data-v="1" aria-label="Mois suivant">${icone("suivant")}</button></header>
    <section class="carte grille"><div class="jours" aria-hidden="true">${["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((x) => `<span>${x}</span>`).join("")}</div><div class="cases">${cases}</div></section>
    <section class="du-jour"><h2>${quand(jourChoisi)}</h2>
      ${duJour.map(carteSeance).join("")}
      <button class="ajouter" data-a="preparerJour">${icone("plus")} ${jourChoisi > j ? "Prévoir une séance" : duJour.length ? "Ajouter une autre séance" : "Ajouter une séance"}</button>
      ${semaine ? `<button class="lien sombre" data-a="recopier">Recopier cette semaine sur les suivantes</button>` : ""}</section>`;
};
function carteSeance(s) {
  const j = aujourdhui(), faite = estFaite(s), passee = !faite && s.date < j;
  const n = faite ? lignesFaites(s).length : s.exos.length;
  const etat = faite ? (s.validee ? "" : ", à valider") : s.date >= j ? ", prévue" : ", non faite";
  return `<article class="carte seance"><button data-a="aller" data-v="seance-${s.id}">${banane(faite ? "mure" : passee ? "vide" : "verte")}<span><b>${net(nomSeance(s, D.exos))}</b><small>${pluriel(n, "exercice")}${etat}</small></span>${icone("suivant")}</button>
    ${passee ? `<div class="deux"><button class="lien" data-a="ramener" data-v="${s.id}">La mettre aujourd'hui</button><button class="lien danger" data-a="oterSeance" data-v="${s.id}">Supprimer</button></div>` : ""}</article>`;
}
ACTIONS.jour = (b) => { jourChoisi = b.dataset.v; dessiner(); $(`[data-a=jour][data-v="${jourChoisi}"]`)?.focus({ preventScroll: true }); };
ACTIONS.mois = (b) => {
  const [a, m] = moisVu.split("-").map(Number);
  moisVu = cleDate(new Date(a, m - 1 + +b.dataset.v, 1)).slice(0, 7);
  jourChoisi = moisVu === aujourdhui().slice(0, 7) ? aujourdhui() : moisVu + "-01";
  dessiner();
};
ACTIONS.preparerJour = () => preparer(jourChoisi);
ACTIONS.ramener = (b) => {
  const s = D.seances.get(b.dataset.v), avant = copie(s);
  garder("seances", { ...s, date: aujourdhui() });
  jourChoisi = aujourdhui(); moisVu = jourChoisi.slice(0, 7);
  dessiner();
  dire("Séance mise à aujourd'hui.", () => garder("seances", avant));
};
ACTIONS.oterSeance = (b) => { const s = D.seances.get(b.dataset.v); effacer("seances", s.id); dessiner(); dire("Séance supprimée.", () => garder("seances", s)); };

/* Recopier une semaine : seulement sur des jours à venir et encore libres */
function copiesDeSemaine(lundi, combien) {
  const semaine = toutesSeances().filter((s) => s.exos.length && lundiDe(s.date) === lundi).sort(parOrdre);
  const pris = new Set(toutesSeances().filter((s) => s.exos.length).map((s) => s.date)), r = [];
  for (let n = 1; n <= combien; n++) for (const s of semaine) {
    const date = plusJours(s.date, 7 * n);
    if (date <= aujourdhui() || pris.has(date)) continue;
    r.push(nouvelleSeance(date, s.exos.map((l) => { const { k, fait, ...prevu } = l; return nouvelleLigne(l.exo, fait ? {} : prevu); }), { nom: s.nom, type: s.type }));
  }
  return r;
}
ACTIONS.recopier = async () => {
  const lundi = lundiDe(jourChoisi);
  let n = 4, oui = false;
  REGLABLES.recopie = { lire: () => n, ecrire: (v, clavier) => { n = v ?? 1; if (!clavier) $("#i-recopie-semaines").value = n; } };
  const f = ouvrirFeuille(() => `${enteteFeuille("Recopier la semaine")}<p>Les séances de la semaine du ${dateCourte(lundi)} seront prévues les mêmes jours, sur les semaines suivantes. Les jours qui ont déjà une séance ne changent pas.</p>
    <div class="espace">${compteur("semaines", n, null, "recopie")}</div><button class="grand" data-a="finRecopie">Recopier</button>`, { titre: "Recopier la semaine" });
  ACTIONS.finRecopie = () => { oui = true; fermerFeuille(); };
  await new Promise((ok) => f.apres.push(ok));
  if (!oui) return;
  const nouvelles = copiesDeSemaine(lundi, n);
  if (!nouvelles.length) return dire("Tous ces jours sont déjà pris ou déjà passés.");
  await ecrire(nouvelles.map((s) => ["seances", "put", s]));
  dessiner();
  dire(nouvelles.length > 1 ? `${nouvelles.length} séances ajoutées au calendrier.` : "Une séance ajoutée au calendrier.", () => ecrire(nouvelles.map((s) => ["seances", "delete", s.id])));
};
