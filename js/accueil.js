/* L'accueil : le chimpanzé dans son décor, la semaine, la séance du jour, puis ce que disent ses données. */
let semaineVue = null, jourVu = null, motVu = 0;
const JOURS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];
const jourMois = (d) => d.slice(8) + "/" + d.slice(5, 7);
const seancesDe = (d) => toutesSeances().filter((s) => s.date === d && s.exos.length).sort(parOrdre);
const etatSeance = (s) => estFaite(s) ? "fait" : s.date < aujourdhui() ? "rate" : "prevu";

/* Tout tient sur un écran : le chimpanzé sur le bandeau, la semaine, le conseil de l'orang-outan, puis les muscles du gorille */
ECRANS.accueil = () => {
  const j = aujourdhui(), d = lireDate(j);
  semaineVue ??= lundiDe(j); jourVu ??= j;
  return `<div class="decor" aria-hidden="true"></div>
    <header class="haut"><h1>${majuscule(d.toLocaleDateString("fr-FR", { weekday: "long" }))} ${d.getDate()}</h1><button class="rond" id="vers-reglages" data-a="aller" data-v="reglages" aria-label="Paramètres">${icone("reglages")}</button><button id="compte" data-a="mesBananes" aria-label="Mes bananes et la boutique">${banane()}<span>${nombre(solde())}</span></button></header>
    <section id="semaine"><button id="chimp" class="chimp" data-a="toucherChimp" aria-label="Le chimpanzé aux bananes"><img src="images/chimp-allonge.webp" alt=""></button><div id="semaine-dedans">${semaineHtml()}</div>
    ${D.durable ? "" : `<p class="note">Attention, rien n'est enregistré pour l'instant : ce navigateur bloque le stockage.</p>`}
    ${musclesHtml()}</section>`;
};

function semaineHtml() {
  const j = aujourdhui();
  return `<div class="sept">${JOURS.map((n, i) => {
      const d = plusJours(semaineVue, i), l = seancesDe(d), s = l.find((x) => !x.validee) || l.at(-1), e = s && etatSeance(s), noms = s ? nomCourt(s, D.exos) : [];
      const dessin = !s ? d === j ? icone("plus") : "" : e === "fait" ? banane() : e === "rate" ? "" : d === j ? icone("jouer") : icone("horloge");
      const dit = !s ? "rien" : `${nomSeance(s, D.exos)}, ${{ fait: "faite", prevu: "prévue", rate: "non faite" }[e]}`;
      return `<button class="jour ${e || ""} ${d === j ? "auj" : ""} ${noms.length > 1 ? "deux-noms" : ""}" data-a="jourVu" data-v="${d}" aria-pressed="${d === jourVu}" aria-label="${dateLongue(d)}, ${net(dit)}">${dessin}<span>${noms.map(net).join("<br>")}</span><small>${n} <b>${+d.slice(8)}</b></small>${l.length > 1 ? `<em>${l.length}</em>` : ""}</button>`;
    }).join("")}</div>
    ${jourVu === j ? conseilHtml() : `<div class="carte carte-jour"><div>${detailJour(jourVu)}</div><button class="lien" data-a="revenir">${icone("retour")} Revenir à aujourd'hui</button></div>`}`;
}

/* L'orang-outan dit quoi faire aujourd'hui. Il répond toujours à une seule question, avec un seul bouton :
   la séance d'hier restée en suspens, celle du jour, ou celle qu'il n'a pas faite depuis le plus longtemps. */
function conseil() {
  const j = aujourdhui(), hier = seancesDe(plusJours(j, -1)).find((s) => !s.validee && s.id !== reglage("pasFaite", "")), l = seancesDe(j), s = l.find((x) => !x.validee);
  if (s?.debut) return { sur: "En cours", titre: nomSeance(s, D.exos), exos: exosDe(s), texte: piocherDuJour(TEXTES.orang.enCours), bouton: `<button class="grand" data-a="aller" data-v="seance-${s.id}">Reprendre</button>` };
  if (hier) return { sur: "Hier", titre: nomSeance(hier, D.exos), exos: exosDe(hier), texte: "Tu l'as faite finalement, ou t'as eu la flemme ?", bouton: `<button class="grand" data-a="validerOubliee" data-v="${hier.id}">Oui, +${gainPrevu(hier)} ${banane()}</button><button class="grand doux" data-a="pasFaite" data-v="${hier.id}">Non</button>` };
  if (s) return { sur: "Aujourd'hui", titre: nomSeance(s, D.exos), exos: exosDe(s), texte: conseilSeance(s), bouton: `<button class="grand" data-a="aller" data-v="seance-${s.id}">On y va</button>` };
  const fini = l.at(-1);
  if (fini) return { sur: "C'est fait", titre: nomSeance(fini, D.exos), fini, texte: bravo(fini), bouton: `<button class="grand doux" data-a="aller" data-v="seance-${fini.id}">Revoir ma séance</button>` };
  const choix = modeles().map((m, i) => ({ ...m, i, n: m.quand ? joursEntre(m.quand, j) : 999 })).sort((a, b) => b.n - a.n)[0];
  if (!choix) return { sur: "Aujourd'hui", titre: "On commence ?", texte: "Choisis les exercices que tu fais d'habitude, je me débrouille avec ça.", bouton: `<button class="grand" data-a="preparer">Ma première séance</button>` };
  if (choix.n < 2) return { sur: "Aujourd'hui", titre: "Repos ou séance ?", texte: "T'as déjà bien bossé hier, donc aujourd'hui c'est comme tu le sens.", bouton: `<button class="grand" data-a="preparer">Nouvelle séance</button>` };
  return { sur: "", titre: choix.titre, exos: choix.exos, texte: choix.n === 999 ? "Tu l'as enregistrée mais tu l'as jamais faite, ce serait l'occasion." : piocherDuJour(TEXTES.orang[choix.n >= 9 ? "longtemps" : "conseil"]).replace("{temps}", duree(choix.n)), bouton: `<button class="grand" data-a="refaireAujourdhui" data-v="${choix.i}">On y va</button><button class="grand doux" data-a="preparer">Autre</button>` };
}
const conseilSeance = (s) => exosDe(s).some((id) => palierDe(id, toutesSeances(), D.exos, s.date)) ? "T'es prêt à monter un peu, je t'ai mis en vert ce que tu peux tenter." : "Je t'ai ressorti tes poids de la dernière fois, essaie de faire au moins pareil.";
/* Ce qu'il va soulever : son dernier poids, et en vert le suivant quand il est prêt */
function programmeHtml({ exos = [], fini }) {
  const { battus } = relireRecords(toutesSeances(), D.exos), j = aujourdhui();
  const lignes = fini ? lignesFaites(fini).map((l) => ({ id: l.exo, v: l, record: battus.some((b) => b.seance === fini.id && b.exo === l.exo) })) : exos.map((id) => ({ id, v: memoire(id, toutesSeances()) || {}, palier: palierDe(id, toutesSeances(), D.exos, j) }));
  return lignes.length ? `<ul>${lignes.sort((a, b) => !!(b.palier || b.record) - !!(a.palier || a.record)).slice(0, 4).map(({ id, v, palier, record }) => `<li><span>${net(exo(id).nom)}</span>${palier ? `<i>${nombre(palier.y)}</i><b class="tente">${nombre(palier.vers)} kg</b>` : `<b>${record ? icone("coupe") : ""}${chiffresLigne(v, exo(id).mesure).find(Boolean) || ""}</b>`}</li>`).join("")}</ul>` : "";
}
/* Une phrase qui ne change pas dans la journée */
const piocherDuJour = (l) => l[Math.abs(joursEntre("2026-12-26", aujourdhui())) % l.length];
const duree = (n) => n < 7 ? `${EN_LETTRES[n]} jours` : n < 12 ? "une semaine" : n < 60 ? `${EN_LETTRES[Math.round(n / 7)] || Math.round(n / 7)} semaines` : `${EN_LETTRES[Math.round(n / 30)] || Math.round(n / 30)} mois`;
function bravo(s) {
  const { battus } = relireRecords(toutesSeances(), D.exos), r = battus.find((x) => x.seance === s.id), kg = kilosDe(s);
  return r ? `T'as battu ton record en ${minuscule(exo(r.exo).nom)} avec ${nombre(r.charge)} kg, là je dis respect.` : kg ? `T'as soulevé ${poidsCourt(kg)} aujourd'hui, maintenant va manger.` : "T'as bien bossé, maintenant va manger.";
}
/* Quand on le touche, il raconte autre chose : ce qu'il lit dans les données, puis une anecdote */
function conseilHtml() {
  const c = conseil(), l = [null, ...lectures(toutesSeances(), D.exos, aujourdhui()), { titre: "Le savais-tu ?", texte: anecdote() }], m = l[motVu % l.length], n = c.fini ? lignesFaites(c.fini).length : c.exos?.length;
  return `<section id="sage"><button class="accoude" data-a="motSuivant" aria-label="L'orang-outan, touche-le pour qu'il te dise autre chose">${vivant("orang")}<span class="dit" aria-live="polite">${m ? `<b>${net(m.titre)}</b> ` : ""}${net(m ? m.texte : c.texte)}</span></button>
    <div class="carte programme"><h2>${net(c.titre)}<small>${[c.sur, n && !c.sur ? pluriel(n, "exercice") : ""].filter(Boolean).join("")}</small></h2>${programmeHtml(c)}<div class="suite-sage">${c.bouton}</div></div></section>`;
}
ACTIONS.motSuivant = () => { motVu++; majSemaine(); };
ACTIONS.pasFaite = (b) => { regler1("pasFaite", b.dataset.v); majSemaine(); };
ACTIONS.refaireAujourdhui = (b) => ouvrirSeance(modeles()[b.dataset.v], aujourdhui());
function detailJour(d) {
  const l = seancesDe(d), j = aujourdhui(), { battus } = relireRecords(toutesSeances(), D.exos);
  if (!l.length) return `<button class="detail-jour" data-a="preparer" data-v="${d}"><span><b>${quand(d)}</b><i>${d < j ? "Tu t'es entraîné ? Ajoute ta séance." : toutesSeances().length ? "Touche ici pour ajouter une séance." : "Touche ici pour ta première séance."}</i></span>${icone("plus")}</button>`;
  return l.map((s) => {
    const e = etatSeance(s), records = battus.filter((r) => r.seance === s.id), gain = bananesDe(s, battus);
    const texte = records.length ? `Record : ${exo(records[0].exo).nom}, ${nombre(records[0].charge)} kg` : (e === "fait" ? lignesFaites(s) : s.exos).map((x) => exo(x.exo).nom).join(", ");
    return `<button class="detail-jour" data-a="aller" data-v="seance-${s.id}"><span><b>${quand(d)}, ${net(nomSeance(s, D.exos))}</b><i>${e === "rate" ? "Pas faite, tu peux la déplacer." : net(texte)}</i></span>${gain ? `<em>+${gain}${banane()}</em>` : icone("suivant")}</button>`;
  }).join("");
}
const majSemaine = () => { $("#semaine-dedans").innerHTML = semaineHtml(); ajuster(); };
/* L'accueil ne défile jamais : tant que ça dépasse, on resserre d'un cran */
function ajuster() {
  const s = $("#semaine"), page = document.documentElement;
  if (!s) return;
  for (let n = 0; n <= 6; n++) { s.dataset.serre = n; if (page.scrollHeight <= innerHeight) return; }
}
addEventListener("resize", ajuster);
document.fonts?.ready.then(ajuster);
/* On change de semaine en glissant le doigt sur les jours */
function changerSemaine(sens) {
  semaineVue = plusJours(semaineVue, 7 * sens);
  const j = aujourdhui();
  jourVu = lundiDe(j) === semaineVue ? j : JOURS.map((_, i) => plusJours(semaineVue, i)).find((d) => seancesDe(d).length) || semaineVue;
  majSemaine();
  if (!calme.matches) $(".sept").animate([{ transform: `translateX(${sens * 40}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2, .8, .2, 1)" });
}
let doigt = null;
addEventListener("touchstart", (e) => { const t = e.touches[0]; doigt = e.touches.length === 1 && e.target.closest?.(".sept") ? [t.clientX, t.clientY] : null; }, { passive: true });
addEventListener("touchend", (e) => {
  if (!doigt) return;
  const t = e.changedTouches[0], x = t.clientX - doigt[0], y = t.clientY - doigt[1];
  doigt = null;
  if (Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(y)) changerSemaine(x < 0 ? 1 : -1);
});
ACTIONS.revenir = () => { motVu = 0; semaineVue = lundiDe(aujourdhui()); jourVu = aujourdhui(); majSemaine(); };
ACTIONS.jourVu = (b) => { jourVu = b.dataset.v; motVu = 0; majSemaine(); $(`[data-a=jourVu][data-v="${jourVu}"]`).focus({ preventScroll: true }); };

ACTIONS.validerOubliee = (b) => validerSeance(D.seances.get(b.dataset.v));

/* Le petit gorille : ce qu'il a travaillé sur les 7 derniers jours. Ça avance chaque jour, sans repartir de zéro le lundi. */
function musclesHtml() {
  const { muscles, groupes } = repartition(toutesSeances().filter((s) => estFaite(s) && s.date > plusJours(aujourdhui(), -7)), D.exos);
  const tops = GROUPES.filter((g) => groupes[g.id] && Object.keys(g.muscles || {}).length).sort((a, b) => groupes[b.id] - groupes[a.id]).slice(0, 3), max = groupes[tops[0]?.id];
  return `<button class="carte" id="muscles7" data-a="muscles7"><span class="tops7"><small>Tes 7 derniers jours</small>${tops.map((g) => `<span style="--part:${Math.round(20 + 50 * groupes[g.id] / max)}%"><b>${g.court || g.nom}</b><i><u style="width:${Math.max(12, groupes[g.id] / max * 100)}%"></u></i></span>`).join("") || `<b>Au repos</b><small>Tes muscles se colorent ici après ta séance.</small>`}</span>${corpsHtml(muscles)}</button>`;
}
ACTIONS.muscles7 = () => { periode = "semaine"; regler1("semaineStats", "glissante"); aller("stats"); };

function lancerBanane() {
  if (calme.matches) return;
  const a = $("#chimp").getBoundingClientRect(), b = $("#compte").getBoundingClientRect(), v = document.createElement("img");
  v.src = "images/banane.webp"; v.className = "vol"; v.style.left = a.left + a.width * .62 + "px"; v.style.top = a.top + a.height * .5 + "px";
  document.body.append(v);
  const x = b.left - a.left - a.width * .62 + 4, y = b.top - a.top - a.height * .5 + 4;
  v.animate([{ transform: "none" }, { transform: `translate(${x * .5}px,${y - 44}px) rotate(200deg)`, offset: .5 }, { transform: `translate(${x}px,${y}px) rotate(360deg)` }], { duration: 650, easing: "ease-in-out" }).onfinish = () => { v.remove(); $("#compte")?.animate([{ transform: "none" }, { transform: "scale(1.14)" }, { transform: "none" }], 350); };
}
