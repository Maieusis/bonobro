/* Choisir des exercices dans la liste, ou en créer un. */
let choix = null;

const listeExos = () => [...D.exos.values()].filter((e) => !e.masque).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
const groupeDe = (e) => MUSCLES[e.principaux[0]]?.groupe;

function habituels() {
  const n = comptes(toutesSeances());
  return Object.keys(n).filter((id) => D.exos.get(id) && !D.exos.get(id).masque).sort((a, b) => n[b] - n[a]).slice(0, 8).map((id) => D.exos.get(id));
}

/* Rend { ids, chiffres } : les exercices choisis et, s'il les a écrits, leurs chiffres. Rend null si on referme sans rien ajouter.
   un : on en choisit un seul, et la liste se referme aussitôt. ecrire : le clavier s'ouvre tout de suite. */
function choisirExos({ deja = [], un = false, groupe = "", titre = "Ajouter des exercices", bouton = "Ajouter", ecrire = false, avecChiffres = true } = {}) {
  return new Promise((ok) => {
    choix = { deja: new Set(deja), pris: [], groupe, q: "", un, bouton, avecChiffres, ok, resultat: null, fois: comptes(toutesSeances()), compris: [], refus: new Set(), echanges: {} };
    const f = ouvrirFeuille(() => `${enteteFeuille(titre)}
      <div class="outils"><label class="recherche">${icone("chercher")}<input id="recherche-exo" type="search" data-s="chercher" placeholder="${un ? "Chercher" : "dc 80, tractions…"}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="${un ? "Chercher un exercice" : "Chercher un exercice, ou écrire toute la séance"}"></label>
      <button class="creer-exo" data-a="creerExo">${icone("plus")} Créer</button>
      <div class="puces" role="group" aria-label="Muscles">${pucesGroupes(groupe)}</div></div>
      <div class="liste" id="liste-choix">${listeChoix()}</div>
      <div class="pied" id="pied-choix">${piedChoix()}</div>`, { pleine: true, titre });
    choix.feuille = f;
    if (ecrire) $("#recherche-exo", f.el).focus();
    $(".puces [aria-pressed=true]", f.el)?.scrollIntoView({ inline: "center", block: "nearest" });
    f.apres.push(() => { const r = choix.resultat; choix = null; ok(r); });
  });
}
const pucesGroupes = (actif) => [{ id: "", court: "Tous" }, ...(listeExos().some((e) => e.favori) ? [{ id: "favoris", court: "Favoris" }] : []), ...GROUPES].map((g) => `<button class="puce" data-a="filtrer" data-v="${g.id}" aria-pressed="${g.id === actif}">${g.id === "favoris" ? icone("etoile") : ""}${g.court}</button>`).join("");

/* La recherche comprend les abréviations et les fautes de frappe. Un nom de muscle marche aussi. Le plus ressemblant vient en premier. */
function filtrerExos(q, groupe) {
  const mots = simple(q).split(/\s+/).filter(Boolean), l = listeExos().filter((e) => !groupe || (groupe === "favoris" ? e.favori : groupeDe(e) === groupe));
  if (!mots.length) return l;
  const proches = ressemblances(motsUtiles(q).filter((m) => !/^\d/.test(m) && !UNITES.test(m)), l, comptes(toutesSeances())).map((x) => x.e);
  return [...proches, ...l.filter((e) => !proches.includes(e) && mots.every((m) => simple(`${e.nom} ${nomsMuscles(e.principaux)} ${GROUPES.find((g) => g.id === groupeDe(e))?.nom || ""}`).includes(m)))];
}
function parGroupes(liste, rendre) {
  return GROUPES.map((g) => { const l = liste.filter((e) => groupeDe(e) === g.id); return l.length ? `<h3>${g.nom}</h3><ul>${l.map(rendre).join("")}</ul>` : ""; }).join("");
}
/* Favoris et habitudes d'abord, toute la liste ensuite */
function sectionsExos(q, groupe, rendre) {
  if (q) { const l = filtrerExos(q, groupe); return l.length ? `<ul>${l.map(rendre).join("")}</ul>` : ""; }
  const tout = !groupe, fav = tout ? listeExos().filter((e) => e.favori) : [], hab = tout ? habituels().filter((e) => !e.favori) : [];
  if (tout && !hab.length && !fav.length) hab.push(...CLASSIQUES.map((id) => D.exos.get(id)).filter((e) => e && !e.masque));
  return (fav.length ? `<h3>Tes favoris</h3><ul>${fav.map(rendre).join("")}</ul>` : "") + (hab.length ? `<h3>${habituels().length ? "Tes habitudes" : "Les classiques"}</h3><ul>${hab.map(rendre).join("")}</ul>` : "") + parGroupes(filtrerExos("", groupe), rendre);
}
const etoile = (e) => `<button class="etoile" data-a="favori" data-v="${net(e.id)}" aria-pressed="${!!e.favori}" aria-label="${net(e.nom)}, favori">${icone("etoile")}</button>`;
ACTIONS.favori = (b) => {
  const e = D.exos.get(b.dataset.v), n = { ...e, favori: !e.favori };
  garder("exercices", n);
  for (const x of document.querySelectorAll("[data-a=favori]")) if (x.dataset.v === e.id) x.setAttribute("aria-pressed", n.favori);
  navigator.vibrate?.(12);
};
const derniereFois = (e) => { const m = memoire(e.id, toutesSeances()); return m ? resume(m, e.mesure) : nomsMuscles(e.principaux); };
/* Ce qu'il a écrit, un rang par exercice, déjà coché. Quand l'appli hésite, elle montre les autres possibilités dessous. */
const exoCompris = (x) => choix.echanges[x.dit] || x.id;
const gardes = () => choix.compris.filter((x) => { const id = exoCompris(x); return id && !choix.refus.has(x.dit) && !choix.deja.has(id) && !choix.pris.includes(id); });
/* Les chiffres écrits, complétés par ceux de la dernière fois. Sans rien d'écrit, la ligne suivra la dernière fois. */
function chiffresComplets(id, vals) {
  const champs = MESURES[exo(id).mesure].champs, dits = champs.filter((c) => vals[c] != null), m = memoire(id, toutesSeances()) || {};
  return dits.length ? Object.fromEntries(champs.map((c) => [c, vals[c] ?? m[c] ?? CHAMPS[c].defaut]).filter(([, v]) => v != null)) : null;
}
function rangCompris(x, i) {
  const id = exoCompris(x);
  if (!id) return `<li class="rang-exo"><button class="choix inconnu" data-a="creerCompris" data-v="${i}"><span class="vignette petite">?</span><span><b>${net(majuscule(x.dit))}</b><small>Je ne le connais pas encore</small></span><u>Créer</u></button></li>`;
  const deja = choix.deja.has(id), pris = !choix.refus.has(x.dit), v = choix.avecChiffres && chiffresComplets(id, x.vals), autres = [x.id, ...x.autres].filter((a) => a !== id);
  return `<li class="rang-exo compris"><button class="choix" data-a="cocherCompris" data-v="${i}" ${deja ? "disabled" : ""} aria-pressed="${pris}">${vignetteHtml(musclesDe([id]), true)}<span><b>${net(exo(id).nom)}</b><small>${deja ? "Déjà dans ta séance" : net(v ? resume(v, exo(id).mesure) : derniereFois(exo(id)))}</small></span><em>${pris || deja ? icone("coche") : ""}</em></button>
    ${x.autres.length && !deja && pris ? `<div class="puces hesite"><span>Ou plutôt</span>${autres.map((a) => `<button class="puce" data-a="plutot" data-i="${i}" data-v="${net(a)}">${net(exo(a).nom)}</button>`).join("")}</div>` : ""}</li>`;
}
function listeCompris() {
  const pris = choix.pris.map((id) => `<li class="rang-exo"><button class="choix" data-a="lacher" data-v="${net(id)}" aria-pressed="true">${vignetteHtml(musclesDe([id]), true)}<span><b>${net(exo(id).nom)}</b><small>${net(derniereFois(exo(id)))}</small></span><em>${icone("coche")}</em></button></li>`).join("");
  return `<h3>J'ai compris</h3><ul>${choix.compris.map(rangCompris).join("")}</ul>${pris ? `<h3>Déjà choisis</h3><ul>${pris}</ul>` : ""}`;
}
ACTIONS.cocherCompris = (b) => { const { dit } = choix.compris[b.dataset.v]; if (!choix.refus.delete(dit)) choix.refus.add(dit); majChoix(); };
ACTIONS.plutot = (b) => { choix.echanges[choix.compris[b.dataset.i].dit] = b.dataset.v; majChoix(); };
ACTIONS.lacher = (b) => { choix.pris = choix.pris.filter((id) => id !== b.dataset.v); majChoix(); };
ACTIONS.creerCompris = async (b) => {
  const { dit } = choix.compris[b.dataset.v], cree = await editerExo(exoVide(majuscule(dit)));
  if (cree) { choix.echanges[dit] = cree.id; majChoix(); }
};

function listeChoix() {
  const { q, groupe } = choix;
  if (choix.compris.length) return listeCompris();
  const rendre = (e) => {
    const i = choix.pris.indexOf(e.id), deja = choix.deja.has(e.id);
    return `<li class="rang-exo"><button class="choix" data-a="prendre" data-v="${net(e.id)}" ${deja ? "disabled" : ""} aria-pressed="${i >= 0}">${vignetteHtml(musclesDe([e.id]), true)}<em>${deja ? icone("coche") : i >= 0 ? i + 1 : icone(choix.un ? "echanger" : "plus")}</em><span><b>${net(e.nom)}</b><small>${deja ? "Déjà dans ta séance" : net(derniereFois(e))}</small></span></button>${etoile(e)}</li>`;
  };
  const conseil = !q && !groupe && !choix.un && !reglage("aEcrit", false) ? `<p class="conseil">${icone("crayon")}<span>Tu peux écrire toute ta séance d'un coup, ou la dicter avec le micro de ton clavier : <b>dc 80, tractions, curl 25</b></span></p>` : "";
  return conseil + (sectionsExos(q, groupe, rendre) || `<p class="vide-texte">Aucun exercice ne porte ce nom.</p>`)
    + `<button class="ajouter" data-a="creerExo">${icone("plus")} ${q ? `Créer « ${net(q)} »` : "Créer un exercice"}</button>`;
}
const piedChoix = () => { const n = choix.pris.length + gardes().length; return n ? `<button class="grand" data-a="finChoix">${choix.bouton} <small>${pluriel(n, "exercice")}</small></button>` : ""; };
function majChoix() { choix.feuille.el.classList.toggle("a-compris", choix.compris.length > 0); $("#liste-choix").innerHTML = listeChoix(); $("#pied-choix").innerHTML = piedChoix(); }

ACTIONS.filtrer = (b) => {
  for (const p of b.closest(".puces").children) p.setAttribute("aria-pressed", p === b);
  if (choix) { choix.groupe = b.dataset.v; majChoix(); $("#liste-choix").scrollTop = 0; }
  else filtrerEcran(b.dataset.v);
};
/* Quand le clavier s'ouvre, la feuille se cale sur ce qui reste visible : le bouton du bas n'est jamais caché dessous */
for (const t of ["resize", "scroll"]) window.visualViewport?.addEventListener(t, () => {
  const v = visualViewport, r = document.documentElement.style, clavier = v.scale === 1 && innerHeight - v.height > 120;
  if (clavier) { r.setProperty("--visible", v.height + "px"); r.setProperty("--decale", v.offsetTop + "px"); } else { r.removeProperty("--visible"); r.removeProperty("--decale"); }
});
SAISIES.chercher = (i) => {
  choix.q = i.value.trim();
  const l = choix.un ? [] : comprendre(choix.q, listeExos(), choix.fois);
  // Le mot qu'il est en train de taper n'est pas encore une erreur
  if (l.length > 1 && !l.at(-1).id && l.at(-1).dit.length < 4) l.pop();
  choix.compris = estUnePhrase(choix.q, l) ? l : [];
  majChoix(); $("#liste-choix").scrollTop = 0;
};
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && ["recherche-exo", "recherche-ecran"].includes(e.target.id)) e.target.blur(); });
ACTIONS.prendre = (b) => {
  const id = b.dataset.v, i = choix.pris.indexOf(id);
  if (choix.un) { choix.resultat = { ids: [id], chiffres: {} }; return fermerFeuille(); }
  if (i < 0) choix.pris.push(id); else choix.pris.splice(i, 1);
  for (const x of $("#liste-choix").querySelectorAll("[data-a=prendre]:not(:disabled)")) { const n = choix.pris.indexOf(x.dataset.v); x.setAttribute("aria-pressed", n >= 0); $("em", x).innerHTML = n >= 0 ? n + 1 : icone("plus"); }
  $("#pied-choix").innerHTML = piedChoix();
};
ACTIONS.finChoix = () => {
  const l = gardes(), chiffres = {};
  for (const x of l) { const id = exoCompris(x), v = chiffresComplets(id, x.vals); if (v) chiffres[id] = v; }
  if (l.length) regler1("aEcrit", true);
  choix.resultat = { ids: [...new Set([...choix.pris, ...l.map(exoCompris)])], chiffres };
  fermerFeuille();
};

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
      <fieldset><legend>Ce qu'il travaille surtout</legend>${muscles("principaux")}</fieldset>
      <details ${e.secondaires.length ? "open" : ""}><summary>Ce qui aide un peu, si tu veux</summary>${muscles("secondaires")}</details>
      <details ${e.mesure !== "charge" || e.pas ? "open" : ""}><summary>Comment tu le notes</summary><fieldset><legend class="cache">Comment tu le notes</legend><div class="mesures">${Object.entries(MESURES).map(([id, m]) => `<button class="mesure" data-a="mesure" data-v="${id}" aria-pressed="${e.mesure === id}"><b>${m.nom}</b><small>${m.exemple}</small></button>`).join("")}</div></fieldset>
      <fieldset id="pas-exo" ${e.mesure === "charge" || e.mesure === "corps" ? "" : "hidden"}><legend>Les boutons + et − avancent de</legend><div class="puces libres">${[1, 2, 2.5, 5].map((p) => `<button class="puce" data-a="pasExo" data-v="${p}" aria-pressed="${(e.pas || 1) === p}">${nombre(p)} kg</button>`).join("")}</div></fieldset></details>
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
ACTIONS.pasExo = (b) => { fiche.e.pas = +b.dataset.v; for (const x of b.parentNode.children) x.setAttribute("aria-pressed", x === b); };
const majMesures = () => { $("#pas-exo", fiche.feuille.el).hidden = !["charge", "corps"].includes(fiche.e.mesure); for (const x of fiche.feuille.el.querySelectorAll("[data-a=mesure]")) x.setAttribute("aria-pressed", fiche.e.mesure === x.dataset.v); };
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
  const groupe = GROUPES.some((g) => g.id === choix?.groupe) && choix.groupe, e = exoVide(majuscule(choix?.q || ""));
  const muscles = groupe && Object.keys(GROUPES.find((g) => g.id === groupe).muscles);
  if (muscles?.length === 1) e.principaux = muscles;
  const cree = await editerExo(e);
  if (!cree) return;
  if (choix?.un) { choix.resultat = { ids: [cree.id], chiffres: {} }; return fermerFeuille(); }
  if (choix) { choix.pris.push(cree.id); choix.q = ""; $("#recherche-exo").value = ""; majChoix(); } else dessiner();
};
