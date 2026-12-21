/* L'accueil : le singe et une seule action évidente, la séance du jour. */
ECRANS.accueil = () => {
  const j = aujourdhui(), toutes = toutesSeances().sort(parOrdre);
  const duJour = toutes.filter((s) => s.date === j);
  const s = duJour.find((x) => !x.validee) || duJour.at(-1);
  const total = bananes(toutes, D.exos), g = gradeDe(total);
  const oubliee = toutes.findLast((x) => x.date < j && x.date >= plusJours(j, -7) && estFaite(x) && !x.validee);
  let phrase, carte;
  if (!s) {
    phrase = TEXTES.accueil;
    carte = `<h2>${dateLongue(j)}</h2><button class="grand" data-a="commencer">Commencer ma séance</button>`;
  } else {
    const n = lignesFaites(s).length;
    const noms = s.exos.slice(0, 5).map((l) => `<li class="${l.fait ? "fait" : ""}">${net(exo(l.exo).nom)}</li>`).join("") + (s.exos.length > 5 ? `<li>et ${s.exos.length - 5} de plus</li>` : "");
    if (s.validee) {
      phrase = TEXTES.faite;
      carte = `<h2>${net(nomSeance(s, D.exos))}</h2><p class="valide">${etiquette()}<span><b>Séance validée</b>${pluriel(n, "exercice")} aujourd'hui</span></p>
        <button class="grand doux" data-a="aller" data-v="seance-${s.id}">Revoir ma séance</button><button class="lien" data-a="commencer">Ajouter une autre séance</button>`;
    } else {
      phrase = n ? TEXTES.enCours : TEXTES.prevue;
      carte = `<h2>${net(nomSeance(s, D.exos))}</h2><ul class="apercu">${noms}</ul><button class="grand" data-a="aller" data-v="seance-${s.id}">${n ? "Continuer ma séance" : "C'est parti"}</button>`;
    }
  }
  const alerte = D.durable ? "" : `<p class="note">Attention, rien n'est enregistré pour l'instant : ce navigateur bloque le stockage.</p>`;
  return `<header class="haut"><strong class="marque">${net(MANIFESTE.short_name)}</strong>${boutonsHaut()}</header>${alerte}
    <section class="scene"><p class="bulle">${net(phraseDuMoment(phrase))}</p>${singe(g.rang, s?.validee ? "ravi" : "content")}</section>
    <section class="carte jour">${main("gauche")}${main("droite")}${carte}</section>
    ${oubliee ? `<button class="rappel" data-a="aller" data-v="seance-${oubliee.id}"><span><b>${net(nomSeance(oubliee, D.exos))}</b>${quand(oubliee.date)}, pas encore validée</span>${icone("suivant")}</button>` : ""}
    <section class="cagnotte"><p>${banane()}<b>${nombre(total)}</b> banane${total >= 2 ? "s" : ""}</p><p>${net(g.nom)}</p>
      ${g.suivant ? `<div class="jauge"><i style="width:${Math.round((total - g.seuil) / (g.suivant.seuil - g.seuil) * 100)}%"></i></div><small>Encore ${nombre(g.suivant.seuil - total)} avant le grade suivant : ${net(g.suivant.nom)}</small>` : "<small>Tu es tout en haut de l'arbre.</small>"}</section>`;
};
let boutonsHaut = () => "";
/* La phrase ne change pas à chaque appui, seulement quand la situation change */
let phraseGardee = {};
const phraseDuMoment = (liste) => { if (phraseGardee.liste !== liste) phraseGardee = { liste, texte: auHasard(liste) }; return phraseGardee.texte; };

ACTIONS.commencer = () => preparer(aujourdhui());

/* Point de départ d'une séance : une ancienne, une séance type, ou des exercices au choix */
async function preparer(date) {
  const s = await choisirDepart(date);
  if (!s) return;
  await garder("seances", s);
  ligneOuverte = null;
  aller("seance-" + s.id);
}
async function choisirDepart(date) {
  const modeles = departs();
  let modele = null;
  if (modeles.length) {
    modele = await new Promise((ok) => {
      let r = null;
      const f = ouvrirFeuille(() => `${enteteFeuille(date > aujourdhui() ? "Prévoir une séance" : "On fait quoi ?")}
        <button class="grand" data-depart="libre">Choisir mes exercices</button>
        <ul class="departs">${modeles.map((m, i) => `<li><button data-depart="${i}"><b>${net(m.titre)}</b><small>${net(m.exos.map((x) => exo(x).nom).join(", "))}</small></button></li>`).join("")}</ul>`, { titre: "Commencer une séance" });
      f.el.addEventListener("click", (e) => { const b = e.target.closest("[data-depart]"); if (b) { r = b.dataset.depart; fermerFeuille(); } });
      f.apres.push(() => ok(r));
    });
    if (modele == null) return null;
  }
  if (modele != null && modele !== "libre") {
    const m = modeles[modele];
    return nouvelleSeance(date, m.exos.map((x) => nouvelleLigne(x)), { nom: m.nom, type: m.type || null });
  }
  const ids = await choisirExos();
  return ids && nouvelleSeance(date, ids.map((x) => nouvelleLigne(x)));
}
/* Séances types d'abord, puis les dernières séances différentes */
function departs() {
  const r = [...D.types.values()].filter((t) => t.exos.length).sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map((t) => ({ titre: t.nom, nom: t.nom, type: t.id, exos: t.exos }));
  const vus = new Set(r.map((m) => [...m.exos].sort().join()));
  for (const s of toutesSeances().filter(estFaite).sort(parOrdre).reverse()) {
    const exos = [...new Set(lignesFaites(s).map((l) => l.exo))], cle = [...exos].sort().join();
    if (vus.has(cle)) continue;
    vus.add(cle);
    r.push({ titre: `Refaire : ${nomSeance(s, D.exos)}, ${quand(s.date).toLowerCase()}`, nom: s.nom, type: s.type, exos });
    if (r.length >= D.types.size + 3) break;
  }
  return r;
}
