/* L'accueil : le chimpanzé dans son décor, la semaine, le gorille et la séance à faire, puis la question de l'orang-outan. */
let semaineVue = null, jourVu = null, partieVue = null;
const JOURS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];
const jourMois = (d) => d.slice(8) + "/" + d.slice(5, 7);
const seancesDe = (d) => toutesSeances().filter((s) => s.date === d && s.exos.length).sort(parOrdre);
const etatSeance = (s) => estFaite(s) ? "fait" : s.date < aujourdhui() ? "rate" : "prevu";

/* Tout tient sur un écran : le chimpanzé sur le bandeau, la semaine, le gorille et la séance à faire, puis la question de l'orang-outan */
ECRANS.accueil = () => {
  const j = aujourdhui(), d = lireDate(j);
  semaineVue ??= lundiDe(j); jourVu ??= j;
  return `<div class="decor" aria-hidden="true"></div>
    <header class="haut"><h1>${majuscule(d.toLocaleDateString("fr-FR", { weekday: "long" }))} ${d.getDate()}</h1><button class="rond" id="vers-reglages" data-a="aller" data-v="reglages" aria-label="Paramètres">${icone("reglages")}</button><button id="compte" data-a="mesBananes" aria-label="Mes bananes et la boutique">${banane()}<span>${nombre(solde())}</span></button></header>
    <section id="semaine"><button id="chimp" class="scene-chimp" data-a="toucherChimp" aria-label="Le chimpanzé aux bananes"><img src="images/chimp-allonge.webp" alt=""></button><div id="semaine-dedans">${semaineHtml()}</div>
    ${D.durable ? "" : `<p class="note">Attention, rien n'est enregistré pour l'instant : ce navigateur bloque le stockage.</p>`}</section>`;
};

function semaineHtml() {
  const j = aujourdhui();
  return `<div class="sept">${JOURS.map((n, i) => {
      const d = plusJours(semaineVue, i), l = seancesDe(d), s = l.find((x) => !x.validee) || l.at(-1), e = s && etatSeance(s), noms = s ? nomCourt(s, D.exos) : [];
      const dessin = !s ? d === j ? icone("plus") : "" : e === "fait" ? banane() : e === "rate" ? "" : d === j ? icone("jouer") : icone("horloge");
      const dit = !s ? "rien" : `${nomSeance(s, D.exos)}, ${{ fait: "faite", prevu: "prévue", rate: "non faite" }[e]}`;
      return `<button class="jour ${e || ""} ${d === j ? "auj" : ""} ${noms.length > 1 ? "deux-noms" : ""}" data-a="jourVu" data-v="${d}" aria-pressed="${d === jourVu}" aria-label="${dateLongue(d)}, ${net(dit)}">${dessin}<span>${noms.map(net).join("<br>")}</span><small>${n} <b>${+d.slice(8)}</b></small>${l.length > 1 ? `<em>${l.length}</em>` : ""}</button>`;
    }).join("")}</div>
    ${musclesHtml()}
    ${basHtml()}`;
}

/* Les parties du corps qu'on suit sur l'accueil. Les abdos et le cardio se travaillent quand on veut, il n'en parle pas. */
const PARTIES = { pecs: "les pecs", dos: "le dos", epaules: "les épaules", bras: "les bras", jambes: "les jambes" };
const groupePrincipal = (exos) => groupesSeance({ exos: exos.map((exo) => ({ exo })) }, D.exos)[0]?.id;
/* Ce qu'il a le plus laissé de côté, parmi ce qu'il travaille d'habitude. Rien si tout a servi depuis moins de deux jours, ou si c'est déjà prévu demain ou après-demain. */
function aFaire() {
  const j = aujourdhui(), travail = dernierTravail(toutesSeances().filter(estFaite), D.exos);
  const prevus = toutesSeances().filter((s) => !estFaite(s) && s.date > j && s.date <= plusJours(j, 2)).map((s) => groupePrincipal(exosDe(s)));
  const l = Object.keys(PARTIES).filter((g) => travail[g]).map((g) => ({ g, n: joursEntre(travail[g].date, j) })).filter((x) => x.n >= 2 && x.n <= 120).sort((a, b) => b.n - a.n);
  return l.find((x) => !prevus.includes(x.g)) || l[0] || null;
}
/* Sa dernière séance qui travaille surtout cette partie du corps, prête à être refaite */
const seancePour = (g) => modeles().map((m, i) => ({ ...m, i })).filter((m) => groupePrincipal(m.exos) === g).sort((a, b) => (b.quand || "").localeCompare(a.quand || ""))[0];
/* Le poids à viser dans une séance : un peu plus lourd s'il est prêt */
const aTenter = (exos) => { const p = exos.map((id) => ({ id, p: palierDe(id, toutesSeances(), D.exos, aujourdhui()) })).find((x) => x.p); return p ? `T'es prêt pour ${nombre(p.p.vers)} kg en ${enPhrase(exo(p.id).nom)}.` : ""; };
const boutonsPour = (g) => { const m = seancePour(g); return m ? `<button class="grand" data-a="refaireAujourdhui" data-v="${m.i}"><span>Refaire « ${net(m.titre)} »</span></button><button class="grand doux" data-a="preparer">Autre</button>` : `<button class="grand" data-a="preparer">Choisir mes exercices</button>`; };

/* Sous le gorille, quoi faire aujourd'hui, avec un titre qui se comprend tout seul. S'il a touché une partie du corps, on parle de celle-là. */
function conseil() {
  const j = aujourdhui(), hier = seancesDe(plusJours(j, -1)).find((s) => !s.validee && s.id !== reglage("pasFaite", "")), l = seancesDe(j), s = l.find((x) => !x.validee);
  if (partieVue) return conseilPartie(partieVue);
  if (s?.debut) return { partie: groupePrincipal(exosDe(s)), titre: `${nomSeance(s, D.exos)}, c'est en cours`, texte: "Valide-la à la fin, tes bananes t'attendent.", bouton: `<button class="grand" data-a="aller" data-v="seance-${s.id}">Reprendre ma séance</button>` };
  if (hier) return { partie: groupePrincipal(exosDe(hier)), titre: `T'as fait « ${nomSeance(hier, D.exos)} » hier ?`, texte: `Si oui je te donne tes ${gainPrevu(hier)} bananes.`, bouton: `<button class="grand" data-a="validerOubliee" data-v="${hier.id}">Oui, +${gainPrevu(hier)} ${banane()}</button><button class="grand doux" data-a="pasFaite" data-v="${hier.id}">Non</button>` };
  if (s) return { partie: groupePrincipal(exosDe(s)), titre: `${nomSeance(s, D.exos)} aujourd'hui`, texte: aTenter(exosDe(s)) || nomsDe(exosDe(s)), bouton: `<button class="grand" data-a="aller" data-v="seance-${s.id}">Voir ma séance</button>` };
  const fini = l.at(-1), a = aFaire();
  if (fini) return { titre: "C'est bon pour aujourd'hui", texte: bravo(fini), bouton: `<button class="grand doux" data-a="aller" data-v="seance-${fini.id}">Revoir ma séance</button>` };
  if (a) return { partie: a.g, titre: `Fais ${PARTIES[a.g]} aujourd'hui`, texte: aTenter(seancePour(a.g)?.exos || []) || nomsDe(seancePour(a.g)?.exos || []), bouton: boutonsPour(a.g) };
  if (!toutesSeances().some(estFaite)) return { titre: "On commence ?", texte: "Après ta première séance, je te dirai quoi faire.", bouton: `<button class="grand" data-a="preparer">Ma première séance</button>` };
  return { titre: "Repose-toi aujourd'hui", texte: "T'as tout travaillé ces deux derniers jours.", bouton: `<button class="grand doux" data-a="preparer">J'y vais quand même</button>` };
}
function conseilPartie(g) {
  const fois = toutesSeances().filter((s) => estFaite(s) && lignesFaites(s).some((x) => exo(x.exo).principaux.some((m) => MUSCLES[m]?.groupe === g))).sort(parOrdre).at(-1), titre = majuscule(PARTIES[g]);
  if (!fois) return { partie: g, titre, texte: "T'as encore rien noté pour cette partie.", bouton: boutonsPour(g) };
  const x = lignesFaites(fois).filter((y) => exo(y.exo).principaux.some((m) => MUSCLES[m]?.groupe === g)).sort((a, b) => (b.charge || 0) - (a.charge || 0))[0];
  return { partie: g, titre, texte: `Dernière fois ${quandCourt(fois.date)}${x.charge ? `, ${nombre(x.charge)} kg en ${enPhrase(exo(x.exo).nom)}` : ""}.`, bouton: boutonsPour(g) };
}
ACTIONS.partie = (b) => { const g = b.dataset.v; partieVue = partieVue === g ? null : g; jourVu = aujourdhui(); majSemaine(); $(`[data-a=partie][data-v=${g}]`).focus({ preventScroll: true }); };
function bravo(s) {
  const { battus } = relireRecords(toutesSeances(), D.exos), r = battus.find((x) => x.seance === s.id), kg = kilosDe(s);
  return r ? `${nombre(r.charge)} kg en ${minuscule(exo(r.exo).nom)}, c'est ton record.` : kg ? `T'as soulevé ${poidsCourt(kg)}, maintenant va manger.` : "T'as bien bossé, maintenant va manger.";
}
const conseilHtml = (c) => `<div class="a-faire"><b>${net(c.titre)}</b><p>${net(c.texte)}</p><div class="suite-conseil">${c.bouton}</div></div>`;
const nomsDe = (ids) => ids.map((id, i) => (i ? enPhrase : (n) => n)(exo(id).nom)).join(", ");
/* Un « : » ou un « ? » ne se retrouve jamais seul en début de ligne */
const texteNet = (t) => net(t).replace(/ (?=[:;?!»])/g, "\u00a0").replace(/« /g, "«\u00a0");
/* Une phrase où « peut-on » et « qu'est-ce » ne se coupent pas en bout de ligne */
const sansCoupure = (t) => texteNet(t).replace(/\S+-\S+/g, `<span class="ensemble">$&</span>`);
/* L'orang-outan pose une question. On la touche pour lire la suite, ou on passe à une autre.
   L'ordre est tiré au hasard et retenu : aucune ne revient avant que toutes soient passées. Une nouvelle chaque jour. */
const melanger = (l) => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; } return r; };
/* Un nouveau tour : les timbrées sont glissées entre les autres, jamais deux de suite, et pas en premier */
function tourDeQuestions(derniere) {
  const serieuses = melanger(TEXTES.questions).map((q) => q[1]), places = new Set(melanger(serieuses.keys()).slice(0, TEXTES.timbrees.length)), droles = melanger(TEXTES.timbrees);
  if (serieuses[0] === derniere) serieuses.push(serieuses.shift());
  return serieuses.flatMap((q, i) => places.has(i) ? [q, droles.pop()[0]] : [q]);
}
let tour = null;
function questionDuMoment(passer) {
  const j = aujourdhui(), toutes = new Map([...TEXTES.questions.map((q) => [q[1], q]), ...TEXTES.timbrees.map((q) => [q[0], q])]);
  tour ||= reglage("questions", { jour: j, file: [] });
  const file = tour.file.filter((q) => toutes.has(q)), avance = file.length && (passer || tour.jour !== j), derniere = file[0];
  if (avance) file.shift();
  if (!file.length) file.push(...tourDeQuestions(derniere));
  if (avance || tour.jour !== j || file.length !== tour.file.length) { tour = { jour: j, file }; regler1("questions", tour); }
  return toutes.get(file[0]);
}
const enonce = (q) => q.length === 2 ? q[0] : q[1];
const questionHtml = () => `<div class="carte loge" id="sage">${vivant("orang")}<button class="sa-question" data-a="reflechir"><b>${sansCoupure(enonce(questionDuMoment()))}</b></button><button class="autre-question" data-a="passerQuestion" aria-label="Une autre question">${icone("hasard")}</button></div>`;
ACTIONS.passerQuestion = (b) => {
  const t = $("#sage b"); t.innerHTML = sansCoupure(enonce(questionDuMoment(true)));
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) t.animate([{ opacity: 0, transform: "translateX(14px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "ease-out" });
  b.blur();
};
ACTIONS.reflechir = () => {
  const q = questionDuMoment(), scene = `<div class="loge question-ouverte">${vivant("orang")}<h3>${sansCoupure(enonce(q))}</h3></div>`;
  if (q.length === 2) return ouvrirFeuille(() => `${enteteFeuille("Question très sérieuse")}${scene}<p class="reponse">${texteNet(q[1])}</p>${enleverQuestions}`, { titre: "Question très sérieuse" });
  const [theme, , idee, suite, auteur, oeuvre] = q;
  ouvrirFeuille(() => `${enteteFeuille(theme)}${scene}<div class="reflexion"><p>${texteNet(idee)}</p><p>${texteNet(suite)}</p></div><p class="penseur"><b>${net(auteur)}</b>${net(oeuvre)}</p>${enleverQuestions}`, { titre: theme });
};
/* Le bas de l'accueil, au choix : les questions, la courbe d'un exercice, ou rien et le gorille prend la place */
const BAS_ACCUEIL = { questions: "Questions", progres: "Progrès", rien: "Rien" };
const basHtml = () => ({ progres: progresHtml, rien: () => "" }[reglage("basAccueil", "questions")] || questionHtml)();
let progresVu = 0;
function progresHtml() {
  const faites = toutesSeances().filter(estFaite), recentes = exosSuivis(faites.filter((s) => s.date > plusJours(aujourdhui(), -90))), l = recentes.length ? recentes : exosSuivis(faites);
  if (!l.length) return `<div class="carte" id="progres-accueil"><p>Fais deux fois le même exercice, et ta courbe s'affichera ici.</p></div>`;
  const { e, pts } = l[progresVu % l.length], d = gagne(pts);
  return `<div class="carte" id="progres-accueil"><button class="sa-courbe" data-a="aller" data-v="exo-${net(e.id)}"><span>${net(e.nom)}<b>${nombre(pts.at(-1).y)} <small>${uniteCourte(e)}</small>${d > 0 ? `<em>+${nombre(d)}</em>` : ""}</b></span>${aire(pts.map((p) => p.y))}</button>${l.length > 1 ? `<button class="autre-question" data-a="autreProgres" aria-label="Un autre exercice">${icone("hasard")}</button>` : ""}</div>`;
}
ACTIONS.autreProgres = () => { progresVu++; $("#progres-accueil").outerHTML = progresHtml(); };
const choixBas = () => `<div class="bascule" role="group" aria-label="En bas de l'accueil">${Object.entries(BAS_ACCUEIL).map(([id, nom]) => `<button data-a="basAccueil" data-v="${id}" aria-pressed="${reglage("basAccueil", "questions") === id}">${nom}</button>`).join("")}</div>`;
ACTIONS.basAccueil = (b) => { regler1("basAccueil", b.dataset.v); for (const x of b.parentNode.children) x.setAttribute("aria-pressed", x === b); };
/* Depuis une question : l'enlever sans passer par les paramètres */
const enleverQuestions = `<button class="lien enlever" data-a="enleverQuestions">Remplacer les questions par mes progrès</button>`;
ACTIONS.enleverQuestions = async () => { await regler1("basAccueil", "progres"); fermerFeuille(); dessiner(); dire("Tu peux les remettre dans les paramètres."); };
ACTIONS.pasFaite = (b) => { regler1("pasFaite", b.dataset.v); majSemaine(); };
ACTIONS.refaireAujourdhui = (b) => ouvrirSeance(modeles()[b.dataset.v], aujourdhui());
/* Un autre jour est choisi : ce qu'il y a eu ou ce qui est prévu, dans la même forme que le conseil pour que rien ne bouge */
function resumeJour(d) {
  const n = joursEntre(d, aujourdhui()), quand = n < -1 && n > -7 ? lireDate(d).toLocaleDateString("fr-FR", { weekday: "long" }) : quandCourt(d), l = seancesDe(d), passe = d < aujourdhui(), { battus } = relireRecords(toutesSeances(), D.exos), retour = `<button class="grand doux" data-a="revenir">Aujourd'hui</button>`;
  if (!l.length) return { titre: passe ? `Rien ${quand}` : `Rien de prévu ${quand}`, texte: passe ? "Si t'as oublié de noter ta séance, ajoute-la." : "Tu peux déjà préparer ta séance.", bouton: `<button class="grand" data-a="preparer" data-v="${d}">Ajouter une séance</button>${retour}` };
  const s = l[0], gain = bananesDe(s, battus), record = battus.find((r) => r.seance === s.id), fait = etatSeance(s) === "fait";
  return { titre: `${nomSeance(s, D.exos)}, ${quand}`, texte: record ? `Record en ${enPhrase(exo(record.exo).nom)}, ${nombre(record.charge)} kg` : etatSeance(s) === "rate" ? "Pas faite, tu peux la déplacer." : nomsDe(fait ? lignesFaites(s).map((x) => x.exo) : exosDe(s)),
    bouton: `${l.slice(0, 2).map((x) => `<button class="grand" data-a="aller" data-v="seance-${x.id}"><span>${l.length > 1 ? net(nomSeance(x, D.exos)) : "Voir la séance"}</span>${gain && l.length < 2 ? ` +${gain}${banane()}` : ""}</button>`).join("")}${retour}` };
}
/* Le gorille reste en place et change seulement de couleur, le reste est redessiné autour */
const majSemaine = () => {
  const corps = $("#muscles7 .corps-singe");
  $("#semaine-dedans").innerHTML = semaineHtml(); ajuster();
  if (corps) { $("#muscles7 .corps-singe").replaceWith(corps); corps.getBoundingClientRect(); chauffer(corps, chaleurJour(jourVu), null, CHAUD); }
};
/* L'accueil ne défile jamais : le gorille prend toute la hauteur qui reste, et on resserre le reste s'il devient trop petit */
function ajuster() {
  const s = $("#semaine"), page = document.documentElement;
  if (!s) return;
  const max = Math.min(260, (Math.min(innerWidth, 480) - 168) / LARGEUR_CORPS);
  for (const serre of [0, 1, 2]) {
    s.dataset.serre = serre; s.style.setProperty("--gorille", "600px");
    const h = 600 - (page.scrollHeight - innerHeight);
    s.style.setProperty("--gorille", Math.max(70, Math.min(max, h)) + "px");
    if (h >= [150, 104, 0][serre]) return;
  }
}
const LARGEUR_CORPS = CORPS.face.ratio + CORPS.dos.ratio;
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
ACTIONS.revenir = () => { partieVue = null; semaineVue = lundiDe(aujourdhui()); jourVu = aujourdhui(); majSemaine(); };
ACTIONS.jourVu = (b) => { jourVu = b.dataset.v; partieVue = null; majSemaine(); $(`[data-a=jourVu][data-v="${jourVu}"]`).focus({ preventScroll: true }); };

ACTIONS.validerOubliee = (b) => validerSeance(D.seances.get(b.dataset.v));

/* La chaleur des muscles au jour choisi : une séance chauffe à fond le jour même, puis refroidit en une semaine.
   Pour un jour à venir, on compte les séances prévues d'ici là. CHAUD : à partir de combien d'exercices un muscle est au maximum. */
const REFROIDIT = [1, .85, .68, .5, .34, .2, .1], CHAUD = 2.5;
const comptees = (d) => { const j = aujourdhui(); return toutesSeances().filter((s) => s.date <= d && s.exos.length && (estFaite(s) || s.date >= j)); };
const commeFaite = (s) => estFaite(s) ? s : { ...s, validee: true, exos: s.exos.map((l) => ({ ...l, fait: true })) };
function chaleurJour(d) {
  const r = {};
  for (const s of comptees(d)) { const n = joursEntre(s.date, d); if (n < REFROIDIT.length) for (const [m, v] of Object.entries(repartition([commeFaite(s)], D.exos).muscles)) r[m] = (r[m] || 0) + v * REFROIDIT[n]; }
  return r;
}
/* « 15 au 21 déc. », ou « 28 déc. au 3 janv. » à cheval sur deux mois */
const deuxDates = (a, b) => `${a.slice(0, 7) === b.slice(0, 7) ? premier(String(lireDate(a).getDate())) : dateCourte(a)} au ${dateCourte(b)}`;
/* Le gorille au jour choisi. À côté, la dernière fois de chaque partie du corps, comptée depuis ce jour-là. On en touche une, et le conseil en parle. */
function musclesHtml() {
  const j = aujourdhui(), ici = jourVu === j, c = ici ? conseil() : resumeJour(jourVu), travail = dernierTravail(comptees(jourVu).filter((s) => !ici || estFaite(s)).map(commeFaite), D.exos);
  const depuis = (g) => { const n = travail[g] ? joursEntre(travail[g].date, jourVu) : null; return n == null ? "jamais" : n === 0 ? ici ? "auj." : "ce jour" : n === 1 ? ici ? "hier" : "la veille" : n < 60 ? `${n} jours` : `${Math.round(n / 30)} mois`; };
  return `<div class="carte" id="muscles7"><p class="periode-corps"><span>${ici ? "Muscles des 7 derniers jours" : `Muscles du ${deuxDates(plusJours(jourVu, -6), jourVu)}`}</span><span>Dernière fois</span></p><div class="corps-et-parties"><button class="vers-stats" data-a="muscles7" aria-label="Voir tes muscles dans les stats">${corpsHtml(chaleurJour(jourVu), { complet: true, max: CHAUD })}</button><div class="parties" role="group" aria-label="Dernière fois">${Object.keys(PARTIES).map((g) => `<button data-a="partie" data-v="${g}" aria-pressed="${g === c.partie}">${GROUPES.find((x) => x.id === g).court}<small>${depuis(g)}</small></button>`).join("")}</div></div>${conseilHtml(c)}</div>`;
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
