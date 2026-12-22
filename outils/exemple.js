/* Seulement pour la page d'essai : remplit l'appli avec plusieurs semaines inventées. Jamais chargé par la vraie appli. */
window.APERCU = true;
async function remplirExemple() {
  const j = aujourdhui(), l0 = lundiDe(j), seances = [];
  const M = { Pecs: ["developpe-couche", "developpe-incline-halteres", "poulie-vis-a-vis", "dips"], Dos: ["rowing-barre", "tirage-vertical", "tractions", "face-pull"], Jambes: ["squat", "presse", "leg-curl", "mollets-debout"], Épaules: ["developpe-militaire", "elevations-laterales", "oiseau"], Bras: ["curl-barre", "triceps-corde", "curl-marteau"] };
  const B = { "developpe-couche": 60, "developpe-incline-halteres": 22, "poulie-vis-a-vis": 15, "rowing-barre": 50, "tirage-vertical": 50, "face-pull": 20, squat: 80, presse: 140, "leg-curl": 35, "mollets-debout": 60, "developpe-militaire": 35, "elevations-laterales": 8, oiseau: 8, "curl-barre": 25, "triceps-corde": 20, "curl-marteau": 12 };
  const types = ["Jambes", "Pecs", "Dos"].map((n, i) => ({ id: "ex" + i, nom: n, exos: M[n] }));
  const faire = (d, nom, w, fait) => { const t = types.find((x) => x.nom === nom), h = lireDate(d).getTime() + 648e5; return nouvelleSeance(d, M[nom].map((x) => ({ ...nouvelleLigne(x), fait, ...(fait && (x in B ? { series: 4, reps: 10, charge: Math.round(B[x] * (1 + .02 * Math.floor(w * .75))) } : { series: 3, reps: 8 + Math.floor(w / 4) })) })), { validee: fait, type: t?.id || null, ...(fait && { debut: h, fin: h + (55 + w) * 6e4 }) }); };
  const plan = [[0, "Pecs"], [2, "Dos"], [4, "Jambes"], [5, "Bras"], [5, "Épaules"]];
  for (let w = 0; w < 13; w++) for (const [i, [g, n]] of plan.entries()) {
    if ((i === 3 && w % 3) || (i === 4 && w % 3 !== 1) || (i === 2 && w % 5 === 3)) continue;
    const d = plusJours(l0, -7 * (12 - w) + g);
    if (d < j) seances.push(faire(d, n, w, true));
  }
  seances.push(faire(j, "Jambes", 13, false), faire(plusJours(j, 2), "Épaules", 13, false), faire(plusJours(j, 4), "Pecs", 13, false));
  const favoris = ["squat", "developpe-couche", "tractions"].map((id) => ({ ...D.exos.get(id), favori: true }));
  await remplacerTout({ exercices: favoris, seances, types });
}
ACTIONS.exemple = async () => { await remplirExemple(); semaineVue = jourVu = jourChoisi = moisVu = lundiVu = null; aller("accueil"); dire("Données d'exemple ajoutées."); };
ACTIONS.toutVider = async () => { await remplacerTout({ exercices: [], seances: [], types: [] }); semaineVue = jourVu = jourChoisi = moisVu = lundiVu = null; aller("accueil"); dire("L'appli est comme neuve."); };
