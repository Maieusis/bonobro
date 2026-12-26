/* Les stats : son corps d'abord, avec les muscles qui chauffent, puis ses progrès, sa matrice, ses chiffres et ses bananes. */
let periode = "mois", muscleVu = null, barreVue = null, pointVu = null, tousMuscles = false;
const PERIODES = { semaine: "Semaine", mois: "Mois", 3: "3 mois", 6: "6 mois", 12: "1 an", tout: "Tout" };
const JOURS_PERIODE = { semaine: 7, mois: 30, 3: 91, 6: 182, 12: 365 };
/* La semaine se lit de deux façons : les 7 derniers jours, qui avancent chaque jour, ou la semaine en cours, depuis lundi */
const SEMAINES = { glissante: "7 derniers jours", lundi: "Depuis lundi" };
const depuisLundi = () => periode === "semaine" && reglage("semaineStats", "glissante") === "lundi";
/* Début de la période, et début de la période d'avant pour comparer ce qui est comparable */
function bornes(p) { const j = aujourdhui(), n = JOURS_PERIODE[p]; if (p === "semaine" && depuisLundi()) return [lundiDe(j), plusJours(lundiDe(j), -7)]; return n ? [plusJours(j, 1 - n), plusJours(j, 1 - 2 * n)] : ["0000-00-00", null]; }
const faitesTriees = () => toutesSeances().filter(estFaite).sort(parOrdre);
const seancesPeriode = () => faitesTriees().filter((s) => s.date >= bornes(periode)[0]);

ECRANS.stats = () => {
  const faites = faitesTriees();
  if (!faites.length) return `<section class="vide-page">${corpsHtml({})}<h1>Ton corps, au repos</h1><p>Fais ta première séance, et tu verras ici les muscles que t'as bossés.</p><button class="grand" data-a="preparer">Créer ma première séance</button>${lienExemple("stats")}</section>`;
  const dans = seancesPeriode(), { meilleurs, battus } = relireRecords(toutesSeances(), D.exos);
  if (muscleVu && !repartition(dans, D.exos).muscles[muscleVu]) muscleVu = null;
  return `${bascule(PERIODES, periode, "periode", "Période")}${periode === "semaine" ? `<div class="deux-semaines">${bascule(SEMAINES, depuisLundi() ? "lundi" : "glissante", "semaineStats", "Quelle semaine")}</div>` : ""}
    <section class="carte carte-corps">${corpsHtml(repartition(dans, D.exos).muscles, { grand: true, choisi: muscleVu })}<p class="combien">${phrasePeriode(dans.length)}</p><div class="echelle" aria-hidden="true"><span>Au repos</span><i></i><span>Très travaillé</span></div><div id="detail-corps">${detailCorps(dans)}</div></section>
    ${sectionProgres(dans)}
    <section class="carte" id="toile">${sectionToile()}</section>
    ${dans.length ? `${tuiles(dans, faites, battus)}<section class="carte" id="bananes-stats">${sectionBananes(dans, battus)}</section>` : `<p class="vide-texte">${depuisLundi() ? "Pas encore de séance depuis lundi." : "Pas de séance sur cette période."}</p>`}
    ${sectionRecords(meilleurs)}`;
};
const phrasePeriode = (n) => `<b>${pluriel(n, "séance")}</b> ${depuisLundi() ? "depuis lundi" : JOURS_PERIODE[periode] ? `sur les ${{ semaine: "7 derniers jours", mois: "30 derniers jours", 3: "3 derniers mois", 6: "6 derniers mois", 12: "12 derniers mois" }[periode]}` : "depuis le début"}`;
/* Le corps reste en place et change de couleur, le reste est redessiné autour */
ACTIONS.periode = (b) => changerPeriode(() => { periode = b.dataset.v; });
ACTIONS.semaineStats = (b) => changerPeriode(() => regler1("semaineStats", b.dataset.v));
function changerPeriode(changer) {
  const corps = $(".grand-corps"), y = scrollY;
  changer(); muscleVu = barreVue = null; tousMuscles = false;
  dessiner(); scrollTo(0, y);
  if (corps) { $(".grand-corps").replaceWith(corps); corps.getBoundingClientRect(); chauffer(corps, repartition(seancesPeriode(), D.exos).muscles); }
}

const pourcent = (v, total) => { const p = v / total * 100; return p < 1 ? "moins de 1 %" : `${Math.round(p)} %`; };
function detailCorps(dans) {
  const { muscles } = repartition(dans, D.exos), l = topMuscles(muscles), total = l.reduce((t, [, v]) => t + v, 0);
  if (!l.length) return "";
  if (muscleVu) {
    const n = {}, fois = dans.filter((s) => lignesFaites(s).some((x) => [...exo(x.exo).principaux, ...exo(x.exo).secondaires].includes(muscleVu)));
    for (const s of dans) for (const x of lignesFaites(s)) { const e = exo(x.exo), p = e.principaux.includes(muscleVu) ? 1 : e.secondaires.includes(muscleVu) ? POIDS_SECONDAIRE : 0; if (p) n[x.exo] = (n[x.exo] || 0) + p; }
    const tops = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 4);
    return `<div class="muscle-vu"><button class="rond" data-a="muscleVu" data-v="" aria-label="Revenir à tous les muscles">${icone("fermer")}</button><p><b>${pourcent(muscles[muscleVu], total)}</b><span>${MUSCLES[muscleVu].nom}<small>Dernière fois ${quandCourt(fois.at(-1).date)}</small></span></p>
      <ul>${tops.map((id) => `<li><button data-a="aller" data-v="exo-${net(id)}">${net(exo(id).nom)}${icone("suivant")}</button></li>`).join("")}</ul></div>`;
  }
  const vus = tousMuscles ? l : l.slice(0, 5);
  return `<ul class="tops">${vus.map(([m, v]) => `<li><button data-a="muscleVu" data-v="${m}"><span>${MUSCLES[m].nom}</span><i><u style="width:${v / l[0][1] * 100}%;opacity:${(.4 + .6 * v / l[0][1]).toFixed(2)}"></u></i><b>${pourcent(v, total)}</b></button></li>`).join("")}</ul>
    ${l.length > 5 && !tousMuscles ? `<button class="lien" data-a="tousMuscles">Voir les ${l.length} muscles travaillés</button>` : ""}`;
}
function montrerMuscle(m) {
  const dans = seancesPeriode(), { muscles } = repartition(dans, D.exos);
  if (m && !muscles[m]) return dire(`${MUSCLES[m].nom} : au repos sur cette période.`);
  muscleVu = m && m !== muscleVu ? m : null;
  chauffer($(".grand-corps"), muscles, muscleVu);
  $("#detail-corps").innerHTML = detailCorps(dans);
}
ACTIONS.muscleVu = (b) => montrerMuscle(b.dataset.v);
ACTIONS.tousMuscles = () => { tousMuscles = true; $("#detail-corps").innerHTML = detailCorps(seancesPeriode()); };
document.addEventListener("click", (e) => { const v = e.target.closest?.(".grand-corps .vue-corps"); if (v) montrerMuscle(muscleTouche(v, e.clientX, e.clientY)); });

/* La matrice statistique : ses points forts par rapport aux gens qui s'entraînent, à son poids. Le trait en pointillé est le milieu du classement. */
let axeVu = null;
const profil = () => lireProfil(reglage("profil", null));
function toileHtml(points) {
  const ids = Object.keys(AXES), L = 300, c = L / 2, R = 104, rayon = (z) => R * Math.max(.1, Math.min(1, .5 + z * .28));
  const xy = (i, r) => { const a = i * 2 * Math.PI / ids.length - Math.PI / 2; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
  const tour = (r) => ids.map((_, i) => xy(i, r).map((v) => v.toFixed(1)).join()).join(" "), connus = ids.map((id, i) => points[id] && { id, p: xy(i, rayon(points[id].z)) }).filter(Boolean);
  return `<div class="toile"><svg viewBox="0 0 ${L} ${L}" aria-hidden="true">${[1, .75, .25].map((k) => `<polygon class="fil" points="${tour(R * k)}"/>`).join("")}${ids.map((_, i) => `<path class="fil" d="M${c},${c}L${xy(i, R).join()}"/>`).join("")}<polygon class="milieu" points="${tour(R * .5)}"/>
    ${connus.length > 2 ? `<polygon class="force" points="${connus.map(({ p }) => p.map((v) => v.toFixed(1)).join()).join(" ")}"/>` : ""}${connus.map(({ id, p }) => `<circle class="${id === axeVu ? "vu" : ""}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${id === axeVu ? 7 : 4.5}"/>`).join("")}</svg>
    ${ids.map((id, i) => { const [x, y] = xy(i, R + 25); return `<button data-a="axe" data-v="${id}" aria-pressed="${id === axeVu}" class="${points[id] ? "" : "inconnu"}" style="left:${(x / L * 100).toFixed(1)}%;top:${(y / L * 100).toFixed(1)}%">${AXES[id].nom}</button>`; }).join("")}</div>`;
}
function sectionToile() {
  const p = profil();
  if (!p) return `<h2>Matrice statistique</h2>${toileHtml({})}<p class="explique">Dis-moi combien tu pèses et je te montre où t'es fort par rapport aux gens qui s'entraînent, et où t'as le plus à gagner.</p><button class="grand" data-a="profil">Voir ma matrice</button>`;
  const points = pointsForts(toutesSeances(), p, aujourdhui()), f = fortEtFaible(points), a = axeVu && points[axeVu];
  const texte = axeVu ? a ? `<b>${AXES[axeVu].nom}</b><ul class="contre">${a.exos.map(contreHtml).join("")}</ul>`
      : `<b>${AXES[axeVu].nom}</b> Rien à comparer pour l'instant. Note tes poids sur un exercice comme « ${exo(Object.keys(AXES[axeVu].exos)[0]).nom} » et cette partie se remplira.`
    : !f ? `<b>Ta matrice se remplit</b> Il me faut les poids d'au moins trois parties du corps pour la dessiner.`
    : f.equilibre ? `<b>T'es équilibré</b> Aucune partie de ton corps n'est à la traîne, continue comme ça.`
    : `<b>Ton point fort, c'est ${AXES[f.fort].les}</b> ${enChiffres(points[f.fort])}<b class="ensuite">Là où t'as le plus à gagner, c'est ${AXES[f.faible].les}</b> ${enChiffres(points[f.faible], true)}`;
  return `<h2>Matrice statistique<button class="rond" data-a="profil" aria-label="Modifier mon poids">${icone("crayon")}</button></h2>${toileHtml(points)}<p class="milieu-dit"><i></i>La moyenne des ${p.sexe === "f" ? "femmes" : "hommes"} de ${nombre(p.poids)} kg${p.age ? ` et de ${p.age} ans` : ""} qui font de la muscu</p><div class="lecture-barre" aria-live="polite">${texte}</div>
    ${Object.keys(points).length && !axeVu ? `<p class="explique bas">Touche une partie du corps pour voir tous tes chiffres.</p>` : ""}
    <details class="sources"><summary>D'où viennent ces moyennes ?</summary><p>De trois grandes bases de séances notées par des gens qui s'entraînent : Strength Level, Gravitus et Symmetric Strength. Je garde seulement les mouvements présents dans au moins deux de ces bases, avec des chiffres proches. Les bras, les haltères et les machines n'y sont pas, parce que je n'ai pas trouvé de données assez fiables.</p></details>`;
}
/* Ses chiffres et ceux de la moyenne, en une phrase ou en deux barres */
const chiffreDe = (v, unite, long) => `${nombre(v)}\u00a0${long && unite !== "kg" ? "répétitions" : unite}`;
const enChiffres = (point, faible) => { const x = [...point.exos].sort((a, b) => (b.toi / (b.eux || 1)) - (a.toi / (a.eux || 1)))[faible ? point.exos.length - 1 : 0]; return `T'es à ${chiffreDe(x.toi, x.unite, true)} en ${enPhrase(exo(x.exo).nom)}, la moyenne est à ${chiffreDe(x.eux, x.unite, true)}.`; };
function contreHtml({ exo: id, toi, eux, unite, reps }) {
  const max = Math.max(toi, eux, 1), barre = (n, v, c) => `<div class="${c}"><span>${n}</span><i><u style="width:${Math.round(v / max * 100)}%"></u></i><em>${chiffreDe(v, unite)}</em></div>`;
  return `<li><b>${net(exo(id).nom)}${reps ? ` <small>sur ${pluriel(reps, "répétition")}</small>` : ""}</b>${barre("Toi", toi, "toi")}${barre("Moyenne", eux, "")}</li>`;
}
const majToile = () => { const t = $("#toile"); if (t) t.innerHTML = sectionToile(); };
ACTIONS.axe = (b) => { if (!profil()) return ACTIONS.profil(); const id = b.dataset.v; axeVu = axeVu === id ? null : id; majToile(); $(`[data-a=axe][data-v=${id}]`).focus({ preventScroll: true }); };
/* Son profil se demande ici, là où il sert, et jamais au premier lancement */
ACTIONS.profil = () => {
  const annee = new Date().getFullYear(), avant = reglage("profil", null), p = { sexe: null, poids: null, naissance: null, ...avant };
  const pret = () => { const b = $("[data-a=garderProfil]"); if (b) b.disabled = !lireProfil(p); };
  REGLABLES.profil = {
    lire: (champ) => champ === "age" ? p.naissance && annee - p.naissance : p.poids,
    ecrire: (v, clavier, champ) => { if (champ === "age") p.naissance = v && annee - v; else p.poids = v; if (!clavier) $(`#i-profil-${champ}`).value = v != null ? nombre(v) : ""; pret(); },
  };
  ACTIONS.sexe = (b) => { p.sexe = b.dataset.v; for (const x of document.querySelectorAll("[data-a=sexe]")) x.setAttribute("aria-pressed", x === b); pret(); };
  ACTIONS.garderProfil = async () => { if (!lireProfil(p)) return; await regler1("profil", p); axeVu = null; await fermerFeuille(); majToile(); };
  ouvrirFeuille(() => `${enteteFeuille("Pour te comparer")}<p class="explique">On compare pas la force d'une personne de 50 kg à celle d'une personne de 90 kg. Ça reste sur ton téléphone, personne d'autre le voit.</p>
    <div class="bascule" role="group" aria-label="Homme ou femme">${[["h", "Homme"], ["f", "Femme"]].map(([v, n]) => `<button data-a="sexe" data-v="${v}" aria-pressed="${p.sexe === v}">${n}</button>`).join("")}</div>
    <div class="compteurs">${compteur("poids", p.poids, null, "profil")}${compteur("age", p.naissance && annee - p.naissance, null, "profil")}</div><button class="grand" data-a="garderProfil" ${lireProfil(p) ? "" : "disabled"}>C'est bon</button>`, { titre: "Pour te comparer" });
};

/* Ses bananes au fil du temps : par jour, par semaine ou par mois selon la période */
function tranches(dans) {
  const j = aujourdhui(), r = [];
  if (depuisLundi()) for (let i = 0; i < 7; i++) { const d = plusJours(lundiDe(j), i); r.push({ de: d, a: d, nom: "LMMJVSD"[i], long: quand(d) }); }
  else if (periode === "semaine") for (let i = 6; i >= 0; i--) { const d = plusJours(j, -i); r.push({ de: d, a: d, nom: "DLMMJVS"[lireDate(d).getDay()], long: quand(d) }); }
  else if (periode === "mois" || periode === "3") { const n = periode === "mois" ? 5 : 13; for (let i = n - 1; i >= 0; i--) { const d = plusJours(lundiDe(j), -7 * i); r.push({ de: d, a: plusJours(d, 6), nom: n < 6 || i % 3 === 0 ? jourMois(d) : "", long: i ? `Semaine du ${jourMois(d)}` : "Cette semaine" }); } }
  else {
    const m0 = j.slice(0, 7), p = dans[0].date, n = periode === "tout" ? (+j.slice(0, 4) - +p.slice(0, 4)) * 12 + +j.slice(5, 7) - +p.slice(5, 7) + 1 : +periode;
    if (n > 24) for (let a = +p.slice(0, 4); a <= +j.slice(0, 4); a++) r.push({ de: `${a}-01-01`, a: `${a}-12-31`, nom: String(a), long: String(a) });
    else for (let i = Math.max(n, 6) - 1; i >= 0; i--) { const m = moisPlus(m0, -i); r.push({ de: m + "-01", a: m + "-31", nom: nomMois(m)[0].toUpperCase(), long: majuscule(nomMois(m, { year: "numeric" })) }); }
  }
  return r;
}
function sectionBananes(dans, battus) {
  const somme = (s) => s.reduce((n, x) => n + bananesDe(x, battus), 0);
  const l = tranches(dans).map((t) => { const s = dans.filter((x) => x.date >= t.de && x.date <= t.a); return { ...t, s, v: somme(s) }; }), max = Math.max(...l.map((t) => t.v), 1), total = somme(dans);
  const i = barreVue ?? l.findLastIndex((t) => t.v), t = l[i], ex = t?.s.reduce((n, s) => n + lignesFaites(s).length, 0);
  return `<h2>Tes bananes</h2><p class="total-bananes">${nombre(total)} ${banane()}</p>
    <div class="colonnes" style="--n:${l.length}">${l.map((x, k) => `<button data-a="barre" data-v="${k}" aria-pressed="${k === i}" aria-label="${x.long}, ${pluriel(x.v, "banane")}"><i style="height:${x.v ? Math.max(x.v / max * 100, 5) : 0}%"></i><small>${x.nom}</small></button>`).join("")}</div>
    ${t ? `<p class="lecture-barre"><b>${t.long}</b> ${t.v ? `${pluriel(t.v, "banane")}, ${pluriel(t.s.length, "séance")}, ${pluriel(ex, "exercice")}` : "Repos"}</p>` : ""}`;
}
ACTIONS.barre = (b) => { barreVue = +b.dataset.v; $("#bananes-stats").innerHTML = sectionBananes(seancesPeriode(), relireRecords(toutesSeances(), D.exos).battus); $(`[data-a=barre][data-v="${barreVue}"]`).focus({ preventScroll: true }); };

/* Quatre chiffres. On ne compare à la période d'avant que quand c'est mieux : jamais de reproche. */
function tuiles(dans, faites, battus) {
  const [debut, avant] = bornes(periode), prec = avant && faites[0].date <= avant ? faites.filter((s) => s.date >= avant && s.date < debut) : null;
  const kilos = (l) => l.reduce((t, s) => t + kilosDe(s), 0), records = (l) => { const ids = new Set(l.map((s) => s.id)); return battus.filter((r) => ids.has(r.seance)).length; };
  const mieux = (f, dire = nombre) => prec && f(dans) > f(prec) ? `<em>+${dire(f(dans) - f(prec))}</em>` : "", kg = kilos(dans), g = Math.round(kg / 180), suite = semainesDaffilee(faites, aujourdhui());
  return `<div class="tuiles">
    ${kg ? `<div class="tuile longue-tuile"><i class="petit-gorille"></i><p>Soulevé</p><b>${poidsCourt(kg)}</b>${mieux(kilos, poidsCourt)}<small>${g ? `Le poids de ${pluriel(g, "gorille")}` : ""}</small></div>` : ""}
    <div class="tuile"><p>Séances</p><b>${dans.length}</b>${mieux((l) => l.length)}</div><div class="tuile"><p>Records</p><b>${records(dans)}</b>${mieux(records)}</div><div class="tuile"><p>D'affilée</p><b>${suite}</b><small>${suite > 1 ? "semaines" : "semaine"}</small></div></div>`;
}

/* Ses exercices, du plus pratiqué au moins pratiqué, avec leur évolution. L'accueil s'en sert aussi. */
function exosSuivis(dans) {
  const n = {};
  for (const s of dans) for (const id of new Set(lignesFaites(s).map((l) => l.exo))) n[id] = (n[id] || 0) + 1;
  return Object.keys(n).map((id) => ({ e: exo(id), pts: courbeDe(id, dans, D.exos) })).filter((x) => x.pts.length > 1).sort((a, b) => n[b.e.id] - n[a.e.id]).slice(0, 12);
}
const uniteCourte = (e) => SUIVI[e.mesure][1].replace("répétitions", "rép."), gagne = (pts) => Math.round((pts.at(-1).y - pts[0].y) * 100) / 100;
function sectionProgres(dans) {
  const l = exosSuivis(dans);
  if (!l.length) return "";
  return `<h2 class="sous-titre">Tes progrès</h2><p class="explique sous-explique">Touche un exercice pour voir toute sa courbe.</p><div class="carrousel">${l.map(({ e, pts }) => { const d = gagne(pts), u = uniteCourte(e); return `<button data-a="aller" data-v="exo-${net(e.id)}"><i class="ouvrir">${icone("plus")}</i><span>${net(e.nom)}</span><p><b>${nombre(pts.at(-1).y)}</b> ${u}${d > 0 ? `<em>+${nombre(d)}</em>` : ""}</p>${aire(pts.map((p) => p.y))}</button>`; }).join("")}</div>`;
}
function aire(v) {
  const L = 168, H = 62, a = Math.min(...v), b = Math.max(...v), p = v.map((y, i) => `${(i * (L - 10) / (v.length - 1)).toFixed(1)},${(H - 14 - (y - a) / (b - a || 1) * (H - 24)).toFixed(1)}`);
  return `<svg class="aire" viewBox="0 0 ${L} ${H}" aria-hidden="true"><path class="fond-aire" d="M0,${H}L${p.join("L")}L${L - 10},${H}z"/><path d="M${p.join("L")}"/><circle cx="${L - 10}" cy="${p.at(-1).split(",")[1]}" r="4.5"/></svg>`;
}

/* La grande courbe d'un exercice */
function sectionCourbe(pts, unite) {
  pointVu = pts.length - 1;
  return `<h2>Ta progression</h2><p class="lecture" id="lecture">${lecture(pts, unite)}</p><div id="courbe">${courbe(pts, unite)}</div>`;
}
const lecture = (pts, unite) => { const p = pts[pointVu]; return `<b>${nombre(p.y)} ${unite}</b> ${p.series && p.reps && unite === "kg" ? `${p.series} × ${p.reps}, ` : ""}${dateCourte(p.date)}`; };
let echelle = null;
function courbe(pts, unite) {
  const L = Math.max(240, Math.min(innerWidth, 480) - 60), H = 190, g = 40, dr = 14, ht = 14, b = 26;
  const t = pts.map((p) => lireDate(p.date).getTime()), t0 = t[0], t1 = t.at(-1);
  const bas = Math.min(...pts.map((p) => p.y)), haut = Math.max(...pts.map((p) => p.y));
  const saut = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((p) => (haut - bas) / p <= 3) || 1000;
  const y0 = Math.max(0, Math.floor(bas / saut) * saut - (bas % saut ? 0 : saut)), y1 = Math.ceil(haut / saut) * saut + (haut % saut ? 0 : saut);
  const X = (i) => g + (t[i] - t0) / (t1 - t0 || 1) * (L - g - dr), Y = (v) => ht + (1 - (v - y0) / (y1 - y0 || 1)) * (H - ht - b);
  echelle = { pts, unite, xs: t.map((_, i) => X(i)), ys: pts.map((p) => Y(p.y)), L };
  let lignes = "";
  for (let v = y0; v <= y1 + 1e-9; v += saut) lignes += `<line x1="${g}" x2="${L - dr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${g - 8}" y="${Y(v) + 4}" text-anchor="end">${nombre(v)}</text>`;
  const i = pointVu;
  return `<svg class="courbe" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}" role="img" aria-label="De ${nombre(pts[0].y)} à ${nombre(pts.at(-1).y)} ${unite} entre le ${dateCourte(pts[0].date)} et le ${dateCourte(pts.at(-1).date)}">${lignes}
    <text x="${g}" y="${H - 4}">${dateCourte(pts[0].date)}</text><text x="${L - dr}" y="${H - 4}" text-anchor="end">${dateCourte(pts.at(-1).date)}</text>
    <line class="repere" id="repere" x1="${X(i)}" x2="${X(i)}" y1="${ht}" y2="${H - b}"/>
    <polyline points="${pts.map((p, k) => `${X(k).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" ")}"/>
    ${pts.length <= 25 ? pts.map((p, k) => `<circle cx="${X(k)}" cy="${Y(p.y)}" r="3.5"/>`).join("") : ""}<circle class="vu" id="point-vu" cx="${X(i)}" cy="${Y(pts[i].y)}" r="6"/></svg>`;
}
for (const quoi of ["pointerdown", "pointermove"]) document.addEventListener(quoi, (e) => {
  const c = e.target.closest?.(".courbe");
  if (!c || !echelle) return;
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * echelle.L;
  pointVu = echelle.xs.reduce((m, v, i) => Math.abs(v - x) < Math.abs(echelle.xs[m] - x) ? i : m, 0);
  const p = $("#point-vu"), l = $("#repere");
  p.setAttribute("cx", echelle.xs[pointVu]); p.setAttribute("cy", echelle.ys[pointVu]);
  l.setAttribute("x1", echelle.xs[pointVu]); l.setAttribute("x2", echelle.xs[pointVu]);
  $("#lecture").innerHTML = lecture(echelle.pts, echelle.unite);
});
let largeur = innerWidth;
addEventListener("resize", () => { if (innerWidth !== largeur) { largeur = innerWidth; if (["stats", "exo"].includes(adresse()[0]) && !feuilles.length) dessiner(); } });

const sectionRecords = (meilleurs) => {
  const l = Object.entries(meilleurs).filter(([id]) => D.exos.has(id)).map(([id, r]) => ({ id, nom: exo(id).nom, ...r })).sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.nom.localeCompare(b.nom, "fr"));
  return l.length ? `<section class="carte"><details><summary><h2>Tous tes records</h2></summary><ul class="chiffres-liste">${l.map((r) => `<li><span>${net(r.nom)}<small>${r.manuel ? "avant l'appli" : dateCourte(r.date)}</small></span><b>${nombre(r.charge)} kg</b></li>`).join("")}</ul></details></section>` : "";
};
