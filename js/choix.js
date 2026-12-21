/* Choisir des exercices dans la liste, ou en créer un. */
let choix = null;

const listeExos = () => [...D.exos.values()].filter((e) => !e.masque).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
const groupeDe = (e) => MUSCLES[e.principaux[0]]?.groupe;

function habituels() {
  const n = {};
  for (const s of D.seances.values()) for (const l of lignesFaites(s)) n[l.exo] = (n[l.exo] || 0) + 1;
  return Object.keys(n).filter((id) => D.exos.get(id) && !D.exos.get(id).masque).sort((a, b) => n[b] - n[a]).slice(0, 8).map((id) => D.exos.get(id));
}

/* Rend la liste des exercices choisis, ou null si on referme sans rien ajouter */
function choisirExos({ deja = [] } = {}) {
  return new Promise((ok) => {
    choix = { deja: new Set(deja), pris: [], groupe: "", q: "", ok, resultat: null };
    const f = ouvrirFeuille(() => `${enteteFeuille("Tes exercices")}
      <div class="outils"><label class="recherche">${icone("chercher")}<input id="recherche-exo" type="search" data-s="chercher" placeholder="Chercher un exercice" autocomplete="off" aria-label="Chercher un exercice"></label>
      <div class="puces" role="group" aria-label="Muscles">${pucesGroupes("")}</div></div>
      <div class="liste" id="liste-choix">${listeChoix()}</div>
      <div class="pied" id="pied-choix">${piedChoix()}</div>`, { pleine: true, titre: "Tes exercices" });
    choix.feuille = f;
    f.apres.push(() => { const r = choix.resultat; choix = null; ok(r); });
  });
}
const pucesGroupes = (actif) => [{ id: "", nom: "Tous" }, ...GROUPES].map((g) => `<button class="puce" data-a="filtrer" data-v="${g.id}" aria-pressed="${g.id === actif}">${g.nom}</button>`).join("");

function filtrerExos(q, groupe) {
  const mots = simple(q).split(/\s+/).filter(Boolean);
  return listeExos().filter((e) => (!groupe || groupeDe(e) === groupe) &&
    mots.every((m) => simple(`${e.nom} ${nomsMuscles(e.principaux)} ${GROUPES.find((g) => g.id === groupeDe(e))?.nom || ""}`).includes(m)));
}
function parGroupes(liste, rendre) {
  return GROUPES.map((g) => { const l = liste.filter((e) => groupeDe(e) === g.id); return l.length ? `<h3>${g.nom}</h3><ul>${l.map(rendre).join("")}</ul>` : ""; }).join("");
}
function listeChoix() {
  const { q, groupe } = choix, trouves = filtrerExos(q, groupe), hab = !q && !groupe ? habituels() : [];
  const rendre = (e) => {
    const pris = choix.pris.includes(e.id), deja = choix.deja.has(e.id);
    return `<li><button class="choix" data-a="prendre" data-v="${net(e.id)}" aria-pressed="${pris}"><span><b>${net(e.nom)}</b><small>${deja ? "Déjà dans ta séance" : net(nomsMuscles(e.principaux))}</small></span><em>${pris ? icone("coche") : icone("plus")}</em></button></li>`;
  };
  return (hab.length ? `<h3>Tes habitudes</h3><ul>${hab.map(rendre).join("")}</ul>` : "") + parGroupes(trouves, rendre)
    + `<button class="ajouter" data-a="creerExo">${icone("plus")} ${q ? `Créer « ${net(q)} »` : "Créer un exercice"}</button>`;
}
const piedChoix = () => choix.pris.length ? `<button class="grand" data-a="finChoix">Ajouter ${pluriel(choix.pris.length, "exercice")}</button>` : "";
function majChoix() { $("#liste-choix").innerHTML = listeChoix(); $("#pied-choix").innerHTML = piedChoix(); }

ACTIONS.filtrer = (b) => {
  const liste = b.closest(".puces");
  for (const p of liste.children) p.setAttribute("aria-pressed", p === b);
  if (choix) { choix.groupe = b.dataset.v; majChoix(); $("#liste-choix").scrollTop = 0; }
  else filtrerEcran?.(b.dataset.v);
};
let filtrerEcran = null;
SAISIES.chercher = (i) => { choix.q = i.value.trim(); majChoix(); $("#liste-choix").scrollTop = 0; };
ACTIONS.prendre = (b) => {
  const id = b.dataset.v, i = choix.pris.indexOf(id);
  if (i < 0) choix.pris.push(id); else choix.pris.splice(i, 1);
  for (const x of $("#liste-choix").querySelectorAll("[data-a=prendre]")) if (x.dataset.v === id) { x.setAttribute("aria-pressed", i < 0); $("em", x).innerHTML = icone(i < 0 ? "coche" : "plus"); }
  $("#pied-choix").innerHTML = piedChoix();
};
ACTIONS.finChoix = () => { choix.resultat = choix.pris; fermerFeuille(); };

/* Créer ou modifier un exercice : un nom, ses muscles, et la façon de le noter */
let fiche = null;
function editerExo(e) {
  return new Promise((ok) => {
    fiche = { e: copie(e), resultat: null };
    const f = ouvrirFeuille(ficheHtml, { pleine: true, titre: "Exercice" });
    fiche.feuille = f;
    if (!e.nom) $("#nom-exo").focus();
    f.apres.push(() => { const r = fiche.resultat; fiche = null; ok(r); });
  });
}
function ficheHtml() {
  const { e } = fiche;
  const muscles = (role) => GROUPES.map((g) => `<div class="rang-muscles"><span>${g.nom}</span>${Object.entries(g.muscles).map(([id, nom]) => `<button class="puce" data-a="muscle" data-role="${role}" data-v="${id}" aria-pressed="${e[role].includes(id)}">${nom}</button>`).join("")}</div>`).join("");
  return `${enteteFeuille(D.exos.has(e.id) ? "Modifier l'exercice" : "Nouvel exercice")}
    <div class="liste formulaire">
      <label class="champ"><b>Son nom</b><input id="nom-exo" class="texte" data-s="nomExo" maxlength="60" autocomplete="off" value="${net(e.nom)}" placeholder="Comme tu l'appelles, toi"></label>
      <fieldset><legend>Muscle principal</legend><p>Un seul suffit, mais tu peux en mettre plusieurs.</p>${muscles("principaux")}</fieldset>
      <details ${e.secondaires.length ? "open" : ""}><summary>Muscles secondaires, s'il y en a</summary>${muscles("secondaires")}</details>
      <fieldset><legend>Comment tu le notes</legend><div class="mesures">${Object.entries(MESURES).map(([id, m]) => `<button class="mesure" data-a="mesure" data-v="${id}" aria-pressed="${e.mesure === id}"><b>${m.nom}</b><small>${m.exemple}</small></button>`).join("")}</div></fieldset>
    </div>
    <div class="pied"><button class="grand" data-a="garderExo">Enregistrer</button></div>`;
}
SAISIES.nomExo = (i) => { fiche.e.nom = i.value; };
ACTIONS.muscle = (b) => {
  const { e } = fiche, role = b.dataset.role, autre = role === "principaux" ? "secondaires" : "principaux", id = b.dataset.v;
  e[role] = e[role].includes(id) ? e[role].filter((m) => m !== id) : [...e[role], id];
  e[autre] = e[autre].filter((m) => m !== id);
  if (id === "coeur" && role === "principaux" && e[role].length === 1 && e.mesure === "charge") e.mesure = "cardio";
  for (const x of fiche.feuille.el.querySelectorAll("[data-a=muscle]")) x.setAttribute("aria-pressed", e[x.dataset.role].includes(x.dataset.v));
  majMesures();
};
ACTIONS.mesure = (b) => { fiche.e.mesure = b.dataset.v; majMesures(); };
const majMesures = () => { for (const x of fiche.feuille.el.querySelectorAll("[data-a=mesure]")) x.setAttribute("aria-pressed", fiche.e.mesure === x.dataset.v); };
ACTIONS.garderExo = async () => {
  const { e } = fiche;
  e.nom = e.nom.trim();
  if (!e.nom) { $("#nom-exo").focus(); return dire("Il lui faut juste un nom."); }
  if (!e.principaux.length) return dire("Choisis au moins un muscle principal.");
  await garder("exercices", e);
  fiche.resultat = e;
  fermerFeuille();
};
const exoVide = (nom = "") => ({ id: "perso-" + nouvelId(), nom, mesure: "charge", principaux: [], secondaires: [] });
ACTIONS.creerExo = async () => {
  const groupe = choix?.groupe, e = exoVide(majuscule(choix?.q || ""));
  const muscles = groupe && Object.keys(GROUPES.find((g) => g.id === groupe).muscles);
  if (muscles?.length === 1) e.principaux = muscles;
  const cree = await editerExo(e);
  if (!cree) return;
  if (choix) { choix.pris.push(cree.id); choix.q = ""; $("#recherche-exo").value = ""; majChoix(); } else dessiner();
};
