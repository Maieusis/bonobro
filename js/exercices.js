/* L'onglet Exercices : ses séances enregistrées, tous les exercices, et la fiche de chacun. */
let vueExos = "types", filtreEcran = { q: "", groupe: "" };

ECRANS.exercices = () => `<div class="bascule" role="group" aria-label="Affichage"><button data-a="vueExos" data-v="types" aria-pressed="${vueExos === "types"}">Mes séances</button><button data-a="vueExos" data-v="exos" aria-pressed="${vueExos === "exos"}">Exercices</button></div>` + (vueExos === "types" ? listeTypes() : `
  <div class="outils libre"><label class="recherche">${icone("chercher")}<input id="recherche-ecran" type="search" data-s="chercherEcran" placeholder="Chercher un exercice" autocomplete="off" aria-label="Chercher un exercice" value="${net(filtreEcran.q)}"></label>
  <div class="puces" role="group" aria-label="Muscles">${pucesGroupes(filtreEcran.groupe)}</div></div>
  <div id="liste-ecran">${listeEcran()}</div>`);

const listeEcran = () => (sectionsExos(filtreEcran.q, filtreEcran.groupe, (e) => `<li class="rang-exo"><button class="choix" data-a="aller" data-v="exo-${net(e.id)}">${vignetteHtml(musclesDe([e.id]), true)}<span><b>${net(e.nom)}</b><small>${net(derniereFois(e))}</small></span></button>${etoile(e)}</li>`)
    || `<p class="vide-texte">${filtreEcran.groupe === "favoris" ? "Touche l'étoile d'un exercice pour le retrouver ici." : "J'ai rien trouvé avec ce nom."}</p>`)
  + `<button class="ajouter" data-a="creerExoEcran">${icone("plus")} ${filtreEcran.q ? `Créer « ${net(filtreEcran.q)} »` : "Créer un exercice"}</button>`;
const majListeEcran = () => { $("#liste-ecran").innerHTML = listeEcran(); };
ACTIONS.vueExos = (b) => { vueExos = b.dataset.v; dessiner(); };
SAISIES.chercherEcran = (i) => { filtreEcran.q = i.value.trim(); majListeEcran(); };
const filtrerEcran = (g) => { filtreEcran.groupe = g; majListeEcran(); };
ACTIONS.creerExoEcran = async () => {
  const e = await editerExo(exoVide(majuscule(filtreEcran.q)));
  if (e) { filtreEcran = { q: "", groupe: "" }; aller("exo-" + e.id); }
};

/* La fiche d'un exercice */
ECRANS.exo = (id) => {
  const e = D.exos.get(id);
  if (!e) return null;
  const pts = courbeDe(id, toutesSeances(), D.exos), avecCharge = e.mesure === "charge" || e.mesure === "corps", rec = relireRecords(toutesSeances(), D.exos).meilleurs[id];
  const fois = toutesSeances().filter((s) => lignesFaites(s).some((l) => l.exo === id)).length, der = pts.at(-1);
  REGLABLES.record = {
    lire: () => D.exos.get(id).recordManuel ?? null,
    ecrire: (v, clavier) => { garder("exercices", { ...D.exos.get(id), recordManuel: v }); if (!clavier) $("#i-record-charge").value = v != null ? nombre(v) : ""; },
  };
  return `${tete(e.nom, net([...e.principaux, ...e.secondaires].map((m) => MUSCLES[m]?.nom).filter(Boolean).join(", ")), etoile(e))}
    <dl class="trio"><div><dt>Record</dt><dd>${rec ? `${nombre(rec.charge)} kg` : "–"}</dd></div><div><dt>Dernière fois</dt><dd>${der ? `${nombre(der.y)} ${SUIVI[e.mesure][1].replace("répétitions", "rép.")}` : "–"}</dd></div><div><dt>Fait</dt><dd>${fois} fois</dd></div></dl>
    ${pts.length > 1 ? `<section class="carte" id="progression">${sectionCourbe(pts, SUIVI[e.mesure][1])}</section>` : `<p class="vide-texte">${pts.length ? "La courbe démarrera à ta prochaine séance avec cet exercice." : "Sa progression apparaîtra ici dès que tu l'auras fait."}</p>`}
    ${pts.length ? `<section class="carte"><h2>Tes dernières fois</h2><ul class="chiffres-liste">${pts.slice(-8).reverse().map((p) => `<li><span>${dateCourte(p.date)}</span><b>${resume(p.ligne, e.mesure)}</b></li>`).join("")}</ul></section>` : ""}
    <section class="menu"><button data-a="modifierExo">${icone("crayon")} Modifier cet exercice</button>
      ${avecCharge ? `<button data-a="recordAvant">${icone("coupe")} Noter un record d'avant l'appli</button>` : ""}
      <button class="danger" data-a="supprimerExo">${icone("corbeille")} Retirer de la liste</button></section>`;
};
ACTIONS.recordAvant = async () => {
  const f = ouvrirFeuille(() => `${enteteFeuille("Record d'avant l'appli")}<p class="explique">Ta charge la plus lourde sur cet exercice, avant d'utiliser l'appli.</p><div class="compteurs">${compteur("charge", REGLABLES.record.lire(), null, "record")}</div><button class="grand" data-a="fermerFeuille">C'est bon</button>`, { titre: "Record" });
  await new Promise((ok) => f.apres.push(ok));
  dessiner();
};
ACTIONS.modifierExo = async () => { if (await editerExo(D.exos.get(adresse()[1]))) dessiner(); };
ACTIONS.supprimerExo = () => {
  const e = D.exos.get(adresse()[1]);
  garder("exercices", { ...e, masque: true });
  retour();
  dire("C'est enlevé de la liste, mais tu le retrouveras dans tes anciennes séances.", () => garder("exercices", { ...e, masque: false }));
};

/* Ses séances enregistrées : « Push », « Haut du corps »... */
const listeTypes = () => {
  const types = [...D.types.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return `${types.length ? `<ul class="departs">${types.map((t) => { const d = toutesSeances().filter((s) => s.type === t.id && estFaite(s)).sort(parOrdre).at(-1); return `<li><button data-a="aller" data-v="type-${t.id}">${vignetteHtml(musclesDe(t.exos))}<span><b>${net(t.nom)}</b><small>${pluriel(t.exos.length, "exercice")}${d ? ` · ${quandCourt(d.date)}` : ""}</small></span>${icone("suivant")}</button></li>`; }).join("")}</ul>`
    : `<section class="vide-page">${vivant("chimp")}<h2>Tes séances à toi</h2><p>Mets ici celles que tu refais souvent, comme « Push » ou « Haut du corps », comme ça t'as plus qu'à les relancer.</p>${lienExemple("exercices")}</section>`}
    <button class="ajouter" data-a="creerType">${icone("plus")} Enregistrer une séance</button>`;
};
ACTIONS.creerType = async () => {
  const exos = (await choisirExos({ titre: "Ses exercices", bouton: "C'est bon", avecChiffres: false }))?.ids;
  if (!exos?.length) return;
  const nom = await demanderNom("Comment tu l'appelles ?", "", nomSeance({ exos: exos.map((x) => ({ exo: x })) }, D.exos));
  if (nom == null) return;
  const t = { id: nouvelId(), nom: nom || nomSeance({ exos: exos.map((x) => ({ exo: x })) }, D.exos), exos };
  await garder("types", t);
  aller("type-" + t.id);
};
ECRANS.type = (id) => {
  const t = D.types.get(id);
  if (!t) return null;
  return `${tete(t.nom, pluriel(t.exos.length, "exercice"), `<button class="rond" data-a="menuType" aria-label="Autres actions">${icone("menu")}</button>`)}
    <ul class="lignes" data-tri="type">${t.exos.map((x) => { const e = exo(x); return `<li class="ligne" data-k="${net(x)}"><div class="rang"><button class="corps" data-a="aller" data-v="exo-${net(x)}"><b>${net(e.nom)}</b><span class="perf">${net(derniereFois(e))}</span></button><button class="rond" data-a="retirerType" data-v="${net(x)}" aria-label="Retirer ${net(e.nom)}">${icone("fermer")}</button>${poignee(e.nom)}</div></li>`; }).join("")}</ul>
    <button class="ajouter" data-a="ajouterType">${icone("plus")} Ajouter des exercices</button>
    ${t.exos.length ? `<div class="pied cote"><button class="grand doux" data-a="planifierType">Planifier</button><button class="grand" data-a="lancerType">La faire</button></div>` : ""}`;
};
const typeCourant = () => D.types.get(adresse()[1]);
async function changerType(plus, texte) {
  const avant = typeCourant();
  await garder("types", { ...avant, ...plus });
  dessiner();
  if (texte) dire(texte, () => garder("types", avant));
}
TRIS.type = (ordre) => changerType({ exos: ordre });
ACTIONS.menuType = () => menu(typeCourant().nom, `<button data-a="renommerType">${icone("crayon")} Changer son nom</button><button class="danger" data-a="supprimerType">${icone("corbeille")} Supprimer de mes séances</button>`);
ACTIONS.retirerType = (b) => changerType({ exos: typeCourant().exos.filter((x) => x !== b.dataset.v) }, "Exercice retiré.");
ACTIONS.ajouterType = async () => { const t = typeCourant(), r = await choisirExos({ deja: t.exos, avecChiffres: false }); if (r) changerType({ exos: [...new Set([...t.exos, ...r.ids])] }); };
ACTIONS.renommerType = async () => { await fermerFeuille(); const nom = await demanderNom("Nom de cette séance", typeCourant().nom); if (nom) changerType({ nom }); };
ACTIONS.supprimerType = async () => { const t = typeCourant(); await fermerFeuille(); effacer("types", t.id); retour(); dire("C'est supprimé, mais tes séances déjà faites bougent pas.", () => garder("types", t)); };
ACTIONS.lancerType = async () => {
  const t = typeCourant(), s = nouvelleSeance(aujourdhui(), t.exos.map((x) => nouvelleLigne(x)), { nom: t.nom, type: t.id });
  await garder("seances", s);
  aller("seance-" + s.id);
};
ACTIONS.planifierType = () => { const t = typeCourant(); ouvrirSeance({ exos: t.exos, nom: t.nom, type: t.id }, plusJours(aujourdhui(), 1)); };
