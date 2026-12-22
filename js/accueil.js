/* L'accueil : sa semaine, ce que disent ses données, et un bouton pour y aller. */
let semaineVue = null, jourVu = null, motVu = 0;
const JOURS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];
const jourMois = (d) => d.slice(8) + "/" + d.slice(5, 7);
const seancesDe = (d) => toutesSeances().filter((s) => s.date === d && s.exos.length).sort(parOrdre);
const etatSeance = (s) => estFaite(s) ? "fait" : s.date < aujourdhui() ? "rate" : "prevu";

ECRANS.accueil = () => {
  const j = aujourdhui();
  semaineVue ??= lundiDe(j); jourVu ??= j;
  return `<header class="haut"><h1>${net(MANIFESTE.short_name)}</h1><button id="compte" data-a="mesBananes" aria-label="Mes bananes">${banane()}<span>${nombre(bananes(toutesSeances(), D.exos))}</span></button></header>
    ${D.durable ? "" : `<p class="note">Attention, rien n'est enregistré pour l'instant : ce navigateur bloque le stockage.</p>`}
    <section class="carte" id="semaine"><button id="chimp" data-a="lancerBanane" aria-label="Le chimpanzé aux bananes">${vivant("chimp")}</button><div id="semaine-dedans">${semaineHtml()}</div></section>
    ${rappelHtml()}
    <div id="modules"><button class="carte" id="sage" data-a="motSuivant">${sageHtml()}</button>${poidsHtml()}</div>
    ${actionJour()}`;
};

function semaineHtml() {
  const j = aujourdhui();
  return `<div class="nav-semaine"><h2>${jourMois(semaineVue)} au ${jourMois(plusJours(semaineVue, 6))}</h2><div>
      ${semaineVue !== lundiDe(j) ? `<button class="auj-lien" data-a="revenir">Auj.</button>` : ""}
      <button class="rond" data-a="semaine" data-v="-7" aria-label="Semaine d'avant">${icone("retour")}</button><button class="rond" data-a="semaine" data-v="7" aria-label="Semaine d'après">${icone("suivant")}</button></div></div>
    <div class="sept">${JOURS.map((n, i) => {
      const d = plusJours(semaineVue, i), l = seancesDe(d), s = l.find((x) => !x.validee) || l.at(-1), e = s && etatSeance(s), noms = s ? nomCourt(s, D.exos) : [];
      const dessin = !s ? "" : e === "fait" ? banane() : e === "rate" ? "" : d === j ? icone("jouer") : icone("horloge");
      const dit = !s ? "rien" : `${nomSeance(s, D.exos)}, ${{ fait: "faite", prevu: "prévue", rate: "non faite" }[e]}`;
      return `<button class="${d === j ? "auj" : ""}" data-a="jourVu" data-v="${d}" aria-pressed="${d === jourVu}" aria-label="${dateLongue(d)}, ${net(dit)}"><small>${n} <b>${+d.slice(8)}</b></small><span class="jour ${e || ""} ${noms.length > 1 ? "deux-noms" : ""}">${dessin}<span>${noms.map(net).join("<br>")}</span>${l.length > 1 ? `<em>${l.length}</em>` : ""}</span></button>`;
    }).join("")}</div>
    ${detailJour(jourVu)}`;
}
function detailJour(d) {
  const l = seancesDe(d), j = aujourdhui(), { battus } = relireRecords(toutesSeances(), D.exos);
  if (!l.length) return `<button class="detail-jour" data-a="preparer" data-v="${d}"><span><b>${quand(d)}</b><i>${d < j ? "Jour de repos. Tu avais fait une séance ? Ajoute-la." : toutesSeances().length ? "Rien de prévu. Ajouter une séance." : "Touche ici pour ta première séance."}</i></span>${icone("plus")}</button>`;
  return l.map((s) => {
    const e = etatSeance(s), records = battus.filter((r) => r.seance === s.id), gain = bananesDe(s, battus);
    const texte = records.length ? `Record : ${exo(records[0].exo).nom}, ${nombre(records[0].charge)} kg` : (e === "fait" ? lignesFaites(s) : s.exos).map((x) => exo(x.exo).nom).join(", ");
    return `<button class="detail-jour" data-a="aller" data-v="seance-${s.id}"><span><b>${quand(d)}, ${net(nomSeance(s, D.exos))}</b><i>${e === "rate" ? "Pas faite. Tu peux la remettre quand tu veux." : net(texte)}</i></span>${gain ? `<em>+${gain}${banane()}</em>` : icone("suivant")}</button>`;
  }).join("");
}
const majSemaine = () => { $("#semaine-dedans").innerHTML = semaineHtml(); };
ACTIONS.semaine = (b) => {
  const sens = b.dataset.v; semaineVue = plusJours(semaineVue, +sens);
  const j = aujourdhui();
  jourVu = lundiDe(j) === semaineVue ? j : JOURS.map((_, i) => plusJours(semaineVue, i)).find((d) => seancesDe(d).length) || semaineVue;
  majSemaine(); majModules();
  $(`[data-a=semaine][data-v="${sens}"]`).focus({ preventScroll: true });
};
ACTIONS.revenir = () => { semaineVue = lundiDe(aujourdhui()); jourVu = aujourdhui(); majSemaine(); majModules(); };
ACTIONS.jourVu = (b) => { jourVu = b.dataset.v; majSemaine(); $(`[data-a=jourVu][data-v="${jourVu}"]`).focus({ preventScroll: true }); };

/* Il a coché, mais oublié de valider : un geste suffit */
function rappelHtml() {
  const j = aujourdhui(), s = toutesSeances().filter((x) => x.date < j && x.date >= plusJours(j, -7) && estFaite(x) && !x.validee).sort(parOrdre).at(-1);
  return s ? `<section class="carte rappel"><button data-a="aller" data-v="seance-${s.id}"><b>${net(nomSeance(s, D.exos))}, ${quandCourt(s.date)}</b><small>Tes bananes t'attendent</small></button><button class="puce plein" data-a="validerOubliee" data-v="${s.id}">Valider</button></section>` : "";
}
ACTIONS.validerOubliee = (b) => validerSeance(D.seances.get(b.dataset.v));

/* Premier module : l'orang-outan lit les données */
function sageHtml() {
  const l = lectures(toutesSeances(), D.exos, aujourdhui());
  const m = l.length ? l[motVu % l.length] : { titre: "Bienvenue", texte: "Fais ta première séance. Je te dirai ce que j'y vois." };
  return `<span class="dit"><b>${net(m.titre)}</b><span>${net(m.texte)}</span></span>${m.ligne ? miniLigne(m.ligne) : m.barres ? miniBarres(m.barres) : ""}
    ${l.length > 1 ? `<span class="pages" aria-hidden="true">${l.map((_, i) => `<i class="${i === motVu % l.length ? "ici" : ""}"></i>`).join("")}</span>` : ""}<span class="cadre-orang">${vivant("orang")}</span>`;
}
ACTIONS.motSuivant = () => { motVu++; $("#sage").innerHTML = sageHtml(); };
function miniLigne(v) {
  const L = 130, H = 36, a = Math.min(...v), b = Math.max(...v), p = v.map((y, i) => [4 + i * (L - 12) / (v.length - 1), H - 5 - (y - a) / (b - a || 1) * (H - 11)]);
  return `<svg class="mini" viewBox="0 0 ${L} ${H}" aria-hidden="true"><path d="M${p.map((q) => q.map((x) => x.toFixed(1)).join()).join("L")}"/><circle cx="${p.at(-1)[0]}" cy="${p.at(-1)[1]}" r="4.5"/></svg>`;
}
function miniBarres(v) {
  const m = Math.max(...v), l = 12, e = 7;
  return `<svg class="mini" viewBox="0 0 130 36" aria-hidden="true">${v.map((y, i) => `<rect class="${y === m ? "ici" : ""}" x="${i * (l + e)}" y="${22 - Math.max(y / m * 22, 1.5)}" width="${l}" height="${Math.max(y / m * 22, 1.5)}" rx="2.5"/><text x="${i * (l + e) + l / 2}" y="33" text-anchor="middle">${"LMMJVSD"[i]}</text>`).join("")}</svg>`;
}

/* Deuxième module : la semaine, en kilos si les charges sont notées, sinon en séances */
function poidsHtml() {
  const cette = lundiDe(aujourdhui()), faites = toutesSeances().filter(estFaite), par = {};
  for (const s of faites) { const l = lundiDe(s.date); (par[l] ??= { kg: 0, n: 0, x: 0 }).kg += kilosDe(s); par[l].n++; par[l].x += lignesFaites(s).length; }
  let vue = semaineVue <= cette ? semaineVue : cette;
  if (vue === cette && !par[cette]) vue = plusJours(cette, -7);
  const fin = vue < plusJours(cette, -35) ? vue : cette, six = Array.from({ length: 6 }, (_, i) => plusJours(fin, -35 + 7 * i));
  if (!faites.length) return `<section class="carte" id="poids"><div><h2>Ce que tu soulèves</h2><b>0 gorille</b><p>Un gorille pèse 180&nbsp;kg.</p></div><div class="six vide" aria-hidden="true">${six.map((_, i) => `<i style="height:${14 + i * 9}%"></i>`).join("")}</div></section>`;
  const kilos = six.some((l) => par[l]?.kg), v = (l) => par[l]?.[kilos ? "kg" : "n"] || 0, m = Math.max(...six.map(v), 1), x = v(vue), g = Math.round(x / 180);
  const titre = vue === cette ? "Cette semaine" : vue === plusJours(cette, -7) ? "La semaine dernière" : `Semaine du ${jourMois(vue)}`;
  const gros = !kilos ? pluriel(x, "séance") : x < 1000 ? `${nombre(Math.round(x))} kg` : `${nombre(Math.round(x / 100) / 10)} tonne${x >= 2000 ? "s" : ""}`;
  return `<button class="carte" id="poids" data-a="onglet" data-v="stats"><span><h2>${titre}</h2><b>${gros}</b><p>${!kilos ? pluriel(par[vue]?.x || 0, "exercice") : g >= 1 ? `Le poids de ${pluriel(g, "gorille")}` : pluriel(par[vue]?.n || 0, "séance")}</p></span>
    <span class="six" aria-hidden="true">${six.map((l) => `<i class="${l === vue ? "ici" : ""}" style="height:${Math.max(v(l) / m * 100, 4)}%"></i>`).join("")}</span></button>`;
}
const majModules = () => { $("#poids").outerHTML = poidsHtml(); };

/* Le bouton principal dit toujours la chose la plus utile maintenant */
function actionJour() {
  const j = aujourdhui(), l = seancesDe(j), s = l.find((x) => enCours(x)) || l.find((x) => !x.validee), creer = `<button class="lien fort" data-a="preparer">${icone("plus")} Créer ou planifier une séance</button>`;
  if (s && enCours(s)) return `<button class="grand" data-a="lancer" data-v="${s.id}">Continuer ma séance <small>${lignesFaites(s).length} sur ${s.exos.length}</small></button>${creer}`;
  if (s) return `<button class="grand" data-a="lancer" data-v="${s.id}">Commencer ma séance ${net(nomSeance(s, D.exos))}</button>${creer}`;
  if (l.length) return `<button class="grand doux" data-a="preparer" data-v="${plusJours(j, 1)}">Prévoir la prochaine</button>${creer}`;
  return `<button class="grand" data-a="preparer" data-v="${j}">${toutesSeances().length ? "Commencer une séance" : "Commencer ma première séance"}</button>${toutesSeances().length ? creer : ""}`;
}
ACTIONS.lancer = (b) => { const s = D.seances.get(b.dataset.v); ligneOuverte = s.exos.find((l) => !l.fait)?.k ?? null; aller("seance-" + s.id); };

ACTIONS.lancerBanane = () => {
  if (calme.matches) return;
  const a = $("#chimp").getBoundingClientRect(), b = $("#compte").getBoundingClientRect(), v = document.createElement("img");
  v.src = "images/banane.webp"; v.className = "vol"; v.style.left = a.left + 88 + "px"; v.style.top = a.top + 50 + "px";
  document.body.append(v);
  const x = b.left - a.left - 84, y = b.top - a.top - 46;
  v.animate([{ transform: "none" }, { transform: `translate(${x * .5}px,${y - 44}px) rotate(200deg)`, offset: .5 }, { transform: `translate(${x}px,${y}px) rotate(360deg)` }], { duration: 650, easing: "ease-in-out" }).onfinish = () => { v.remove(); $("#compte")?.animate([{ transform: "none" }, { transform: "scale(1.14)" }, { transform: "none" }], 350); };
};
ACTIONS.mesBananes = () => {
  const t = bananes(toutesSeances(), D.exos), g = gradeDe(t), n = toutesSeances().filter((s) => s.validee && estFaite(s)).length;
  ouvrirFeuille(() => `${enteteFeuille(`${nombre(t)} banane${t >= 2 ? "s" : ""}`)}<p class="grade">${net(g.nom)}</p>
    ${g.suivant ? `<div class="jauge"><i style="width:${Math.round((t - g.seuil) / (g.suivant.seuil - g.seuil) * 100)}%"></i></div><p class="explique">Encore ${nombre(g.suivant.seuil - t)} avant de devenir « ${net(g.suivant.nom)} ».</p>` : `<p class="explique">Tu es tout en haut de l'arbre.</p>`}
    <p class="explique">Une séance validée rapporte ${BANANES_SEANCE} bananes, et chaque record battu ${BANANES_RECORD} de plus.${n ? ` Tu en as validé ${n}.` : ""}</p>`, { titre: "Mes bananes" });
};
