/* L'accueil : le chimpanzé dans son décor, la semaine, la séance du jour, puis ce que disent ses données. */
let semaineVue = null, jourVu = null, motVu = 0;
const JOURS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];
const jourMois = (d) => d.slice(8) + "/" + d.slice(5, 7);
const seancesDe = (d) => toutesSeances().filter((s) => s.date === d && s.exos.length).sort(parOrdre);
const etatSeance = (s) => estFaite(s) ? "fait" : s.date < aujourdhui() ? "rate" : "prevu";

ECRANS.accueil = () => {
  const j = aujourdhui(), jour = lireDate(j).toLocaleDateString("fr-FR", { weekday: "long" });
  semaineVue ??= lundiDe(j); jourVu ??= j;
  return `<div class="decor" aria-hidden="true"></div>
    <header class="haut"><h1><span>${majuscule(jour)}</span> <b>${+j.slice(8)}</b></h1><button class="rond" id="vers-reglages" data-a="aller" data-v="reglages" aria-label="Paramètres">${icone("reglages")}</button><button id="compte" data-a="mesBananes" aria-label="Mes bananes et la boutique">${banane()}<span>${nombre(solde())}</span></button></header>
    <section id="semaine"><button id="chimp" class="${vexe() ? "vexe" : ""}" data-a="toucherChimp" aria-label="Le chimpanzé aux bananes"><img src="images/chimp-allonge.webp" alt=""></button><div id="semaine-dedans">${semaineHtml()}</div>
    ${D.durable ? "" : `<p class="note">Attention, rien n'est enregistré pour l'instant : ce navigateur bloque le stockage.</p>`}
    ${rappelHtml()}
    <div class="duo">${musclesHtml()}<button class="carte" id="sage" data-a="motSuivant">${sageHtml()}</button></div>
    ${recordHtml()}
    <p class="anecdote"><b>Le savais-tu ?</b> ${net(anecdote())}</p></section>`;
};

/* « 1 séance sur 4 » : celles qui sont faites, sur toutes celles de la semaine. Une séance manquée ne compte pas. */
function bilanSemaine() {
  const l = JOURS.flatMap((_, i) => seancesDe(plusJours(semaineVue, i))), faites = l.filter(estFaite).length, total = l.filter((s) => etatSeance(s) !== "rate").length;
  return total > faites ? `${pluriel(faites, "séance")} sur ${total}` : pluriel(faites, "séance");
}
function semaineHtml() {
  const j = aujourdhui(), cette = semaineVue === lundiDe(j);
  return `<div class="nav-semaine"><span><h2>${bilanSemaine()}</h2>${cette ? `<small>cette semaine</small>` : `<small>du ${jourMois(semaineVue)} au ${jourMois(plusJours(semaineVue, 6))}</small>`}</span>
      <button class="rond" data-a="semaine" data-v="-7" aria-label="Semaine d'avant">${icone("retour")}</button><button class="rond" data-a="semaine" data-v="7" aria-label="Semaine d'après">${icone("suivant")}</button></div>
    <div class="sept">${JOURS.map((n, i) => {
      const d = plusJours(semaineVue, i), l = seancesDe(d), s = l.find((x) => !x.validee) || l.at(-1), e = s && etatSeance(s), noms = s ? nomCourt(s, D.exos) : [];
      const dessin = !s ? d === j ? icone("plus") : "" : e === "fait" ? banane() : e === "rate" ? "" : d === j ? icone("jouer") : icone("horloge");
      const dit = !s ? "rien" : `${nomSeance(s, D.exos)}, ${{ fait: "faite", prevu: "prévue", rate: "non faite" }[e]}`;
      return `<button class="${d === j ? "auj" : ""}" data-a="jourVu" data-v="${d}" aria-pressed="${d === jourVu}" aria-label="${dateLongue(d)}, ${net(dit)}"><small>${n} <b>${+d.slice(8)}</b></small><span class="jour ${e || ""} ${noms.length > 1 ? "deux-noms" : ""}">${dessin}<span>${noms.map(net).join("<br>")}</span>${l.length > 1 ? `<em>${l.length}</em>` : ""}</span></button>`;
    }).join("")}</div>
    ${cette ? "" : `<button class="lien" data-a="revenir">Revenir à aujourd'hui</button>`}
    ${jourVu === j ? aujourdhuiHtml() : `<div class="carte carte-jour">${detailJour(jourVu)}</div>`}`;
}
/* Aujourd'hui : la séance qui attend, celle qui est faite, ou ses séances habituelles à refaire d'un geste */
function aujourdhuiHtml() {
  const l = seancesDe(aujourdhui()), s = l.find((x) => !x.validee), choix = modeles().slice(0, 3);
  if (s) return `<section class="carte carte-go"><button data-a="aller" data-v="seance-${s.id}">${vignetteHtml(musclesDe(exosDe(s)))}<span><small>Aujourd'hui</small><b>${net(nomSeance(s, D.exos))}</b></span></button><button class="grand" data-a="aller" data-v="seance-${s.id}">C'est parti</button></section>`;
  if (l.length) return `<div class="carte carte-jour">${detailJour(aujourdhui())}</div>`;
  if (!choix.length) return `<button class="grand premiere" data-a="preparer">Créer ma première séance</button>`;
  return `<section class="carte carte-quoi"><h2>Tu fais quoi aujourd'hui ?</h2><div>${choix.map((m, i) => `<button data-a="refaireAujourdhui" data-v="${i}"><span>${net(m.titre)}</span></button>`).join("")}<button class="plus" data-a="preparer" aria-label="Choisir autre chose">${icone("plus")}</button></div></section>`;
}
ACTIONS.refaireAujourdhui = (b) => ouvrirSeance(modeles()[b.dataset.v], aujourdhui());
function detailJour(d) {
  const l = seancesDe(d), j = aujourdhui(), { battus } = relireRecords(toutesSeances(), D.exos), gagnes = parisGagnes(toutesSeances(), D.exos, j);
  if (!l.length) return `<button class="detail-jour" data-a="preparer" data-v="${d}"><span><b>${quand(d)}</b><i>${d < j ? "Tu t'es entraîné ? Ajoute ta séance." : toutesSeances().length ? "Touche ici pour ajouter une séance." : "Touche ici pour ta première séance."}</i></span>${icone("plus")}</button>`;
  return l.map((s) => {
    const e = etatSeance(s), records = battus.filter((r) => r.seance === s.id), gain = bananesDe(s, battus) + (gagnes.has(s.id) ? BANANES_PARI : 0);
    const texte = records.length ? `Record : ${exo(records[0].exo).nom}, ${nombre(records[0].charge)} kg` : (e === "fait" ? lignesFaites(s) : s.exos).map((x) => exo(x.exo).nom).join(", ");
    return `<button class="detail-jour" data-a="aller" data-v="seance-${s.id}"><span><b>${quand(d)}, ${net(nomSeance(s, D.exos))}</b><i>${e === "rate" ? "Pas faite, tu peux la déplacer." : net(texte)}</i></span>${gain ? `<em>+${gain}${banane()}</em>` : icone("suivant")}</button>`;
  }).join("");
}
const majSemaine = () => { $("#semaine-dedans").innerHTML = semaineHtml(); };
ACTIONS.semaine = (b) => {
  const sens = b.dataset.v; semaineVue = plusJours(semaineVue, +sens);
  const j = aujourdhui();
  jourVu = lundiDe(j) === semaineVue ? j : JOURS.map((_, i) => plusJours(semaineVue, i)).find((d) => seancesDe(d).length) || semaineVue;
  majSemaine();
  $(`[data-a=semaine][data-v="${sens}"]`).focus({ preventScroll: true });
};
ACTIONS.revenir = () => { semaineVue = lundiDe(aujourdhui()); jourVu = aujourdhui(); majSemaine(); };
ACTIONS.jourVu = (b) => { jourVu = b.dataset.v; majSemaine(); $(`[data-a=jourVu][data-v="${jourVu}"]`).focus({ preventScroll: true }); };

/* Une séance prévue hier et pas validée : il l'a peut-être faite. Un geste suffit, et la question ne revient pas. */
function rappelHtml() {
  const s = seancesDe(plusJours(aujourdhui(), -1)).find((x) => !x.validee);
  return s ? `<section class="carte rappel"><button data-a="aller" data-v="seance-${s.id}"><b>${net(nomSeance(s, D.exos))}, hier</b><small>Tu l'as faite ?</small></button><button class="puce plein" data-a="validerOubliee" data-v="${s.id}">Oui, +${gainPrevu(s)} ${banane()}</button></section>` : "";
}
ACTIONS.validerOubliee = (b) => validerSeance(D.seances.get(b.dataset.v));

/* Le petit gorille : ce qu'il a travaillé sur les 7 derniers jours. Ça avance chaque jour, sans repartir de zéro le lundi. */
function musclesHtml() {
  const { muscles, groupes } = repartition(toutesSeances().filter((s) => estFaite(s) && s.date > plusJours(aujourdhui(), -7)), D.exos);
  const tops = GROUPES.filter((g) => groupes[g.id] && Object.keys(g.muscles || {}).length).sort((a, b) => groupes[b.id] - groupes[a.id]).slice(0, 3);
  return `<button class="carte" id="muscles7" data-a="muscles7"><small>7 derniers jours</small><span>${tops.map((g) => `<b>${g.court || g.nom}</b>`).join("") || "<b>Au repos</b>"}</span>${corpsHtml(muscles, { vues: ["face"] })}</button>`;
}
ACTIONS.muscles7 = () => { periode = "semaine"; regler1("semaineStats", "glissante"); aller("stats"); };

/* L'orang-outan parie contre toi, puis lit les données. Il change de sujet quand on le touche. */
function sageHtml() {
  const l = lectures(toutesSeances(), D.exos, aujourdhui()), pari = paris(toutesSeances(), D.exos, aujourdhui()).at(-1);
  if (pari?.lundi === lundiDe(aujourdhui())) l.unshift(motDuPari(pari));
  const m = l.length ? l[motVu % l.length] : { titre: "Bienvenue", texte: "Fais ta première séance et je te dirai ce que j'en pense." };
  return `<span class="dit"><b>${net(m.titre)}</b><span>${net(m.texte)}</span></span>
    ${l.length > 1 ? `<span class="pages" aria-hidden="true">${l.map((_, i) => `<i class="${i === motVu % l.length ? "ici" : ""}"></i>`).join("")}</span>` : ""}<span class="cadre-orang">${vivant("orang")}</span>`;
}
ACTIONS.motSuivant = () => { motVu++; $("#sage").innerHTML = sageHtml(); };

/* Le record à battre : celui de la séance du jour s'il y en a une, sinon celui de l'exercice qu'il fait le plus en ce moment */
function recordHtml() {
  const j = aujourdhui(), { meilleurs } = relireRecords(toutesSeances(), D.exos), prevue = seancesDe(j).find((s) => !s.validee), n = {};
  for (const s of toutesSeances()) if (estFaite(s) && joursEntre(s.date, j) <= 42) for (const l of lignesFaites(s)) n[l.exo] = (n[l.exo] || 0) + 1;
  const bon = (id) => meilleurs[id]?.charge && D.exos.has(id), id = (prevue ? exosDe(prevue).find(bon) : null) || Object.keys(n).filter(bon).sort((a, b) => n[b] - n[a])[0];
  return id ? `<button class="carte" id="record" data-a="aller" data-v="exo-${net(id)}"><span><small>Record à battre</small><b>${net(exo(id).nom)}</b><small>${BANANES_RECORD} bananes de plus si tu fais mieux</small></span><strong>${nombre(meilleurs[id].charge)} kg</strong></button>` : "";
}

function lancerBanane() {
  if (calme.matches) return;
  const a = $("#chimp").getBoundingClientRect(), b = $("#compte").getBoundingClientRect(), v = document.createElement("img");
  v.src = "images/banane.webp"; v.className = "vol"; v.style.left = a.left + a.width * .62 + "px"; v.style.top = a.top + a.height * .5 + "px";
  document.body.append(v);
  const x = b.left - a.left - a.width * .62 + 4, y = b.top - a.top - a.height * .5 + 4;
  v.animate([{ transform: "none" }, { transform: `translate(${x * .5}px,${y - 44}px) rotate(200deg)`, offset: .5 }, { transform: `translate(${x}px,${y}px) rotate(360deg)` }], { duration: 650, easing: "ease-in-out" }).onfinish = () => { v.remove(); $("#compte")?.animate([{ transform: "none" }, { transform: "scale(1.14)" }, { transform: "none" }], 350); };
}
