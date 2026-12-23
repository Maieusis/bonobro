/* La boutique des singes, derrière le total de bananes. Les bananes gagnées ne baissent jamais, seul le solde baisse. */
const ARTICLES = [
  { id: "boucles", nom: "Boucles d'oreilles", prix: 60 },
  { id: "bonnet", nom: "Bonnet", prix: 90, tete: true },
  { id: "casquette", nom: "Casquette", prix: 120, tete: true },
  { id: "tatouage", nom: "Tatouage", prix: 150 },
  { id: "chapeau", nom: "Chapeau", prix: 200, tete: true },
  { id: "lunettes", nom: "Lunettes noires", prix: 250 },
  { id: "chaine", nom: "Chaîne en or", prix: 500 },
  { id: "orang-bandeau", nom: "Bandeau", prix: 80, tete: true, pour: "orang" },
  { id: "orang-lunettes", nom: "Lunettes de prof", prix: 130, pour: "orang" },
  { id: "orang-bob", nom: "Bob", prix: 180, tete: true, pour: "orang" },
  { id: "orang-couronne", nom: "Couronne", prix: 600, tete: true, pour: "orang" },
];
const PRIX_COFFRET = 1500;

/* { achats: [ids], porte: [ids], coffret: "AAAA-MM-JJ" ou null }. Sert aussi à relire une sauvegarde. */
function lireBoutique(b) {
  const connus = (l) => ARTICLES.map((a) => a.id).filter((id) => Array.isArray(l) && l.includes(id)), achats = connus(b?.achats);
  return { achats, porte: connus(b?.porte).filter((id) => achats.includes(id)), coffret: /^\d{4}-\d\d-\d\d$/.test(b?.coffret) ? b.coffret : null };
}
const boutique = () => lireBoutique(reglage("boutique", null));
const article = (id) => ARTICLES.find((a) => a.id === id), pourQui = (a) => a.pour || "chimp";
const tenue = (qui = "chimp") => boutique().porte.filter((id) => pourQui(article(id)) === qui);
const gagnees = () => bananes(toutesSeances(), D.exos) + BANANES_PARI * parisGagnes(toutesSeances(), D.exos, aujourdhui()).size;
function solde() {
  const b = boutique();
  return Math.max(0, gagnees() - ARTICLES.reduce((t, a) => t + (b.achats.includes(a.id) ? a.prix : 0), 0) - (b.coffret ? PRIX_COFFRET : 0));
}
/* Un seul chapeau à la fois sur chaque tête, le reste se cumule */
const enfiler = (porte, a) => [...porte.filter((id) => id !== a.id && !(a.tete && article(id).tete && pourQui(article(id)) === pourQui(a))), a.id];

let essaye = null, ditBoutique = "", cabine = "chimp";
/* Ce que porte un singe à l'écran, avec ce qu'il essaye dans la boutique */
const surLui = (qui) => { const a = essaye && article(essaye); return a && pourQui(a) === qui ? enfiler(boutique().porte, a).filter((id) => pourQui(article(id)) === qui) : tenue(qui); };
ACTIONS.mesBananes = () => { essaye = null; cabine = "chimp"; ditBoutique = piocher(TEXTES.chimpanze.boutique); ouvrirFeuille(boutiqueHtml, { pleine: true, titre: "Mes bananes" }).el.classList.add("boutique"); feuilles.at(-1).apres.push(() => { essaye = null; }); };
ACTIONS.cabine = (b) => { cabine = b.dataset.v; essaye = null; ditBoutique = auHasard(cabine === "orang" ? TEXTES.vieux : TEXTES.chimpanze.boutique); majBoutique(); $(`[data-a=cabine][data-v=${cabine}]`).focus({ preventScroll: true }); };
function boutiqueHtml() {
  const b = boutique(), s = solde(), t = gagnees(), g = gradeDe(t), a = article(essaye);
  const etat = (x) => b.porte.includes(x.id) ? "Il le porte" : b.achats.includes(x.id) ? "À toi" : `${nombre(x.prix)} ${banane()}`;
  return `${enteteFeuille("Mes bananes")}<div class="liste">
    <div class="deux-cabines" role="group" aria-label="Qui habiller">${[["chimp", "Le chimpanzé"], ["orang", "Le vieux"]].map(([q, n]) => `<button data-a="cabine" data-v="${q}" aria-pressed="${q === cabine}">${n}</button>`).join("")}</div>
    <div class="vitrine">${vivant(cabine, surLui(cabine))}<div><p class="gain">${nombre(s)} ${banane()}</p><p class="bulle-fixe">${net(ditBoutique)}</p></div></div>
    <div class="articles">${ARTICLES.filter((x) => pourQui(x) === cabine).map((x) => `<button data-a="article" data-v="${x.id}" aria-pressed="${x.id === essaye || (!essaye && b.porte.includes(x.id))}"><img src="images/boutique/${x.id}-vignette.webp" alt=""><b>${x.nom}</b><small>${etat(x)}</small></button>`).join("")}</div>
    <section class="carte coffret"><img class="banane" src="images/coffret.webp" alt="">${b.coffret ? `<h2>Ton coffret de bananes</h2><p>Débloqué le ${dateCourte(b.coffret)}, il arrive chez toi, pour de vrai.</p><button class="grand doux" data-a="prevenirCoffret">Prévenir pour la livraison</button>`
      : `<h2>Le coffret de bananes</h2><p>C'est un vrai coffret de bananes, livré chez toi pour de vrai.</p><div class="jauge"><i style="width:${Math.min(100, Math.round(s / PRIX_COFFRET * 100))}%"></i></div><button class="grand ${s >= PRIX_COFFRET ? "" : "doux"}" data-a="acheterCoffret">${nombre(PRIX_COFFRET)} ${banane()}</button>`}</section>
    <section class="carte"><h2>${net(g.nom)}</h2>${g.suivant ? `<div class="jauge"><i style="width:${Math.round((t - g.seuil) / (g.suivant.seuil - g.seuil) * 100)}%"></i></div><p class="explique">Encore ${nombre(g.suivant.seuil - t)} bananes à gagner avant de devenir « ${net(g.suivant.nom)} ». Celles que tu dépenses comptent quand même.</p>` : `<p class="explique">Tu es tout en haut de l'arbre.</p>`}
      <p class="explique">Chaque exercice rapporte ${BANANES_EXO} bananes quand tu valides ta séance. Si tu soulèves plus lourd que jamais, c'est ${BANANES_RECORD} de plus. Et chaque semaine, le vieux parie ${BANANES_PARI} bananes contre toi. Si tu perds, tu ne donnes rien.</p></section></div>
    ${a ? `<div class="pied">${s >= a.prix ? `<button class="grand" data-a="acheter">Acheter, ${nombre(a.prix)} ${banane()}</button>` : `<button class="grand doux" disabled>Il te manque ${nombre(a.prix - s)} ${banane()}</button>`}</div>` : ""}`;
}
/* Redessine la feuille sans perdre l'endroit où il en est */
function majBoutique() { const f = feuilles.at(-1), y = $(".liste", f.el).scrollTop; f.dessiner(); $(".liste", f.el).scrollTop = y; dessiner(); }
/* À lui : un geste le met ou l'enlève. Pas encore : le chimpanzé l'essaye. */
ACTIONS.article = async (el) => {
  const a = article(el.dataset.v), b = boutique();
  if (b.achats.includes(a.id)) { essaye = null; await regler1("boutique", { ...b, porte: b.porte.includes(a.id) ? b.porte.filter((id) => id !== a.id) : enfiler(b.porte, a) }); }
  else { essaye = essaye === a.id ? null : a.id; if (essaye && solde() < a.prix) ditBoutique = auHasard(TEXTES.chimpanze.fauche); }
  majBoutique();
};
ACTIONS.acheter = async () => {
  const a = article(essaye), avant = boutique();
  if (!a || avant.achats.includes(a.id) || solde() < a.prix) return;
  essaye = null;
  await regler1("boutique", { ...avant, achats: [...avant.achats, a.id], porte: enfiler(avant.porte, a) });
  crier("court", .5);
  majBoutique();
  dire(`${a.nom} : c'est à lui.`, async () => { await regler1("boutique", avant); if (feuilles.at(-1)?.el.classList.contains("boutique")) majBoutique(); });
};
ACTIONS.acheterCoffret = () => {
  if (solde() < PRIX_COFFRET) { ditBoutique = auHasard(TEXTES.chimpanze.coffretLoin); majBoutique(); $(".liste", feuilles.at(-1).el).scrollTo({ top: 0, behavior: calme.matches ? "auto" : "smooth" }); return; }
  ouvrirFeuille(() => `${enteteFeuille("Le coffret, pour de vrai ?")}<p>Il coûte ${nombre(PRIX_COFFRET)} bananes, et il arrive chez toi.</p><div class="espace"></div><button class="grand" data-a="confirmerCoffret">Je le veux</button>`, { titre: "Le coffret de bananes" });
};
ACTIONS.confirmerCoffret = async () => {
  const b = boutique();
  await fermerFeuille();
  if (b.coffret || solde() < PRIX_COFFRET) return;
  await regler1("boutique", { ...b, coffret: aujourdhui() });
  crier("gorille");
  ditBoutique = auHasard(TEXTES.chimpanze.coffretGagne);
  majBoutique();
  ACTIONS.prevenirCoffret();
};
/* L'appli n'envoie rien toute seule : elle prépare le message, et c'est lui qui l'envoie */
ACTIONS.prevenirCoffret = () => ouvrirFeuille(() => `${enteteFeuille("Préviens pour la livraison")}<p>Envoie ce message à la personne qui t'a offert l'appli, elle s'occupe du reste.</p><p class="bulle-fixe">${net(TEXTES.coffret)}</p><button class="grand" data-a="envoyerCoffret">Envoyer</button>`, { titre: "Prévenir pour la livraison" });
ACTIONS.envoyerCoffret = async () => {
  try { await navigator.share({ text: TEXTES.coffret }); fermerFeuille(); }
  catch (e) { if (e.name !== "AbortError") location.href = `sms:?body=${encodeURIComponent(TEXTES.coffret)}`; }
};
