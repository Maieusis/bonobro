/* Une séance : la liste de ses exercices, et un bouton pour valider. Rien d'autre n'est obligatoire.
   Les chiffres sont ceux de la dernière fois. Il touche un exercice seulement s'il veut les changer. */
let ligneOuverte = null;

const seanceCourante = () => D.seances.get(adresse()[1]);
const nouvelleLigne = (exoId, prevues) => ({ k: nouvelId(), exo: exoId, fait: false, ...prevues });
const nouvelleSeance = (date, exos = [], plus = {}) => ({ id: nouvelId(), date, cree: Date.now(), nom: "", type: null, validee: false, exos, ...plus });
function ligneDe(k) {
  for (const s of D.seances.values()) { const l = s.exos.find((x) => x.k === k); if (l) return [s, l]; }
  return [];
}
/* Ce que la séance rapportera si elle est validée telle quelle */
function gainPrevu(s) {
  const autres = toutesSeances().filter((x) => x.id !== s.id), essai = { ...s, validee: true, exos: s.exos.map((l) => ({ ...valeurs(l, autres), k: l.k, exo: l.exo, fait: true })) };
  return bananesDe(essai, relireRecords([...autres, essai], D.exos).battus);
}

ECRANS.seance = (id) => {
  const s = D.seances.get(id);
  if (!s) return null;
  const n = s.exos.length, futur = s.date > aujourdhui();
  return `${tete(nomSeance(s, D.exos), s.validee ? quand(s.date) : "", `<button class="rond" data-a="menuSeance" aria-label="Autres actions">${icone("menu")}</button>`)}
    ${s.validee ? bilanHtml(s) : enCours(s) ? `<p class="en-cours"><i></i>Séance en cours<span>depuis ${heure(s.debut)}</span></p>` : choixJour(s.date)}
    <ul class="lignes" data-tri="seance">${s.exos.map((l) => ligneHtml(l, s)).join("")}</ul>
    <button class="ajouter" data-a="ajouterExos">${icone("plus")} Ajouter ${n ? "un exercice" : "des exercices"}</button>
    ${suggestionType(s)}${futur ? suiteSerie(s) : ""}
    ${s.brouillon && !s.serie ? `<label class="inter toutes-semaines"><span><b>Tous les ${lireDate(s.date).toLocaleDateString("fr-FR", { weekday: "long" })}s</b><small>La même séance chaque semaine</small></span><input type="checkbox" role="switch" data-s="repeter" ${s.repete ? "checked" : ""}></label>` : ""}
    ${!n || s.validee ? "" : s.brouillon ? `<div class="pied"><button class="grand" data-a="prevoir">Prévoir pour ${jourEntier(s.date)}</button></div>` : futur ? `<div class="pied"><button class="grand creux" data-a="avancer">La faire aujourd'hui</button></div>`
      : s.date === aujourdhui() && !s.debut ? `<div class="pied"><button class="grand doux" data-a="valider">Déjà faite</button><button class="grand" data-a="commencer">C'est parti</button></div>`
      : `<div class="pied"><button class="grand" data-a="valider">Valider ma séance <span class="gain-bouton" id="gain">+${gainPrevu(s)}${banane()}</span></button></div>`}`;
};
/* À la salle, il lance sa séance, puis il la valide quand il a fini. S'il la note après coup, « Déjà faite » suffit. */
const enCours = (s) => !s.validee && s.debut && s.date === aujourdhui();
const heure = (t) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
ACTIONS.commencer = async () => {
  const s = seanceCourante();
  s.debut = Date.now();
  navigator.vibrate?.(20);
  await garder("seances", s);
  dessiner(); scrollTo(0, 0);
  dire("Bonne séance. Valide-la quand t'as fini.", async () => { delete s.debut; await garder("seances", s); });
};
const tete = (titre, sous, droite = "") => `<header class="tete"><button class="rond" data-a="retour" aria-label="Retour">${icone("retour")}</button><div><h1>${net(titre)}</h1>${sous ? `<p>${sous}</p>` : ""}</div>${droite}</header>`;
const poidsCourt = (kg) => kg < 1000 ? `${nombre(Math.round(kg))} kg` : `${nombre(Math.round(kg / 100) / 10)} t`;
function bilanHtml(s) {
  const { battus } = relireRecords(toutesSeances(), D.exos), kg = kilosDe(s);
  return `<section class="carte bilan"><div><b>+${bananesDe(s, battus)} ${banane()}</b><p>${[pluriel(lignesFaites(s).length, "exercice"), kg && `${poidsCourt(kg)} soulevés`].filter(Boolean).join("<br>")}</p></div>${corpsHtml(repartition([s], D.exos).muscles)}</section>`;
}

/* À droite, le chiffre qui compte pour cet exercice. Dessous, le reste. */
function chiffresLigne(v, mesure) {
  if (mesure === "cardio") return [v.minutes != null ? `${nombre(v.minutes)} min` : "", ""];
  if (mesure === "temps") return [v.secondes != null ? `${nombre(v.secondes)} s` : "", v.series ? pluriel(v.series, "série") : ""];
  const sous = v.series && v.reps ? `${v.series} × ${v.reps}` : "";
  return [chargeDe(v) ? `${nombre(chargeDe(v))} kg` : "", sous];
}
function ligneHtml(l, s) {
  const e = exo(l.exo), v = valeurs(l, toutesSeances()), ouverte = ligneOuverte === l.k, [gros, sous] = chiffresLigne(v, e.mesure), p = !s.validee && palierDe(l.exo, toutesSeances().filter((x) => x.id !== s.id), D.exos, s.date), tente = p && v.charge === p.y && p.vers;
  return `<li class="ligne ${ouverte ? "ouverte" : ""}" data-k="${l.k}">
    <button class="rang" data-a="deplier" aria-expanded="${ouverte}">${vignetteHtml(musclesDe([l.exo]), true)}<span class="corps"><b>${net(e.nom)}</b><span class="perf">${sous || net(nomsMuscles(e.principaux))}${tente ? `<em>essaie ${nombre(tente)} kg</em>` : ""}</span></span><strong class="poids-ligne">${gros || (e.mesure === "corps" ? "" : `<i>${e.mesure === "charge" ? "kg" : "durée"}</i>`)}</strong></button>
    ${ouverte ? detailLigne(l, e, v, s) : ""}</li>`;
}
const recordAilleurs = (s, id) => relireRecords(toutesSeances().filter((x) => x.id !== s.id), D.exos).meilleurs[id];
const depasse = (v, rec) => { const c = chargeDe(v); return !!(c && rec && c > rec.charge); };
function detailLigne(l, e, v, s) {
  const passe = toutesSeances().filter((x) => x.id !== s.id && x.date <= s.date), pts = courbeDe(l.exo, passe, D.exos), palier = s.validee ? null : palierDe(l.exo, passe, D.exos, s.date);
  const places = s.validee ? [] : remplacants(l.exo, passe, D.exos, exosDe(s));
  return `<div class="detail">${pts.length ? `<button class="dernieres" data-a="aller" data-v="exo-${net(l.exo)}"><span>${dernieresFois(pts, e.mesure)}</span>${icone("suivant")}</button>` : ""}
    ${palier ? `<button class="palier" data-a="palier" data-de="${palier.y}" data-v="${palier.vers}" ${v.charge === palier.y ? "" : "hidden"}>Passer à ${nombre(palier.vers)} kg</button>` : ""}
    <div class="compteurs">${MESURES[e.mesure].champs.map((c) => compteur(c, v[c], CHAMPS[c].defaut, l.k)).join("")}</div>
    <p class="alerte-record" ${depasse(v, recordAilleurs(s, l.exo)) ? "" : "hidden"}>${icone("coupe")} Plus lourd que jamais : +${BANANES_RECORD} bananes</p>
    ${places.length ? `<div class="places"><p>Machine prise ? Remplace par</p>${places.map((x) => { const m = memoire(x.id, passe); return `<button data-a="echanger" data-v="${net(x.id)}"><b>${net(x.nom)}</b><small>${m ? chiffresLigne(m, x.mesure).find(Boolean) || "Déjà fait" : "Pas encore fait"}</small></button>`; }).join("")}</div>` : ""}
    <div class="deux"><button class="lien" data-a="remplacer">${icone("echanger")} ${places.length ? "Un autre exercice" : "Remplacer"}</button><button class="lien" data-a="retirer">${icone("corbeille")} Retirer</button></div></div>`;
}
/* Ses dernières fois en une ligne : « 70 kg les trois dernières fois », ou « 65 kg, 67,5 kg puis 70 kg » */
function dernieresFois(pts, mesure) {
  const u = SUIVI[mesure][1], d = pts.slice(-3).map((p) => nombre(p.y)), n = d.length, unite = mesure === "corps" && pts.at(-1).y < 2 ? "répétition" : u;
  if (n === 1) return `<b>${d[0]} ${unite}</b> la dernière fois`;
  if (d.every((x) => x === d[0])) return `<b>${d[0]} ${unite}</b> les ${EN_LETTRES[n]} dernières fois`;
  return `Dernières fois : ${d.slice(0, -1).map((x) => `${x} ${u}`).join(", ")} puis <b>${d.at(-1)} ${unite}</b>`;
}
ACTIONS.palier = (b) => reglerLigne(b.closest("[data-k]").dataset.k, "charge", +b.dataset.v);
/* Fige sur la ligne ce qui est affiché, pour que l'historique ne bouge plus ensuite */
function figer(l, completer) {
  const champs = MESURES[exo(l.exo).mesure].champs, v = valeurs(l, toutesSeances());
  if (!aDesValeurs(v) && !completer) return;
  for (const c of champs) l[c] = v[c] ?? CHAMPS[c].defaut;
}
/* Amène un élément dans la partie libre de l'écran, entre le haut et la barre du bas */
function montrer(el) {
  if (!el) return;
  const r = el.getBoundingClientRect(), bas = innerHeight - ($(".pied")?.offsetHeight || 0) - 16, haut = 76;
  const dy = r.bottom > bas ? Math.min(r.bottom - bas, r.top - haut) : r.top < haut ? r.top - haut : 0;
  if (dy) scrollBy({ top: dy, behavior: calme.matches ? "auto" : "smooth" });
}


ACTIONS.deplier = (b) => {
  const k = b.closest("[data-k]").dataset.k;
  ligneOuverte = ligneOuverte === k ? null : k;
  dessiner();
  $(`[data-k="${k}"] .rang`)?.focus({ preventScroll: true });
  if (ligneOuverte) montrer($(`[data-k="${k}"]`));
};
ACTIONS.retirer = (b) => {
  const [s, l] = ligneDe(b.closest("[data-k]").dataset.k), avant = s.exos;
  s.exos = s.exos.filter((x) => x !== l);
  garder("seances", s);
  dessiner();
  dire(`${exo(l.exo).nom} retiré.`, () => { s.exos = avant; garder("seances", s); });
};
/* Machine prise : on propose les autres exercices du même muscle */
ACTIONS.remplacer = async (b) => {
  const [s, l] = ligneDe(b.closest("[data-k]").dataset.k);
  const r = await choisirExos({ deja: s.exos.map((x) => x.exo), un: true, groupe: groupeDe(exo(l.exo)), titre: "Remplacer par" });
  if (r?.ids.length) mettreALaPlace(s, l, r.ids[0]);
};
ACTIONS.echanger = (b) => { const [s, l] = ligneDe(b.closest("[data-k]").dataset.k); mettreALaPlace(s, l, b.dataset.v); };
async function mettreALaPlace(s, l, id) {
  const n = ligneAjoutee(s, id), ancien = l.exo;
  s.exos[s.exos.indexOf(l)] = n; ligneOuverte = null;
  await garder("seances", s);
  dessiner();
  dire(`${exo(n.exo).nom} à la place de ${exo(ancien).nom}.`, () => { s.exos[s.exos.indexOf(n)] = l; garder("seances", s); });
}
/* Dans une séance déjà validée, un exercice ajouté compte tout de suite */
function ligneAjoutee(s, id, chiffres) { const l = nouvelleLigne(id, chiffres); if (s.validee) { figer(l); l.fait = true; } return l; }
ACTIONS.ajouterExos = async () => {
  const s = seanceCourante(), r = await choisirExos({ deja: s.exos.map((l) => l.exo) });
  if (!r) return;
  s.exos.push(...r.ids.map((id) => ligneAjoutee(s, id, r.chiffres[id])));
  await garder("seances", s);
  dessiner();
};
TRIS.seance = (ordre) => { const s = seanceCourante(); s.exos = ranger(s.exos, ordre); garder("seances", s); dessiner(); };

const menu = (titre, html) => ouvrirFeuille(() => `${enteteFeuille(titre)}<div class="menu">${html}</div>`, { titre });
ACTIONS.menuSeance = () => {
  const s = seanceCourante();
  menu(nomSeance(s, D.exos), `
    ${s.validee ? `<label>${icone("calendrier")} Changer la date<input type="date" data-s="dateSeance" value="${s.date}" max="${aujourdhui()}"></label>` : ""}
    <button data-a="renommer">${icone("crayon")} Lui donner un nom</button>
    ${s.exos.length ? `<button data-a="refaire">${icone("copier")} La refaire un autre jour</button>` : ""}
    ${s.validee ? `<button data-a="rouvrir">${icone("retour")} Annuler la validation</button>` : ""}
    <button class="danger" data-a="supprimerSeance">${icone("corbeille")} Supprimer cette séance</button>`);
};
ACTIONS.rouvrir = async () => { const s = seanceCourante(); s.validee = false; for (const l of s.exos) l.fait = false; await garder("seances", s); await fermerFeuille(); dessiner(); };
ACTIONS.refaire = async () => { const s = seanceCourante(); await fermerFeuille(); ouvrirSeance({ nom: s.nom, type: s.type, exos: s.exos.map((l) => l.exo) }, plusJours(aujourdhui(), 1)); };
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
  if (s.validee && v > aujourdhui()) { i.value = avant; return dire("Celle-là tu l'as déjà faite, tu peux pas la mettre dans le futur."); }
  s.date = v;
  await garder("seances", s);
  if (feuilles.length) await fermerFeuille();
  dessiner();
  dire(`Séance déplacée : ${quand(v).toLowerCase()}.`, () => garder("seances", Object.assign(s, { date: avant })));
};
ACTIONS.renommer = async () => {
  const s = seanceCourante();
  if (feuilles.length) await fermerFeuille();
  const nom = await demanderNom("Nom de la séance", s.nom, "Vide, elle prend le nom des muscles");
  if (nom == null) return;
  s.nom = nom;
  await garder("seances", s);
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
  garder("seances", s);
  const li = $(`[data-k="${k}"]`), e = exo(l.exo), [gros, sous] = chiffresLigne(l, e.mesure);
  for (const i of li.querySelectorAll("input[data-champ]")) if (!(depuisClavier && i.dataset.champ === champ)) i.value = l[i.dataset.champ] != null ? nombre(l[i.dataset.champ]) : "";
  $(".perf", li).textContent = sous || nomsMuscles(e.principaux);
  $(".poids-ligne", li).innerHTML = gros || (e.mesure === "corps" ? "" : "<i>kg</i>");
  const palier = $(".palier", li);
  if (palier) palier.hidden = l.charge !== +palier.dataset.de;
  $(".alerte-record", li).hidden = !depasse(l, recordAilleurs(s, l.exo));
  if ($("#gain")) $("#gain").innerHTML = `+${gainPrevu(s)}${banane()}`;
}
const lireLigne = (k, champ) => { const [, l] = ligneDe(k); return l && valeurs(l, toutesSeances())[champ]; };

ACTIONS.valider = () => validerSeance(seanceCourante());
async function validerSeance(s) {
  const avant = gagnees();
  for (const l of s.exos) { figer(l); l.fait = true; }
  s.validee = true; ligneOuverte = null;
  navigator.vibrate?.(30);
  await garder("seances", s);
  dessiner();
  const { battus } = relireRecords(toutesSeances(), D.exos);
  feter(s, battus.filter((r) => r.seance === s.id), bananesDe(s, battus), avant);
}
function feter(s, records, gain, avant) {
  const g = gradeDe(avant + gain), monte = g.rang > gradeDe(avant).rang, n = lignesFaites(s).length;
  const pluie = calme.matches ? "" : Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;animation-delay:${(i * .13) % 1.1}s;--t:${(i * 83) % 360}deg">${banane()}</i>`).join("");
  const phrase = piocher(TEXTES.chimpanze[records.length ? "record" : "valide"]);
  crier(records.length ? "gorille" : auHasard(["chimpanze", "chimpanze", "court"]));
  ouvrirFeuille(() => `<div class="fete"><div class="pluie" aria-hidden="true">${pluie}</div>
    <h2>${net(phrase)}</h2>
    <section class="carte gagne"><div id="chimp-fete" class="scene-chimp"><img src="images/chimp-allonge.webp" alt=""></div><p class="gain">+${gain} ${banane()}</p>
    <p class="explique">${pluriel(n, "exercice")}, ${n * BANANES_EXO} bananes${records.length ? `, et ${records.length * BANANES_RECORD} de plus pour ${records.length > 1 ? "tes records" : "ton record"}` : ""}.</p></section>
    ${records.map((r) => `<p class="record">${icone("coupe")}<span><b>${net(exo(r.exo).nom)} : ${nombre(r.charge)} kg</b>Avant, c'était ${nombre(r.avant)} kg</span></p>`).join("")}
    ${monte ? `<p class="record">${banane()}<span><b>Tu montes en grade</b>Te voilà « ${net(g.nom)} »</span></p>` : ""}
    <section class="carte bilan"><div><h2>Travaillé</h2><p>${topMuscles(repartition([s], D.exos).muscles, 3).map(([m]) => MUSCLES[m].nom).join("<br>") || "Cardio"}</p></div>${corpsHtml(repartition([s], D.exos).muscles)}</section>
    <div class="espace"></div>
    <button class="grand" data-a="finFete">Terminer</button></div>`, { pleine: true, titre: "Séance validée" });
  /* Le chimpanzé mange une des bananes qu'il vient de gagner */
  chimp.installer("banane");
}
ACTIONS.finFete = async () => { await fermerFeuille(); aller("accueil", true); };

/* Lien entre une séance et la séance enregistrée dont elle vient. Ses changements restent dans la séance du jour,
   sauf s'il demande à les garder pour les prochaines fois. */
const exosDe = (s) => [...new Set(s.exos.map((l) => l.exo))];
function suggestionType(s) {
  const t = D.types.get(s.type), ids = exosDe(s);
  if (!t) return ids.length >= 2 ? `<button class="garder-seance" data-a="garderType">${icone("etoile")}<span><b>Enregistrer cette séance</b><small>Tu la retrouveras en touchant le +</small></span>${icone("suivant")}</button>` : "";
  return ids.length && t.exos.join() !== ids.join() ? `<button class="lien" data-a="majType">${icone("copier")} Garder ces changements dans « ${net(t.nom)} »</button>` : "";
}
ACTIONS.majType = async () => {
  const s = seanceCourante(), t = D.types.get(s.type);
  await garder("types", { ...t, exos: exosDe(s) });
  dessiner();
  dire(`« ${t.nom} » sera comme ça les prochaines fois.`, () => garder("types", t));
};
ACTIONS.garderType = async () => {
  const s = seanceCourante(), nom = await demanderNom("Comment tu l'appelles ?", s.nom, nomSeance(s, D.exos));
  if (nom == null) return;
  const t = { id: nouvelId(), nom: nom || nomSeance(s, D.exos), exos: exosDe(s) };
  s.type = t.id; s.nom = t.nom;
  await ecrire([["types", "put", t], ["seances", "put", s]]);
  dessiner();
  dire(`« ${t.nom} » est dans tes séances.`);
};
