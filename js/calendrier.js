/* Le calendrier. Le mois pour voir d'un coup d'œil, la semaine pour s'organiser. */
let jourChoisi = null, moisVu = null, lundiVu = null, vueCal = null;

ECRANS.calendrier = () => {
  vueCal ??= reglage("vueCal", "mois");
  return `<div class="bascule" role="group" aria-label="Affichage"><button data-a="vueCal" data-v="mois" aria-pressed="${vueCal === "mois"}">Le mois</button><button data-a="vueCal" data-v="semaine" aria-pressed="${vueCal === "semaine"}">Ma semaine</button></div>${vueCal === "mois" ? vueMois() : vueSemaine()}`;
};
ACTIONS.vueCal = (b) => { vueCal = b.dataset.v; regler1("vueCal", vueCal); if (vueCal === "semaine" && jourChoisi) lundiVu = lundiDe(jourChoisi); dessiner(); };

const navCal = (action, titre, sous) => `<header class="nav-cal"><button class="rond" data-a="${action}" data-v="-1" aria-label="Avant">${icone("retour")}</button><div><h1>${titre}</h1>${sous ? `<p>${sous}</p>` : ""}</div><button class="rond" data-a="${action}" data-v="1" aria-label="Après">${icone("suivant")}</button></header>`;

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
      <button class="ajouter" data-a="${jourChoisi >= j ? "poserVite" : "preparer"}" data-v="${jourChoisi}">${icone("plus")} ${jourChoisi > j ? "Prévoir une séance" : jourChoisi === j ? "Ajouter une séance" : "Ajouter une séance déjà faite"}</button></section>`;
}
function carteSeance(s, porte = false) {
  const e = etatSeance(s), faite = e === "fait", n = faite ? lignesFaites(s).length : s.exos.length, kg = faite && kilosDe(s);
  const texte = faite ? `${pluriel(n, "exercice")}${kg ? `, ${poidsLisible(kg)}` : ""}${s.validee ? "" : ", à valider"}` : e === "rate" ? "Pas faite" : s.exos.map((l) => exo(l.exo).nom).join(", ");
  return `<article class="seance ${e}" ${porte && !faite ? `data-porte="${s.id}"` : ""}><button data-a="aller" data-v="seance-${s.id}"><i>${faite ? banane() : icone("horloge")}</i><span><b>${net(nomSeance(s, D.exos))}</b><small>${net(texte)}</small></span></button>
    ${e === "rate" ? `<button class="puce plein" data-a="avancer" data-v="${s.id}">Aujourd'hui</button>` : porte && !faite ? poignee(nomSeance(s, D.exos)) : icone("suivant")}</article>`;
}
ACTIONS.jour = (b) => { jourChoisi = b.dataset.v; dessiner(); $(`[data-a=jour][data-v="${jourChoisi}"]`)?.focus({ preventScroll: true }); };
ACTIONS.mois = (b) => {
  const [a, m] = moisVu.split("-").map(Number);
  moisVu = cleDate(new Date(a, m - 1 + +b.dataset.v, 1)).slice(0, 7);
  jourChoisi = moisVu === aujourdhui().slice(0, 7) ? aujourdhui() : moisVu + "-01";
  dessiner();
};

/* La semaine : sept jours à remplir en un geste, et on déplace une séance en restant appuyé dessus */
function vueSemaine() {
  const j = aujourdhui();
  lundiVu ??= lundiDe(j);
  const jours = JOURS.map((_, i) => plusJours(lundiVu, i)), l = jours.flatMap(seancesDe), prevues = l.filter((s) => etatSeance(s) === "prevu").length, faites = l.filter(estFaite).length;
  const sous = [faites && `${faites} ${faites > 1 ? "faites" : "faite"}`, prevues && `${prevues} ${prevues > 1 ? "prévues" : "prévue"}`].filter(Boolean).join(", ");
  return `${navCal("semaineCal", `${jourMois(lundiVu)} au ${jourMois(plusJours(lundiVu, 6))}`, sous || (lundiVu === lundiDe(j) ? "Cette semaine" : ""))}
    <ul class="planning">${jours.map((d, i) => { const s = seancesDe(d); return `<li class="${d === j ? "auj" : ""} ${d < j ? "passe" : ""}" ${d >= j ? `data-depot="${d}"` : ""}><h2>${JOURS[i]}<b>${+d.slice(8)}</b></h2><div>${s.map((x) => carteSeance(x, true)).join("")}${s.length ? "" : `<button class="poser" data-a="${d >= j ? "poserVite" : "preparer"}" data-v="${d}" aria-label="Ajouter une séance, ${dateLongue(d)}">${d < j ? "Repos" : icone("plus")}</button>`}</div></li>`; }).join("")}</ul>
    ${prevues > 0 ? `<p class="astuce">Reste appuyé sur une séance pour la changer de jour.</p>` : ""}
    ${l.length ? `<button class="lien fort" data-a="recopier">${icone("copier")} Recopier cette semaine sur les suivantes</button>` : ""}`;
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
    r.push(nouvelleSeance(date, s.exos.map(({ k, fait, series_faites, ...prevu }) => nouvelleLigne(prevu.exo, fait ? {} : prevu)), { nom: s.nom, type: s.type }));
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
  if (!nouvelles.length) return dire("Tous ces jours sont déjà pris ou déjà passés.");
  await ecrire(nouvelles.map((s) => ["seances", "put", s]));
  dessiner();
  dire(nouvelles.length > 1 ? `${nouvelles.length} séances ajoutées.` : "Une séance ajoutée.", () => ecrire(nouvelles.map((s) => ["seances", "delete", s.id])));
};
