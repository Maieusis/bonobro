/* L'onglet Exercices : la bibliothèque, la fiche d'un exercice, les séances types. */
let vueExos = "exos", filtreEcran = { q: "", groupe: "" };

const bascule = () => `<div class="bascule" role="group" aria-label="Affichage"><button data-a="vueExos" data-v="exos" aria-pressed="${vueExos === "exos"}">Exercices</button><button data-a="vueExos" data-v="types" aria-pressed="${vueExos === "types"}">Séances types</button></div>`;

ECRANS.exercices = () => bascule() + (vueExos === "types" ? listeTypes() : `
  <div class="outils libre"><label class="recherche">${icone("chercher")}<input id="recherche-ecran" type="search" data-s="chercherEcran" placeholder="Chercher un exercice" autocomplete="off" aria-label="Chercher un exercice" value="${net(filtreEcran.q)}"></label>
  <div class="puces" role="group" aria-label="Muscles">${pucesGroupes(filtreEcran.groupe)}</div></div>
  <div id="liste-ecran">${listeEcran()}</div>`);

const listeEcran = () => `<button class="ajouter" data-a="creerExoEcran">${icone("plus")} Créer un exercice</button>`
  + (parGroupes(filtrerExos(filtreEcran.q, filtreEcran.groupe), (e) => `<li><button class="choix" data-a="aller" data-v="exo-${net(e.id)}"><span><b>${net(e.nom)}</b><small>${net(nomsMuscles(e.principaux))}</small></span>${icone("suivant")}</button></li>`)
    || `<p class="vide-texte">Aucun exercice ne porte ce nom.</p>`);
const majListeEcran = () => { $("#liste-ecran").innerHTML = listeEcran(); };
ACTIONS.vueExos = (b) => { vueExos = b.dataset.v; dessiner(); };
SAISIES.chercherEcran = (i) => { filtreEcran.q = i.value.trim(); majListeEcran(); };
filtrerEcran = (g) => { filtreEcran.groupe = g; majListeEcran(); };
ACTIONS.creerExoEcran = async () => {
  const e = await editerExo(exoVide(majuscule(filtreEcran.q)));
  if (e) { filtreEcran = { q: "", groupe: "" }; aller("exo-" + e.id); }
};

/* La fiche d'un exercice */
ECRANS.exo = (id) => {
  const e = D.exos.get(id);
  if (!e) return null;
  const toutes = toutesSeances(), m = memoire(id, toutes), faite = m && toutes.find((s) => s.exos.some((l) => l.k === m.k));
  const avecCharge = e.mesure === "charge" || e.mesure === "corps";
  REGLABLES.record = {
    lire: () => D.exos.get(id).recordManuel ?? null,
    ecrire: (v, clavier) => {
      const x = { ...D.exos.get(id), recordManuel: v };
      garder("exercices", x);
      if (!clavier) $("#i-record-charge").value = v != null ? nombre(v) : "";
      $("#record-actuel").innerHTML = texteRecord(id);
    },
  };
  return `<header class="tete"><button class="rond" data-a="retour" aria-label="Retour">${icone("retour")}</button><div><h1>${net(e.nom)}</h1></div></header>
    <section class="carte infos">
      <p><small>Muscle principal</small>${net(nomsMuscles(e.principaux))}</p>
      ${e.secondaires.length ? `<p><small>Muscles secondaires</small>${net(nomsMuscles(e.secondaires))}</p>` : ""}
      <p><small>La dernière fois</small>${m ? `${resume(m, e.mesure)}, ${quand(faite.date).toLowerCase()}` : "Pas encore de chiffres"}</p>
      ${avecCharge ? `<p><small>Ton record</small><span id="record-actuel">${texteRecord(id)}</span></p>` : ""}
    </section>
    ${avecCharge ? `<section class="carte"><p class="explique">Tu avais déjà un record avant l'appli ? Note-le ici.</p>${compteur("charge", e.recordManuel, null, "record")}</section>` : ""}
    <section class="reste">${m ? `<button class="lien" data-a="voirProgression" data-v="${net(id)}">Voir ma progression</button>` : ""}
      <button class="lien" data-a="modifierExo">Modifier cet exercice</button>
      <button class="lien danger" data-a="supprimerExo">Supprimer cet exercice</button></section>`;
};
function texteRecord(id) {
  const r = relireRecords(toutesSeances(), D.exos).meilleurs[id];
  return r ? `${nombre(r.charge)} kg${r.manuel ? ", avant l'appli" : `, le ${dateCourte(r.date)}`}` : "Il s'affichera dès ta première charge notée";
}
ACTIONS.modifierExo = async () => { if (await editerExo(D.exos.get(adresse()[1]))) dessiner(); };
ACTIONS.supprimerExo = () => {
  const e = D.exos.get(adresse()[1]);
  garder("exercices", { ...e, masque: true });
  retour();
  dire("Exercice retiré de la liste. Tes anciennes séances le gardent.", () => garder("exercices", { ...e, masque: false }));
};

/* Les séances types */
const listeTypes = () => {
  const types = [...D.types.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return `<button class="ajouter" data-a="creerType">${icone("plus")} Créer une séance type</button>
    ${types.length ? `<ul class="departs surJaune">${types.map((t) => `<li><button data-a="aller" data-v="type-${t.id}"><b>${net(t.nom)}</b><small>${net(t.exos.map((x) => exo(x).nom).join(", ") || "Aucun exercice pour l'instant")}</small></button></li>`).join("")}</ul>`
    : `<p class="vide-texte">Une séance type, c'est une liste d'exercices que tu retrouves en un geste, par exemple « Jambes ». Tu n'es pas obligé d'en avoir.</p>`}`;
};
ACTIONS.creerType = async () => {
  const exos = await choisirExos();
  if (!exos) return;
  const nom = await demanderNom("Nom de la séance type", nomSeance({ exos: exos.map((x) => ({ exo: x })) }, D.exos));
  if (!nom) return;
  const t = { id: nouvelId(), nom, exos };
  await garder("types", t);
  aller("type-" + t.id);
};
ECRANS.type = (id) => {
  const t = D.types.get(id);
  if (!t) return null;
  return `<header class="tete"><button class="rond" data-a="retour" aria-label="Retour">${icone("retour")}</button><div><h1>${net(t.nom)}</h1><p>Séance type</p></div></header>
    <ul class="lignes">${t.exos.map((x) => { const e = exo(x), m = memoire(x, toutesSeances()); return `<li class="ligne simple"><span class="corps"><b>${net(e.nom)}</b><span class="perf">${m ? resume(m, e.mesure) : ""}</span></span><button class="rond" data-a="retirerType" data-v="${net(x)}" aria-label="Retirer ${net(e.nom)}">${icone("fermer")}</button></li>`; }).join("")}</ul>
    <button class="ajouter" data-a="ajouterType">${icone("plus")} Ajouter des exercices</button>
    <section class="reste"><button class="lien" data-a="renommerType">Changer son nom</button><button class="lien danger" data-a="supprimerType">Supprimer cette séance type</button></section>
    ${t.exos.length ? `<div class="pied"><button class="grand" data-a="lancerType">Faire cette séance aujourd'hui</button></div>` : ""}`;
};
const typeCourant = () => D.types.get(adresse()[1]);
async function changerType(plus, texte) {
  const avant = typeCourant();
  await garder("types", { ...avant, ...plus });
  dessiner();
  if (texte) dire(texte, () => garder("types", avant));
}
ACTIONS.retirerType = (b) => changerType({ exos: typeCourant().exos.filter((x) => x !== b.dataset.v) }, "Exercice retiré.");
ACTIONS.ajouterType = async () => {
  const t = typeCourant(), ids = await choisirExos({ deja: t.exos });
  if (ids) changerType({ exos: [...new Set([...t.exos, ...ids])] });
};
ACTIONS.renommerType = async () => { const nom = await demanderNom("Nom de la séance type", typeCourant().nom); if (nom) changerType({ nom }); };
ACTIONS.supprimerType = () => { const t = typeCourant(); effacer("types", t.id); retour(); dire("Séance type supprimée.", () => garder("types", t)); };
ACTIONS.lancerType = async () => {
  const t = typeCourant(), s = nouvelleSeance(aujourdhui(), t.exos.map((x) => nouvelleLigne(x)), { nom: t.nom, type: t.id });
  await garder("seances", s);
  aller("seance-" + s.id);
};

/* Lien entre une séance et sa séance type : toujours un geste volontaire */
const exosDe = (s) => [...new Set(s.exos.map((l) => l.exo))];
function ecartType(s) {
  const t = D.types.get(s.type);
  return t && [...t.exos].sort().join() !== exosDe(s).sort().join() ? t : null;
}
lienType = (s) => {
  if (!s.exos.length) return "";
  const t = ecartType(s);
  if (t) return `<button class="lien" data-a="majType" data-v="${s.id}">Mettre à jour ma séance type « ${net(t.nom)} »</button>`;
  return D.types.has(s.type) ? "" : `<button class="lien" data-a="garderType">Garder comme séance type</button>`;
};
suggestionType = (s) => { const t = ecartType(s); return t ? `<button class="lien" data-a="majType" data-v="${s.id}">Mettre à jour ta séance type « ${net(t.nom)} » ?</button>` : ""; };
ACTIONS.majType = async (b) => {
  const s = D.seances.get(b.dataset.v), t = D.types.get(s.type);
  await garder("types", { ...t, exos: exosDe(s) });
  if (feuilles.length) b.remove();
  dessiner();
  dire(`« ${t.nom} » est à jour.`, () => garder("types", t));
};
ACTIONS.garderType = async () => {
  const s = seanceCourante(), nom = await demanderNom("Nom de la séance type", nomSeance(s, D.exos));
  if (!nom) return;
  const t = { id: nouvelId(), nom, exos: exosDe(s) };
  s.type = t.id;
  await ecrire([["types", "put", t], ["seances", "put", s]]);
  dessiner();
  dire(`« ${nom} » est gardée. Tu la retrouveras en commençant une séance.`);
};
