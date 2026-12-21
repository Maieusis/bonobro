/* Les dessins : BonoBro et ses dix grades, les bananes, les icônes. */
const PEAU = { poil: "#1D1613", reflet: "#3B2E29", visage: "#6A4A3D", ombre: "#4E342A", museau: "#8A6353", levre: "#E08A7C", trait: "#120C0A" };

/* Ce que BonoBro porte à chaque grade. Rang 0 : rien, il débarque. */
const TENUES = [
  [], ["bandeau"], ["bandeau", "anneau"], ["casque"], ["lunettes"], ["casquette", "anneau"], ["casque", "lunettes"], ["lunettesOr", "anneau"], ["tempes", "lunettesOr", "anneau"], ["tempes", "lunettesOr", "anneau", "couronne"],
];
const verres = (monture, verre, reflet) => `<path d="M40 80h120" stroke="${monture}" stroke-width="7"/><path d="M50 78h44l-4 22c-2 10-32 12-37 1ZM106 78h44l-3 23c-5 11-35 9-37-1Z" fill="${verre}" stroke="${monture}" stroke-width="5" stroke-linejoin="round"/><path d="m60 84 12 0-9 14ZM116 84h12l-9 14Z" fill="${reflet}"/>`;
const ACCESSOIRES = {
  bandeau: `<path d="M30 50C60 34 140 34 170 50l3 19C140 52 60 52 27 69Z" fill="#1238C8"/><path d="M29 57C60 41 140 41 171 57" stroke="#fff" stroke-width="4" fill="none"/>`,
  anneau: `<circle cx="22" cy="118" r="8" fill="none" stroke="#FFC400" stroke-width="5"/>`,
  casque: `<path d="M22 92C18 -8 182 -8 178 92" fill="none" stroke="#1238C8" stroke-width="13"/><rect x="6" y="76" width="27" height="48" rx="12" fill="#1238C8"/><rect x="167" y="76" width="27" height="48" rx="12" fill="#1238C8"/><rect x="12" y="84" width="7" height="30" rx="3.5" fill="#fff"/><rect x="181" y="84" width="7" height="30" rx="3.5" fill="#fff"/>`,
  lunettes: verres("#120C0A", "#120C0A", "#5D6FB8"),
  lunettesOr: verres("#FFC400", "#120C0A", "#B9862B"),
  casquette: `<path d="M24 62C26 0 174 0 176 62 140 44 60 44 24 62Z" fill="#1238C8"/><path d="M58 52c10-24 74-24 84 0-24-5-60-5-84 0Z" fill="#1D1613"/><path d="M24 62C60 42 140 42 176 62l1 11C140 54 60 54 23 73Z" fill="#0C2A9A"/>`,
  tempes: `<path d="M33 60c-12 14-15 34-9 52 8-14 14-34 20-50ZM167 60c12 14 15 34 9 52-8-14-14-34-20-50Z" fill="#B9BEC8"/>`,
  couronne: `<path d="M46 42 34-8l34 24L100-14l32 30 34-24-12 50C128 30 72 30 46 42Z" fill="#FFC400" stroke="#120C0A" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="18" r="7" fill="#1238C8"/>`,
};

/* humeur : "content" (sourire en coin), "clin" (clin d'œil), "ravi" (grand sourire) */
function singe(rang = 0, humeur = "content") {
  const c = PEAU, tenue = TENUES[rang] || [], cache = tenue.some((x) => x.startsWith("lunettes"));
  const met = (...noms) => noms.filter((n) => tenue.includes(n)).map((n) => ACCESSOIRES[n]).join("");
  const oeil = (x) => `<path d="M${x - 15} 92q15-11 30 0-4 11-15 11t-15-11Z" fill="#F6E7CF"/><circle cx="${x + 2}" cy="94" r="7.5" fill="#A65A16"/><circle cx="${x + 2}" cy="94" r="3.8" fill="${c.trait}"/><circle cx="${x + 5}" cy="91" r="2" fill="#fff"/><path d="M${x - 17} 93q17-15 34 0" fill="none" stroke="${c.trait}" stroke-width="5" stroke-linecap="round"/>`;
  const ferme = (x) => `<path d="M${x - 15} 95q15 9 29-3" fill="none" stroke="${c.trait}" stroke-width="6" stroke-linecap="round"/><path d="m${x + 17} 86 6-4M${x + 19} 95h7" stroke="${c.ombre}" stroke-width="3.5" stroke-linecap="round"/>`;
  const rieur = (x) => `<path d="M${x - 14} 97q14-15 28 0" fill="none" stroke="${c.trait}" stroke-width="6" stroke-linecap="round"/>`;
  const yeux = cache ? "" : humeur === "ravi" ? rieur(73) + rieur(127) : oeil(73) + (humeur === "clin" ? ferme(127) : oeil(127));
  const bouche = humeur === "ravi"
    ? `<path d="M66 139c18 9 50 9 68 0-2 25-16 37-34 37s-32-12-34-37Z" fill="${c.trait}"/><path d="M70 142c18 7 42 7 60 0l-3 10c-16 5-38 5-54 0Z" fill="#FFF8EA"/><path d="M82 168c8-8 28-8 36 0-10 8-26 8-36 0Z" fill="${c.levre}"/>`
    : `<path d="M72 146c14 9 40 6 60-9-4 19-16 27-32 27-13 0-23-6-28-18Z" fill="${c.levre}"/><path d="M68 143c18 12 44 8 68-10" fill="none" stroke="${c.trait}" stroke-width="5" stroke-linecap="round"/><path d="M137 126q5 5 3 12" fill="none" stroke="${c.ombre}" stroke-width="4" stroke-linecap="round"/>`;
  return `<svg class="singe" viewBox="0 -16 200 208" aria-hidden="true">
    <path d="M100 20C86 4 54 6 38 28 20 38 12 58 15 78L3 88l11 8-9 16 14 4-6 17 16 1c4 26 30 54 71 54s67-28 71-54l16-1-6-17 14-4-9-16 11-8-12-10c3-20-5-40-23-50C146 6 114 4 100 20Z" fill="${c.poil}"/>
    <path d="M94 26C80 16 58 20 46 36M88 36C74 30 58 34 50 46M106 26c14-10 36-6 48 10M112 36c14-6 30-2 38 10" fill="none" stroke="${c.reflet}" stroke-width="4" stroke-linecap="round"/>
    ${met("tempes")}
    <ellipse cx="25" cy="98" rx="13" ry="17" fill="${c.visage}"/><ellipse cx="175" cy="98" rx="13" ry="17" fill="${c.ombre}"/><path d="M21 90q9 6 3 17M179 90q-9 6-3 17" fill="none" stroke="${c.trait}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M100 60C86 46 54 50 45 74c-5 16 2 30 11 38-6 38 14 68 44 68s50-30 44-68c9-8 16-22 11-38-9-24-41-28-55-14Z" fill="${c.visage}"/>
    <path d="M118 54c18-3 33 6 37 20 5 16-2 30-11 38 6 38-14 68-44 68 26-14 34-40 28-70-3-18 0-38-10-56Z" fill="${c.ombre}"/>
    <path d="M100 112c-26 0-40 14-40 32 0 22 18 34 40 34s40-12 40-34c0-18-14-32-40-32Z" fill="${c.museau}"/>
    <path d="M84 122c2-14 30-14 32 0 1 8-9 8-16 5-7 3-17 3-16-5Z" fill="${c.ombre}"/><path d="M89 122q4-4 7 1M104 123q3-5 7-1" fill="none" stroke="${c.trait}" stroke-width="5" stroke-linecap="round"/>
    ${yeux}
    ${cache ? "" : `<path d="M50 82C60 70 82 70 95 84" fill="none" stroke="${c.poil}" stroke-width="10" stroke-linecap="round"/><path d="M105 80c12-16 34-19 45-8" fill="none" stroke="${c.poil}" stroke-width="10" stroke-linecap="round"/>`}
    ${bouche}${met("lunettes", "lunettesOr", "bandeau", "casquette", "casque", "anneau", "couronne")}</svg>`;
}

/* Une main posée sur le bord de la carte */
const main = (cote) => `<svg class="main ${cote}" viewBox="0 0 60 44" aria-hidden="true"><path d="M3 30C1 6 18 0 30 0s29 6 27 30Z" fill="${PEAU.poil}"/>${[9, 23, 37, 51].map((x) => `<rect x="${x - 7}" y="15" width="14" height="27" rx="7" fill="${PEAU.visage}" stroke="${PEAU.trait}" stroke-width="2.5"/>`).join("")}</svg>`;

/* La banane : mûre quand c'est fait, verte quand c'est prévu, vide quand ça n'a pas eu lieu */
function banane(etat = "mure") {
  const [f, o, b] = { mure: ["#FFD21F", "#F0A80C", "#5A3413"], verte: ["#8CC63F", "#5E9C27", "#33561A"], vide: ["none", "none", "#B7A98F"] }[etat];
  const t = etat === "vide" ? `stroke="${b}" stroke-width="5" stroke-dasharray="9 8"` : `stroke="${b}" stroke-width="5"`;
  return `<svg class="banane ${etat}" viewBox="0 0 100 100" aria-hidden="true"><path d="M22 14C14 54 38 88 82 86c8 0 11-9 4-13C62 64 46 46 42 14c-1-8-18-9-20 0Z" fill="${f}" ${t} stroke-linejoin="round"/>${etat === "vide" ? "" : `<path d="M30 22c-2 30 14 54 46 58" stroke="${o}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M23 15c4-6 15-6 19 0l-1-9c-5-4-13-4-17 0Z" fill="${b}"/>`}</svg>`;
}

/* L'étiquette de fruit collée sur ce qui est fait */
const etiquette = () => `<svg class="etiquette" viewBox="0 0 64 56" aria-hidden="true"><ellipse cx="32" cy="28" rx="30" ry="25" fill="#1238C8"/><ellipse cx="32" cy="28" rx="25" ry="20" fill="none" stroke="#fff" stroke-width="2.5"/><path d="m20 28 9 9 16-18" fill="none" stroke="#FFD21F" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const TRACES = {
  accueil: "M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4Z",
  calendrier: "M4 6h16v14H4ZM4 10.5h16M8.5 3.5V8M15.5 3.5V8",
  exercices: "M3 9.5v5M6.5 6.5v11M17.5 6.5v11M21 9.5v5M6.5 12h11",
  stats: "M5 20v-7M12 20V4M19 20v-11",
  retour: "M15 5l-7 7 7 7", suivant: "M9 5l7 7-7 7", plus: "M12 5v14M5 12h14", moins: "M5 12h14",
  fermer: "M6 6l12 12M18 6 6 18", chercher: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16.2 16.2 21 21",
  reglages: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5", bas: "M5 9l7 7 7-7", coche: "M5 12.5l5 5L19.5 7",
};
const icone = (n) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACES[n]}"/></svg>`;
