/* Faire une séance. Un exercice est ouvert à la fois, celui qu'il est en train de faire.
   Cocher suffit. Compter ses séries et noter ses charges, c'est quand il veut. */
let ligneOuverte = null, vientDeCocher = null, repos = null;

const seanceCourante = () => D.seances.get(adresse()[1]);
const nouvelleLigne = (exoId, prevues) => ({ k: nouvelId(), exo: exoId, fait: false, ...prevues });
const nouvelleSeance = (date, exos = [], plus = {}) => ({ id: nouvelId(), date, cree: Date.now(), nom: "", type: null, validee: false, exos, ...plus });
/* Une ligne appartient à une séance, ou au brouillon de la séance qu'il est en train de préparer */
function ligneDe(k) {
  for (const s of [brouillon, ...D.seances.values()]) { const l = s?.exos.find((x) => x.k === k); if (l) return [s, l]; }
  return [];
}
const garderPorteur = (s) => s === brouillon ? garderBrouillon() : garder("seances", s);
const enCours = (s) => s.date === aujourdhui() && !s.validee && (estFaite(s) || s.exos.some((l) => l.series_faites));

ECRANS.seance = (id) => {
  const s = D.seances.get(id);
  if (!s) return null;
  const futur = s.date > aujourdhui(), faites = lignesFaites(s).length, n = s.exos.length, commencee = faites || s.exos.some((l) => l.series_faites);
  if (futur) return ecranPrevue(s);
  const { battus } = relireRecords(toutesSeances(), D.exos);
  return `${tete(nomSeance(s, D.exos), quand(s.date), `<button class="rond" data-a="menuSeance" aria-label="Autres actions">${icone("menu")}</button>`)}
    ${n && !s.validee ? `<div class="avancee" role="img" aria-label="${faites} exercices faits sur ${n}">${s.exos.map((l) => `<i class="${l.fait ? "plein" : ""}"></i>`).join("")}</div>` : ""}
    ${s.validee ? `<section class="carte bilan">${banane()}<p><b>+${bananesDe(s, battus)} bananes</b>${[pluriel(faites, "exercice"), poidsLisible(kilosDe(s)), dureeSeance(s)].filter(Boolean).join(", ")}</p></section>` : ""}
    <ul class="lignes" data-tri="seance">${s.exos.map((l) => ligneHtml(l, s)).join("")}</ul>
    <button class="ajouter" data-a="ajouterExos">${icone("plus")} Ajouter ${n ? "un exercice" : "des exercices"}</button>
    ${s.validee ? suggestionType(s) : ""}
    ${n && !s.validee ? `<div class="pied"><p id="repos" class="repos" ${repos ? "" : "hidden"}></p><button class="grand ${commencee ? "" : "creux"}" data-a="valider">${commencee ? "Terminer ma séance" : "J'ai tout fait, valider"}</button></div>` : ""}`;
};
const tete = (titre, sous, droite = "") => `<header class="tete"><button class="rond" data-a="retour" aria-label="Retour">${icone("retour")}</button><div><h1>${net(titre)}</h1>${sous ? `<p>${sous}</p>` : ""}</div>${droite}</header>`;
const poidsLisible = (kg) => !kg ? "" : kg < 1000 ? `${nombre(Math.round(kg))} kg soulevés` : `${nombre(Math.round(kg / 100) / 10)} ${kg < 2000 ? "tonne soulevée" : "tonnes soulevées"}`;
function dureeSeance(s) {
  const m = s.debut && s.fin ? Math.round((s.fin - s.debut) / 6e4) : 0;
  return m < 10 || m > 240 ? "" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${deuxChiffres(m % 60)}`;
}

/* prevoir : pas de case à cocher, on prépare seulement */
function ligneHtml(l, s, prevoir = false) {
  const e = exo(l.exo), v = valeurs(l, toutesSeances()), txt = resume(v, e.mesure), ouverte = ligneOuverte === l.k;
  const encours = !l.fait && l.series_faites ? `<em>${l.series_faites} sur ${v.series ?? CHAMPS.series.defaut}</em>` : "";
  return `<li class="ligne ${l.fait ? "faite" : ""} ${ouverte ? "ouverte" : ""} ${vientDeCocher === l.k ? "colle" : ""}" data-k="${l.k}">
    <div class="rang">
      ${prevoir ? "" : `<button class="case" data-a="cocher" role="checkbox" aria-checked="${l.fait}" aria-label="${net(e.nom)}, fait">${l.fait ? banane() : ""}</button>`}
      <button class="corps" data-a="deplier" aria-expanded="${ouverte}"><b>${net(e.nom)}</b><span class="perf">${txt || (e.mesure === "cardio" ? "Durée à noter, si tu veux" : "Charge à noter, si tu veux")}${encours}</span></button>
      ${poignee(e.nom)}
    </div>${ouverte ? detailLigne(l, e, v, s, prevoir) : ""}</li>`;
}
function detailLigne(l, e, v, s, prevoir) {
  const champs = MESURES[e.mesure].champs, total = v.series ?? CHAMPS.series.defaut, n = l.series_faites || 0;
  const der = memoire(l.exo, toutesSeances().filter((x) => x.id !== s.id)), rec = relireRecords(toutesSeances().filter((x) => x.id !== s.id), D.exos).meilleurs[l.exo];
  const infos = [der && `La dernière fois : ${resume(der, e.mesure)}`, rec && rec.charge > (der?.charge ?? der?.lest ?? 0) && `Ton record : ${nombre(rec.charge)} kg`].filter(Boolean);
  return `<div class="detail">
    ${infos.length ? `<p class="infos-ligne">${infos.join("<br>")}</p>` : ""}
    <div class="compteurs">${champs.map((c) => compteur(c, v[c], CHAMPS[c].defaut, l.k)).join("")}</div>
    <p class="alerte-record" ${depasse(l, v, rec) ? "" : "hidden"}>${icone("coupe")} Ce sera ton nouveau record</p>
    ${prevoir || l.fait || s.validee ? "" : champs.includes("series") ? `<div class="series"><span class="points" aria-hidden="true">${Array.from({ length: Math.min(total, 12) }, (_, i) => `<i class="${i < n ? "plein" : ""}"></i>`).join("")}</span>
      <button class="grand" data-a="serie">${n + 1 >= total ? "Dernière série faite" : `Série ${n + 1} faite`}</button></div>` : `<button class="grand" data-a="cocher">C'est fait</button>`}
    <div class="deux"><button class="lien" data-a="remplacer">${icone("echanger")} Remplacer</button><button class="lien" data-a="retirer">${icone("corbeille")} Retirer</button></div></div>`;
}
const depasse = (l, v, rec) => { const c = v.charge ?? v.lest; return !!(c && rec && c > rec.charge); };

/* Fige sur la ligne ce qui est affiché, pour que l'historique ne bouge plus ensuite */
function figer(l, completer) {
  const champs = MESURES[exo(l.exo).mesure].champs, v = valeurs(l, toutesSeances());
  if (!aDesValeurs(v) && !completer) return;
  for (const c of champs) l[c] = v[c] ?? CHAMPS[c].defaut;
}

const prochaine = (s, apres) => { const i = s.exos.indexOf(apres); return [...s.exos.slice(i + 1), ...s.exos.slice(0, i)].find((l) => !l.fait); };
function marquerFait(s, l) {
  figer(l);
  l.fait = true; delete l.series_faites;
  if (s.date === aujourdhui()) s.debut ??= Date.now();
  vientDeCocher = l.k;
  navigator.vibrate?.(20);
}
ACTIONS.cocher = async (b) => {
  const [s, l] = ligneDe(b.closest("[data-k]").dataset.k), ouverte = ligneOuverte === l.k;
  if (l.fait) { l.fait = false; if (!estFaite(s)) s.validee = false; }
  else { marquerFait(s, l); if (ouverte) ligneOuverte = prochaine(s, l)?.k ?? null; }
  garder("seances", s);
  redessinerLignes(l.fait && ouverte);
  $(`[data-k="${l.k}"] .case`)?.focus({ preventScroll: true });
};
ACTIONS.serie = (b) => {
  const [s, l] = ligneDe(b.closest("[data-k]").dataset.k);
  figer(l, true);
  l.series_faites = (l.series_faites || 0) + 1;
  if (s.date === aujourdhui()) s.debut ??= Date.now();
  const finie = l.series_faites >= l.series;
  if (finie) { marquerFait(s, l); ligneOuverte = prochaine(s, l)?.k ?? null; } else navigator.vibrate?.(15);
  garder("seances", s);
  if (prochaine(s, l) || !finie) lancerRepos(); else arreterRepos();
  redessinerLignes(finie);
};
function redessinerLignes(suivreOuverte) {
  dessiner();
  vientDeCocher = null;
  if (suivreOuverte && ligneOuverte) montrer($(`[data-k="${ligneOuverte}"]`));
}
/* Amène un élément dans la partie libre de l'écran, entre le haut et la barre du bas */
function montrer(el) {
  if (!el) return;
  const r = el.getBoundingClientRect(), bas = innerHeight - ($(".pied")?.offsetHeight || 0) - 16, haut = 76;
  const dy = r.bottom > bas ? Math.min(r.bottom - bas, r.top - haut) : r.top < haut ? r.top - haut : 0;
  if (dy) scrollBy({ top: dy, behavior: calme.matches ? "auto" : "smooth" });
}

/* Le temps de repos : il compte tout seul depuis la dernière série, sans rien demander */
function lancerRepos() { repos = { debut: Date.now(), prevenu: false }; majRepos(); }
function arreterRepos() { repos = null; majRepos(); }
function majRepos() {
  const s = repos ? Math.floor((Date.now() - repos.debut) / 1000) : 0;
  if (s > 600) repos = null;
  const cible = reglage("repos", 0);
  if (repos && cible && s >= cible && !repos.prevenu) { repos.prevenu = true; navigator.vibrate?.([120, 80, 120]); }
  const p = $("#repos");
  if (!p) return;
  p.hidden = !repos;
  if (repos) { p.innerHTML = `<small>Repos</small><b>${Math.floor(s / 60)}:${deuxChiffres(s % 60)}</b>`; p.classList.toggle("pret", !!cible && s >= cible); }
}
setInterval(() => { if (repos) majRepos(); }, 500);

ACTIONS.deplier = (b) => {
  const k = b.closest("[data-k]").dataset.k;
  ligneOuverte = ligneOuverte === k ? null : k;
  dessiner();
  if (ligneOuverte) montrer($(`[data-k="${k}"]`));
};
ACTIONS.retirer = (b) => {
  const [s, l] = ligneDe(b.closest("[data-k]").dataset.k), avant = copie(s);
  s.exos = s.exos.filter((x) => x !== l);
  if (s !== brouillon && !estFaite(s)) s.validee = false;
  garderPorteur(s);
  dessiner();
  dire(`${exo(l.exo).nom} retiré.`, () => { s.exos = avant.exos; s.validee = avant.validee; garderPorteur(s); });
};
/* Machine prise : on propose les autres exercices du même muscle */
ACTIONS.remplacer = async (b) => {
  const [s, l] = ligneDe(b.closest("[data-k]").dataset.k), ancien = l.exo;
  const ids = await choisirExos({ deja: s.exos.map((x) => x.exo), un: true, groupe: groupeDe(exo(ancien)), titre: "Remplacer par" });
  if (!ids?.length) return;
  const i = s.exos.indexOf(l), n = nouvelleLigne(ids[0]);
  s.exos[i] = n; ligneOuverte = n.k;
  if (s !== brouillon && !estFaite(s)) s.validee = false;
  await garderPorteur(s);
  dessiner();
  dire(`${exo(n.exo).nom} à la place de ${exo(ancien).nom}.`, () => { s.exos[s.exos.indexOf(n)] = l; garderPorteur(s); });
};
ACTIONS.ajouterExos = async () => {
  const s = adresse()[0] === "creer" ? brouillon : seanceCourante();
  const ids = await choisirExos({ deja: s.exos.map((l) => l.exo) });
  if (!ids) return;
  const n = ids.map((id) => nouvelleLigne(id));
  s.exos.push(...n);
  if (s !== brouillon && s.date <= aujourdhui() && !s.exos.some((l) => l.k === ligneOuverte && !l.fait)) ligneOuverte = n[0]?.k;
  await garderPorteur(s);
  dessiner();
};
TRIS.seance = (ordre) => { const s = adresse()[0] === "creer" ? brouillon : seanceCourante(); s.exos = ranger(s.exos, ordre); garderPorteur(s); dessiner(); };

ACTIONS.menuSeance = () => {
  const s = seanceCourante(), max = estFaite(s) ? `max="${aujourdhui()}"` : "";
  menu(nomSeance(s, D.exos), `
    ${s.validee ? `<button data-a="rouvrir">${icone("jouer")} Reprendre cette séance</button>` : ""}
    <label>${icone("calendrier")} Changer la date<input type="date" data-s="dateSeance" value="${s.date}" ${max}></label>
    <button data-a="renommer">${icone("crayon")} Lui donner un nom</button>
    ${s.exos.length && !D.types.has(s.type) ? `<button data-a="garderType">${icone("etoile")} La garder dans mes séances</button>` : ""}
    ${s.exos.length ? `<button data-a="refaire">${icone("copier")} La refaire un autre jour</button>` : ""}
    <button class="danger" data-a="supprimerSeance">${icone("corbeille")} Supprimer cette séance</button>`);
};
const menu = (titre, html) => ouvrirFeuille(() => `${enteteFeuille(titre)}<div class="menu">${html}</div>`, { titre });

ACTIONS.rouvrir = async () => { const s = seanceCourante(); s.validee = false; await garder("seances", s); await fermerFeuille(); dessiner(); };
ACTIONS.refaire = async () => { const s = seanceCourante(); await fermerFeuille(); preparer({ exos: s.exos.map((l) => l.exo), nom: s.nom, type: s.type, date: aujourdhui() }); };
ACTIONS.supprimerSeance = async () => {
  const s = seanceCourante(), suivantes = s.serie && !estFaite(s) ? toutesSeances().filter((x) => x.serie === s.serie && x.date > s.date && !estFaite(x)) : [];
  if (feuilles.length) await fermerFeuille();
  let toutes = false;
  if (suivantes.length) {
    const r = await demander("Supprimer cette séance", "Elle revient chaque semaine.", [["une", "Seulement celle-ci"], ["toutes", `Celle-ci et les ${suivantes.length} suivantes`]]);
    if (!r) return;
    toutes = r === "toutes";
  }
  const l = [s, ...(toutes ? suivantes : [])];
  await ecrire(l.map((x) => ["seances", "delete", x.id]));
  retour();
  dire(l.length > 1 ? `${l.length} séances supprimées.` : "Séance supprimée.", () => ecrire(l.map((x) => ["seances", "put", x])));
};
/* Une question, quelques réponses. Rend la réponse, ou null si on referme. */
function demander(titre, texte, choix) {
  return new Promise((ok) => {
    let r = null;
    const f = ouvrirFeuille(() => `${enteteFeuille(titre)}${texte ? `<p class="explique">${net(texte)}</p>` : ""}<div class="reponses">${choix.map(([v, t], i) => `<button class="grand ${i ? "doux" : ""}" data-r="${net(v)}">${net(t)}</button>`).join("")}</div>`, { titre });
    f.el.addEventListener("click", (e) => { const b = e.target.closest("[data-r]"); if (b) { r = b.dataset.r; fermerFeuille(); } });
    f.apres.push(() => ok(r));
  });
}
SAISIES.dateSeance = async (i) => {
  const s = seanceCourante(), avant = s.date, v = i.value;
  if (!v || v === avant) return;
  if (estFaite(s) && v > aujourdhui()) { i.value = avant; return dire("Une séance déjà faite ne peut pas passer dans le futur."); }
  s.date = v;
  await garder("seances", s);
  if (feuilles.length) await fermerFeuille();
  dessiner();
  dire(`Séance déplacée : ${quand(v).toLowerCase()}.`, () => garder("seances", Object.assign(s, { date: avant })));
};
ACTIONS.renommer = async () => {
  const s = adresse()[0] === "creer" ? brouillon : seanceCourante();
  if (feuilles.length) await fermerFeuille();
  const nom = await demanderNom("Nom de la séance", s.nom, "Vide, elle prend le nom des muscles");
  if (nom == null) return;
  s.nom = nom;
  await garderPorteur(s);
  dessiner();
};
/* Petite feuille avec un seul champ texte */
function demanderNom(titre, valeur = "", exemple = "") {
  return new Promise((ok) => {
    let rendu = null;
    const f = ouvrirFeuille(() => `${enteteFeuille(titre)}<form><input id="champ-nom" class="texte" maxlength="40" autocomplete="off" enterkeyhint="done" value="${net(valeur)}" placeholder="${net(exemple)}" aria-label="${net(titre)}"><button class="grand">Enregistrer</button></form>`, { titre });
    $("input", f.el).focus(); $("input", f.el).select();
    $("form", f.el).onsubmit = (e) => { e.preventDefault(); rendu = $("input", f.el).value.trim(); fermerFeuille(); };
    f.apres.push(() => ok(rendu));
  });
}

/* Les boutons + et − et le clavier */
function reglerLigne(k, champ, valeur, depuisClavier) {
  const [s, l] = ligneDe(k);
  if (!l) return;
  figer(l, true);
  l[champ] = valeur ?? CHAMPS[champ].defaut;
  garderPorteur(s);
  const li = $(`[data-k="${k}"]`), e = exo(l.exo);
  if (champ === "series" && !l.fait && $(".series", li)) { if (!depuisClavier) return dessiner(); }
  for (const i of li.querySelectorAll("input[data-champ]")) if (!(depuisClavier && i.dataset.champ === champ)) i.value = l[i.dataset.champ] != null ? nombre(l[i.dataset.champ]) : "";
  $(".perf", li).firstChild.textContent = resume(l, e.mesure);
  const rec = relireRecords(toutesSeances().filter((x) => x.id !== s.id), D.exos).meilleurs[l.exo];
  $(".alerte-record", li).hidden = !depasse(l, l, rec);
}
const lireLigne = (k, champ) => { const [, l] = ligneDe(k); return l && valeurs(l, toutesSeances())[champ]; };

ACTIONS.valider = () => validerSeance(seanceCourante());
async function validerSeance(s) {
  const avant = bananes(toutesSeances(), D.exos);
  if (!estFaite(s) && !s.exos.some((l) => l.series_faites)) for (const l of s.exos) { figer(l); l.fait = true; }
  // Un exercice commencé mais pas fini compte pour les séries faites
  for (const l of s.exos) if (!l.fait && l.series_faites) { l.series = l.series_faites; l.fait = true; delete l.series_faites; }
  s.validee = true;
  if (s.date === aujourdhui() && s.debut) s.fin = Date.now();
  ligneOuverte = null; arreterRepos();
  await garder("seances", s);
  dessiner();
  const { battus } = relireRecords(toutesSeances(), D.exos);
  feter(s, battus.filter((r) => r.seance === s.id), bananesDe(s, battus), avant);
}

function feter(s, records, gain, avant) {
  const total = bananes(toutesSeances(), D.exos), g = gradeDe(total), monte = g.rang > gradeDe(avant).rang;
  const pluie = calme.matches ? "" : Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;animation-delay:${(i * .13) % 1.1}s;--t:${(i * 83) % 360}deg">${banane()}</i>`).join("");
  const faites = lignesFaites(s), kg = kilosDe(s), lignes = [["Exercices", `${faites.length}${faites.length < s.exos.length ? ` sur ${s.exos.length}` : ""}`], kg && ["Soulevé", kg < 1000 ? `${nombre(Math.round(kg))} kg` : `${nombre(Math.round(kg / 100) / 10)} t`], dureeSeance(s) && ["Durée", dureeSeance(s)]].filter(Boolean);
  ouvrirFeuille(() => `<div class="fete"><div class="pluie" aria-hidden="true">${pluie}</div>${vivant("chimp")}
    <h2>${net(auHasard(TEXTES.finDeSeance))}</h2>
    <p class="gain">+${gain} ${banane()}</p>
    <dl class="trio">${lignes.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
    ${records.map((r) => `<p class="record">${icone("coupe")}<span><b>${net(exo(r.exo).nom)} : ${nombre(r.charge)} kg</b>Nouveau record, avant c'était ${nombre(r.avant)} kg</span></p>`).join("")}
    ${monte ? `<p class="record">${banane()}<span><b>Tu montes en grade</b>Te voilà « ${net(g.nom)} »</span></p>` : ""}
    <div class="espace"></div>${suggestionType(s)}
    <button class="grand" data-a="finFete">Terminer</button></div>`, { pleine: true, titre: "Séance validée" });
}
ACTIONS.finFete = async () => { await fermerFeuille(); aller("accueil", true); };

/* Lien entre une séance et la séance enregistrée dont elle vient : toujours un geste volontaire */
const exosDe = (s) => [...new Set((s.validee ? lignesFaites(s) : s.exos).map((l) => l.exo))];
function suggestionType(s) {
  const t = D.types.get(s.type);
  if (!t) return exosDe(s).length >= 2 ? `<button class="lien" data-a="garderType" data-v="${s.id}">${icone("etoile")} Garder dans mes séances</button>` : "";
  return [...t.exos].sort().join() !== exosDe(s).sort().join() ? `<button class="lien" data-a="majType" data-v="${s.id}">Mettre à jour ta séance « ${net(t.nom)} » ?</button>` : "";
}
ACTIONS.majType = async (b) => {
  const s = D.seances.get(b.dataset.v), t = D.types.get(s.type);
  await garder("types", { ...t, exos: exosDe(s) });
  if (feuilles.length) b.remove(); else dessiner();
  dire(`« ${t.nom} » est à jour.`, () => garder("types", t));
};
ACTIONS.garderType = async (b) => {
  const s = D.seances.get(b.dataset.v) || seanceCourante(), fete = !!$(".fete");
  if (feuilles.length && !fete) await fermerFeuille();
  const nom = await demanderNom("Nom de cette séance", nomSeance(s, D.exos));
  if (!nom) return;
  const t = { id: nouvelId(), nom, exos: exosDe(s) };
  s.type = t.id;
  await ecrire([["types", "put", t], ["seances", "put", s]]);
  if (fete) b.remove(); else dessiner();
  dire(`« ${nom} » est dans tes séances.`);
};
