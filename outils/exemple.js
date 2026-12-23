/* Seulement pour la page d'essai : remplit l'appli avec plusieurs semaines inventées. Jamais chargé par la vraie appli. */
window.APERCU = true;
/* De quoi tout acheter dans la boutique, même avec des données déjà enregistrées. Rien n'est écrit dans le téléphone, et les achats font bien baisser le total. */
const BANANES_ESSAI = 10000;
solde = () => { const b = boutique(); return BANANES_ESSAI + gagnees() - ARTICLES.reduce((t, a) => t + (b.achats.includes(a.id) ? a.prix : 0), 0) - (b.coffret ? PRIX_COFFRET : 0); };
function inventer() {
  const j = aujourdhui(), l0 = lundiDe(j), seances = [];
  const M = { Push: ["developpe-couche", "developpe-incline-halteres", "poulie-vis-a-vis", "dips"], Pull: ["rowing-barre", "tirage-vertical", "tractions", "face-pull"], Jambes: ["squat", "presse", "leg-curl", "mollets-debout"], "Épaules": ["developpe-militaire", "elevations-laterales", "oiseau"], Bras: ["curl-barre", "triceps-corde", "curl-marteau"] };
  const B = { "developpe-couche": 60, "developpe-incline-halteres": 22, "poulie-vis-a-vis": 15, "rowing-barre": 50, "tirage-vertical": 50, "face-pull": 20, squat: 80, presse: 140, "leg-curl": 35, "mollets-debout": 60, "developpe-militaire": 35, "elevations-laterales": 8, oiseau: 8, "curl-barre": 25, "triceps-corde": 20, "curl-marteau": 12 };
  const types = ["Jambes", "Push", "Pull"].map((n, i) => ({ id: "ex" + i, nom: n, exos: M[n] }));
  const faire = (d, nom, w, fait) => { const t = types.find((x) => x.nom === nom); return nouvelleSeance(d, M[nom].map((x) => ({ ...nouvelleLigne(x), fait, ...(fait && (x in B ? { series: 4, reps: 10, charge: Math.round(B[x] * (1 + .02 * Math.max(-10, Math.floor(w * .75)))) } : { series: 3, reps: Math.max(6, 8 + Math.floor(w / 4)) })) })), { validee: fait, nom: t?.nom || "", type: t?.id || null }); };
  const plan = [[0, "Push"], [2, "Pull"], [4, "Jambes"], [5, "Bras"], [5, "Épaules"]];
  for (let w = 0; w < 13; w++) for (const [i, [g, n]] of plan.entries()) {
    if ((i === 3 && w % 3) || (i === 4 && w % 3 !== 1) || (i === 2 && w % 5 === 3)) continue;
    const d = plusJours(l0, -7 * (12 - w) + g);
    if (d < j) seances.push(faire(d, n, w, true));
  }
  // Avant ça : trois mois surtout de bras et d'épaules, et encore avant, beaucoup de jambes. Le gorille change donc selon la période.
  const avant = [];
  for (let w = -40; w < 0; w++) for (const [g, n] of w >= -13 ? [[1, "Bras"], [3, "Épaules"], [5, "Bras"]] : [[0, "Jambes"], [2, w % 2 ? "Pull" : "Push"], [4, "Jambes"]]) if ((w * 7 + g) % 5) avant.push(faire(plusJours(l0, -7 * (12 - w) + g), n, w, true));
  seances.push(faire(j, "Jambes", 13, false), faire(plusJours(j, 2), "Épaules", 13, false), faire(plusJours(j, 4), "Push", 13, false));
  const favoris = ["squat", "developpe-couche", "tractions"].map((id) => ({ ...D.exos.get(id), favori: true }));
  return { favoris, seances, types, avant };
}
async function remplirExemple() {
  const { favoris, seances, types, avant } = inventer();
  await remplacerTout({ exercices: favoris, seances: [...avant, ...seances], types });
  await regler1("essaiAnnee", true);
}
/* Un essai commencé avec trois mois inventés seulement reçoit les mois d'avant. Rien d'autre ne change. */
setTimeout(async () => {
  if (!D.types.has("ex0") || reglage("essaiAnnee", false)) return;
  await ecrire(inventer().avant.map((s) => ["seances", "put", s]));
  await regler1("essaiAnnee", true);
}, 2500);
ACTIONS.exemple = async () => { await remplirExemple(); semaineVue = jourVu = jourChoisi = moisVu = lundiVu = null; aller("accueil"); dire("Données d'exemple ajoutées."); };
ACTIONS.toutVider = async () => { await remplacerTout({ exercices: [], seances: [], types: [] }); semaineVue = jourVu = jourChoisi = moisVu = lundiVu = null; aller("accueil"); dire("L'appli est comme neuve."); };
/* Page d'essai seulement : si les films ne partent pas, dire pourquoi, pour pouvoir le corriger à distance */
setTimeout(function guetter() {
  if ($("#chimp .vu") || calme.matches) return;
  if (!$("#chimp") || feuilles.length) return setTimeout(guetter, 3000);
  const p = document.createElement("p"), v = document.createElement("video"), t = document.createElement("canvas");
  p.style.cssText = "position:fixed;left:12px;right:12px;bottom:190px;z-index:99;margin:0;padding:12px;border-radius:12px;background:#fff;color:#111;font:14px/1.4 sans-serif";
  p.textContent = `Les films ne partent pas. Touche l'écran une fois. S'ils ne bougent toujours pas, envoie une capture de ce message : ${erreurFilm || "aucune erreur"} · mp4 ${v.canPlayType('video/mp4; codecs="avc1.640028"') || "non"} · webm ${v.canPlayType('video/webm; codecs="vp9"') || "non"} · 3D ${t.getContext("webgl") ? "oui" : "non"} · ${navigator.userAgent.match(/OS [\d_]+|Android [\d.]+/)?.[0] ?? ""}`;
  document.body.append(p);
  const h = setInterval(() => { if ($("#chimp .vu")) { p.remove(); clearInterval(h); } }, 500);
}, 12000);
