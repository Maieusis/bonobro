/* Le calendrier. Le mois pour voir d'un coup d'œil, la semaine pour s'organiser. */
let jourChoisi = null, moisVu = null, lundiVu = null, vueCal = null;

const VUES_CAL = { semaine: "Semaine", mois: "Mois", 3: "3 mois", 6: "6 mois", 12: "1 an", tout: "Tout" };

ECRANS.calendrier = () => {
  vueCal ??= reglage("vueCal", "semaine");
  if (!VUES_CAL[vueCal]) vueCal = "semaine";
  return `${bascule(VUES_CAL, vueCal, "vueCal", "Affichage")}${vueCal === "semaine" ? vueSemaine() : vueCal === "mois" ? vueMois() : vueLongue()}`;
};
const bascule = (choix, actif, action, titre) => `<div class="bascule serree" role="group" aria-label="${titre}">${Object.entries(choix).sort((a, b) => ordreVue(a[0]) - ordreVue(b[0])).map(([id, nom]) => `<button data-a="${action}" data-v="${id}" aria-pressed="${id === String(actif)}">${nom}</button>`).join("")}</div>`;
const ordreVue = (id) => ["semaine", "mois", "3", "6", "12", "tout"].indexOf(id);
ACTIONS.vueCal = (b) => { vueCal = b.dataset.v; regler1("vueCal", vueCal); if (vueCal === "semaine" && jourChoisi) lundiVu = lundiDe(jourChoisi); dessiner(); };

const navCal = (action, titre, sous) => `<header class="nav-cal"><button class="rond" data-a="${action}" data-v="-1" aria-label="Avant">${icone("retour")}</button><div><h1>${titre}</h1>${sous ? `<p>${sous}</p>` : ""}</div><button class="rond" data-a="${action}" data-v="1" aria-label="Après">${icone("suivant")}</button></header>`;
const moisPlus = (m, n) => { const [a, b] = m.split("-").map(Number); return cleDate(new Date(a, b - 1 + n, 1)).slice(0, 7); };
const nomMois = (m, plus) => lireDate(m + "-01").toLocaleDateString("fr-FR", { month: "long", ...plus });

/* Plusieurs mois d'un coup : un petit carré par jour, plein quand il s'est entraîné */
function vueLongue() {
  const ici = aujourdhui().slice(0, 7), faites = toutesSeances().filter((s) => s.exos.length), etats = new Map(), n = {};
  for (const s of faites) { const e = etatSeance(s); if (e === "fait") n[s.date.slice(0, 7)] = (n[s.date.slice(0, 7)] || 0) + 1; if (etats.get(s.date) !== "fait") etats.set(s.date, e); }
  moisVu ??= ici;
  const premier = Object.keys(n).sort()[0] || ici, tout = vueCal === "tout", combien = tout ? Math.max(1, (+ici.slice(0, 4) - +premier.slice(0, 4)) * 12 + +ici.slice(5) - +premier.slice(5) + 1) : +vueCal, fin = tout ? ici : moisVu;
  const mois = Array.from({ length: combien }, (_, i) => moisPlus(fin, i - combien + 1)), total = mois.reduce((t, m) => t + (n[m] || 0), 0);
  const un = (m) => {
    let c = "";
    for (let d = lundiDe(m + "-01"); d.slice(0, 7) <= m; d = plusJours(d, 1)) c += d.slice(0, 7) < m ? "<i class='hors'></i>" : `<i class="${etats.get(d) || ""} ${d === aujourdhui() ? "auj" : ""}">${+d.slice(8)}</i>`;
    return `<button class="petit-mois" data-a="ouvrirMois" data-v="${m}" aria-label="${nomMois(m, { year: "numeric" })}, ${pluriel(n[m] || 0, "séance")}"><span><b>${majuscule(nomMois(m))}</b><em>${n[m] || ""}</em></span><span class="points-mois" aria-hidden="true">${c}</span></button>`;
  };
  const annees = [...new Set(mois.map((m) => m.slice(0, 4)))], titre = tout ? "Depuis le début" : annees.length > 1 ? `${majuscule(nomMois(mois[0]))} ${annees[0]} à ${nomMois(fin)} ${annees[1]}` : `${majuscule(nomMois(mois[0]))} à ${nomMois(fin)} ${annees[0]}`;
  return `${tout ? `<header class="nav-cal seul"><div><h1>${titre}</h1><p>${pluriel(total, "séance")}</p></div></header>` : navCal("moisLong", titre, pluriel(total, "séance"))}
    ${(tout ? annees.reverse() : [null]).map((a) => `${a ? `<h2 class="sous-titre">${a}</h2>` : ""}<div class="longue ${combien <= 3 && !tout ? "large" : ""}">${mois.filter((m) => !a || m.startsWith(a)).map(un).join("")}</div>`).join("")}`;
}
ACTIONS.moisLong = (b) => { moisVu = moisPlus(moisVu, b.dataset.v * vueCal); dessiner(); };
ACTIONS.ouvrirMois = (b) => { moisVu = b.dataset.v; jourChoisi = moisVu === aujourdhui().slice(0, 7) ? aujourdhui() : moisVu + "-01"; vueCal = "mois"; dessiner(); scrollTo(0, 0); };

function vueMois() {
  const j = aujourdhui();
  jourChoisi ??= j; moisVu ??= jourChoisi.slice(0, 7);
  const [a, m] = moisVu.split("-").map(Number), premier = `${moisVu}-01`, dernier = cleDate(new Date(a, m, 0));
  const parJour = {};
  for (const s of toutesSeances()) if (s.exos.length) (parJour[s.date] ??= []).push(s);
  let cases = "", n = 0;
  for (let d = lundiDe(premier); d <= dernier || lireDate(d).getDay() !== 1; d = plusJours(d, 1)) {
    if (d.slice(0, 7) !== moisVu) { cases += "<span></span>"; continue; }
    const l = (parJour[d] || []).sort(parOrdre), s = l.find(estFaite) || l[0], e = s ? etatSeance(s) : "";
    n += l.filter(estFaite).length;
    cases += `<button data-a="jour" data-v="${d}" class="${d === j ? "auj" : ""} ${e}" aria-pressed="${d === jourChoisi}" aria-label="${dateLongue(d)}, ${s ? net(nomSeance(s, D.exos)) + { fait: ", faite", prevu: ", prévue", rate: ", non faite" }[e] : "rien"}"><b>${+d.slice(8)}</b><small>${s ? net(nomCourt(s, D.exos)[0]) : ""}</small></button>`;
  }
  return `${navCal("mois", majuscule(lireDate(premier).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })), n ? pluriel(n, "séance") : "")}
    <section class="carte grille"><div class="jours" aria-hidden="true">${JOURS.map((x) => `<span>${x}</span>`).join("")}</div><div class="cases">${cases}</div></section>
    <section class="du-jour"><h2>${quand(jourChoisi)}</h2>
      ${(parJour[jourChoisi] || []).map((s) => carteSeance(s)).join("")}
      <button class="ajouter" data-a="preparer" data-v="${jourChoisi}">${icone("plus")} ${jourChoisi > j ? "Prévoir une séance" : "Ajouter une séance"}</button></section>`;
}
function carteSeance(s, porte = false) {
  const e = etatSeance(s), faite = e === "fait", { battus } = relireRecords(toutesSeances(), D.exos), kg = faite && kilosDe(s);
  const texte = faite ? [pluriel(lignesFaites(s).length, "exercice"), kg && poidsCourt(kg)].filter(Boolean).join(", ") : s.exos.map((l) => exo(l.exo).nom).join(", ");
  const travail = repartition([{ ...s, exos: s.exos.map((l) => ({ ...l, fait: true })) }], D.exos).muscles;
  return `<article class="seance ${e}" ${porte && !faite ? `data-porte="${s.id}"` : ""}><button data-a="aller" data-v="seance-${s.id}">${vignetteHtml(travail)}<span><b>${net(nomSeance(s, D.exos))}</b><small>${net(texte)}</small></span>${faite ? `<em>+${bananesDe(s, battus)}${banane()}</em>` : ""}</button>
    ${e === "rate" ? `<button class="puce plein" data-a="avancer" data-v="${s.id}">Aujourd'hui</button>` : ""}</article>`;
}
ACTIONS.jour = (b) => { jourChoisi = b.dataset.v; dessiner(); $(`[data-a=jour][data-v="${jourChoisi}"]`)?.focus({ preventScroll: true }); };
ACTIONS.mois = (b) => {
  const [a, m] = moisVu.split("-").map(Number);
  moisVu = cleDate(new Date(a, m - 1 + +b.dataset.v, 1)).slice(0, 7);
  jourChoisi = moisVu === aujourdhui().slice(0, 7) ? aujourdhui() : moisVu + "-01";
  dessiner();
};

/* La semaine : le bilan en haut, puis les sept jours. On déplace une séance prévue en restant appuyé dessus. */
function vueSemaine() {
  const j = aujourdhui();
  lundiVu ??= lundiDe(j);
  const jours = JOURS.map((_, i) => plusJours(lundiVu, i)), l = jours.flatMap(seancesDe), faites = l.filter(estFaite), prevues = l.filter((s) => etatSeance(s) === "prevu").length;
  const { battus } = relireRecords(toutesSeances(), D.exos), gain = faites.reduce((t, s) => t + bananesDe(s, battus), 0), kg = faites.reduce((t, s) => t + kilosDe(s), 0);
  return `${navCal("semaineCal", `${jourMois(lundiVu)} au ${jourMois(plusJours(lundiVu, 6))}`, lundiVu === lundiDe(j) ? "Cette semaine" : "")}
    ${faites.length ? `<section class="carte bilan"><div><b>+${gain} ${banane()}</b><p>${[pluriel(faites.length, "séance"), kg && `${poidsCourt(kg)} soulevés`].filter(Boolean).join("<br>")}</p></div>${corpsHtml(repartition(faites, D.exos).muscles)}</section>` : ""}
    ${toutesSeances().length ? "" : lienExemple("calendrier")}
    <ul class="planning">${jours.map((d, i) => { const s = seancesDe(d); return `<li class="${d === j ? "auj" : ""} ${d < j ? "passe" : ""}" ${d >= j ? `data-depot="${d}"` : ""}><h2>${JOURS[i]}<b>${+d.slice(8)}</b></h2><div>${s.map((x) => carteSeance(x, true)).join("")}${s.length ? "" : `<button class="poser" data-a="preparer" data-v="${d}" aria-label="Ajouter une séance, ${dateLongue(d)}">${icone("plus")}</button>`}</div></li>`; }).join("")}</ul>
    ${prevues ? `<p class="astuce">Reste appuyé sur une séance prévue pour la changer de jour.</p>` : ""}
    ${l.length ? `<button class="lien" data-a="recopier">${icone("copier")} Recopier cette semaine sur les suivantes</button>` : ""}`;
}
ACTIONS.semaineCal = (b) => { lundiVu = plusJours(lundiVu, 7 * b.dataset.v); dessiner(); };
DEPOTS.poser = (id, date) => {
  const s = D.seances.get(id), avant = s.date;
  if (date === avant) return;
  s.date = date;
  garder("seances", s);
  dessiner();
  dire(`${nomSeance(s, D.exos)} passe à ${lireDate(date).toLocaleDateString("fr-FR", { weekday: "long" })}.`, () => garder("seances", Object.assign(s, { date: avant })));
};

/* Recopier une semaine : seulement sur des jours à venir et encore libres */
function copiesDeSemaine(lundi, combien) {
  const semaine = toutesSeances().filter((s) => s.exos.length && lundiDe(s.date) === lundi).sort(parOrdre);
  const pris = new Set(toutesSeances().filter((s) => s.exos.length).map((s) => s.date)), r = [];
  for (let n = 1; n <= combien; n++) for (const s of semaine) {
    const date = plusJours(s.date, 7 * n);
    if (date < aujourdhui() || pris.has(date)) continue;
    r.push(nouvelleSeance(date, s.exos.map(({ k, fait, ...prevu }) => nouvelleLigne(prevu.exo, fait ? {} : prevu)), { nom: s.nom, type: s.type }));
  }
  return r;
}
ACTIONS.recopier = async () => {
  const lundi = lundiVu;
  let n = 4, oui = false;
  REGLABLES.recopie = { lire: () => n, ecrire: (v, clavier) => { n = v ?? 1; if (!clavier) $("#i-recopie-semaines").value = n; } };
  const f = ouvrirFeuille(() => `${enteteFeuille("Recopier la semaine")}<p class="explique">Les séances du ${jourMois(lundi)} au ${jourMois(plusJours(lundi, 6))} seront prévues les mêmes jours. Un jour qui a déjà une séance ne change pas.</p>
    <div class="compteurs">${compteur("semaines", n, null, "recopie")}</div><button class="grand" data-a="finRecopie">Recopier</button>`, { titre: "Recopier la semaine" });
  ACTIONS.finRecopie = () => { oui = true; fermerFeuille(); };
  await new Promise((ok) => f.apres.push(ok));
  if (!oui) return;
  const nouvelles = copiesDeSemaine(lundi, n);
  if (!nouvelles.length) return dire("Ces jours-là sont déjà pris, ou déjà passés.");
  await ecrire(nouvelles.map((s) => ["seances", "put", s]));
  dessiner();
  dire(nouvelles.length > 1 ? `${nouvelles.length} séances ajoutées.` : "Une séance ajoutée.", () => ecrire(nouvelles.map((s) => ["seances", "delete", s.id])));
};
