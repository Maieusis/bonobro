/* Le chimpanzé de l'accueil, en vrai film. Il se la coule douce sur le bord de la carte de la semaine,
   se redresse une fois de temps en temps, s'étire, se recouche, et mange sa banane après une séance. Il garde ce qu'il porte.
   Chaque film empile deux images : les couleurs en haut, la découpe en bas. La carte graphique les réunit.
   Les cadres sont en points de la scène : [gauche, haut, largeur, hauteur]. Le bord de la carte est à 415. */
const FILMS = {
  allonge: { cadre: [195, -46, 900, 720] },
  jambe: { cadre: [195, -46, 900, 720] },
  banane: { cadre: [5, -46, 1090, 720] },
  assoit: { cadre: [195, -94, 976, 768] },
  etire: { cadre: [341, -46, 944, 720] },
  recouche: { cadre: [195, -94, 976, 768] },
};
const SCENE = { x: -99, y: -172, l: 1364, h: 892 };
const PEINTRE = {
  points: "attribute vec2 p;uniform vec4 c;varying vec2 t;void main(){t=vec2(p.x,1.-p.y);gl_Position=vec4(c.xy+p*c.zw,0,1);}",
  /* Entre deux images du film (g puis f), on montre un mélange des deux (n) : le mouvement reste doux quel que soit le rythme de l'écran */
  couleurs: "precision mediump float;varying vec2 t;uniform sampler2D f,g;uniform float n;vec4 lire(sampler2D s){float y=clamp(t.y,.002,.998)*.5;float a=smoothstep(.05,.95,texture2D(s,vec2(t.x,y+.5)).r);return vec4(texture2D(s,vec2(t.x,y)).rgb*a,a);}void main(){gl_FragColor=n<.999?mix(lire(g),lire(f),n):lire(f);}",
  /* Un accessoire : tourné et posé (o), limité à un côté de son image (k), et caché là où passe la tête (e, dans le repère de la tête) */
  placer: "attribute vec2 p;uniform vec4 m,o,s;varying vec2 t,q;void main(){t=p;vec2 a=p*m.xy;q=vec2(o.x*a.x-o.y*a.y+o.z,o.y*a.x+o.x*a.y+o.w);gl_Position=vec4((q.x-s.x)/s.z*2.-1.,1.-(q.y-s.y)/s.w*2.,0,1);}",
  accessoire: "precision mediump float;varying vec2 t;varying highp vec2 q;uniform sampler2D f;uniform vec2 k;uniform highp vec4 e;uniform float v;void main(){highp vec2 d=q-e.zw;highp float n=dot(e.xy,e.xy);d=vec2(e.x*d.x+e.y*d.y,e.x*d.y-e.y*d.x)/n;float h=v>.5?smoothstep(.95,1.03,length((d-vec2(283.,153.))/vec2(77.,105.))):1.;gl_FragColor=texture2D(f,t)*(t.x>=k.x&&t.x<=k.y?h:0.);}",
};
/* Taille des images d'accessoires, la même que celle du chimpanzé assis */
const PARURE = { l: 560, h: 795 };

/* Envoie l'image du film à la carte graphique. Une bobine donne une image décodée, que certains téléphones veulent d'abord voir sur une toile. */
let relais;
function verser(gl, v) {
  const im = v instanceof Bobine ? v.image : v, envoyer = (x) => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, x);
  if (im === v) return envoyer(v);
  if (!relais) try { envoyer(im); if (!gl.getError()) return; } catch { /* on passe par la toile */ }
  relais ??= document.createElement("canvas").getContext("2d");
  const l = v.videoWidth, h = v.videoHeight;
  if (relais.canvas.width !== l || relais.canvas.height !== h) Object.assign(relais.canvas, { width: l, height: h });
  relais.drawImage(im, 0, 0, l, h);
  envoyer(relais.canvas);
}

/* Une surface où peindre un film : renvoie une fonction (vidéo, [x, y, largeur, hauteur]) en repère de la carte graphique.
   Sa fonction poser(image, { o, cote, tete }) ajoute un accessoire par-dessus. */
function peintre(toile) {
  const gl = toile.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl || gl.isContextLost()) return null;
  const programme = (points, couleurs) => {
    const pr = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, points], [gl.FRAGMENT_SHADER, couleurs]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
    return pr;
  };
  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [q, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
    return t;
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const pr = programme(PEINTRE.points, PEINTRE.couleurs), [place, melange, avant] = ["c", "n", "g"].map((n) => gl.getUniformLocation(pr, n)), films = [texture()], images = new Map();
  let pa, u, versees = 0;
  /* part : où on en est entre l'image d'avant et celle-ci, de 0 à 1. neuve : le film a donné une nouvelle image. */
  const peindre = (v, cadre, part, neuve = true) => {
    gl.useProgram(pr); gl.disable(gl.BLEND);
    if (neuve || !versees) {
      if (part != null) { films.unshift(films[1] ?? texture()); films.length = 2; }
      gl.bindTexture(gl.TEXTURE_2D, films[0]); verser(gl, v); versees++;
    }
    if (part == null || versees < 2) part = 1;
    if (films[1]) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, films[1]); gl.uniform1i(avant, 1); gl.activeTexture(gl.TEXTURE0); }
    gl.bindTexture(gl.TEXTURE_2D, films[0]);
    gl.uniform1f(melange, part);
    gl.uniform4f(place, ...cadre);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  peindre.poser = (image, { o, cote = [0, 1], tete }) => {
    if (!pa) { pa = programme(PEINTRE.placer, PEINTRE.accessoire); u = Object.fromEntries([..."mosfkev"].map((n) => [n, gl.getUniformLocation(pa, n)])); }
    gl.useProgram(pa); gl.enable(gl.BLEND);
    if (images.has(image)) gl.bindTexture(gl.TEXTURE_2D, images.get(image));
    else {
      images.set(image, texture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    gl.uniform4f(u.m, PARURE.l, PARURE.h, 0, 0); gl.uniform4f(u.o, ...o); gl.uniform4f(u.s, SCENE.x, SCENE.y, SCENE.l, SCENE.h);
    gl.uniform2f(u.k, ...cote); gl.uniform1f(u.v, tete ? 1 : 0); gl.uniform4f(u.e, ...(tete ?? [1, 0, 0, 0]));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  return peindre;
}
/* Android lit les films en webm, l'iPhone préfère le mp4. Si l'un ne passe pas, on essaie l'autre. */
const POMME = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && !/Chrome|Firefox/.test(navigator.userAgent));
const FORMATS = POMME ? ["mp4", "webm"] : ["webm", "mp4"];
/* L'iPhone met en pause un film qui n'est pas dans la page : ils sont rangés dans un coin, invisibles */
const coulisses = document.createElement("div");
coulisses.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:.01;pointer-events:none;z-index:-1";
coulisses.setAttribute("aria-hidden", "true");
document.body.append(coulisses);
const ecran = () => { const v = document.createElement("video"); v.muted = v.playsInline = true; for (const a of ["muted", "playsinline"]) v.setAttribute(a, ""); v.preload = "auto"; if (POMME) { v.style.cssText = "position:absolute;width:2px;height:2px"; coulisses.append(v); } return v; };
/* Quand le téléphone économise sa batterie, un film attend parfois un premier geste. On prépare alors tous les écrans pendant ce geste. */
const permis = [];
let refuse = false, erreurFilm = "";
function noter(e) { erreurFilm = `${e?.name ?? ""} ${e?.message ?? e?.type ?? ""}`.trim(); if (e?.name === "NotAllowedError") refuse = true; }
for (const g of ["touchend", "click"]) addEventListener(g, () => {
  if (!refuse) return;
  refuse = false;
  for (const v of ouverts) if (v.paused) v.play().then(() => { if (!v.voulu) v.pause(); }).catch(() => {});
  while (permis.length < 12) { const v = ecran(); v.load(); permis.push(v); }
  setTimeout(() => { poserFilms(); chimp.reprendre(); }, 60);
}, { capture: true, passive: true });
const ouverts = [];
/* L'instant de l'image vraiment affichée. Le compteur du film a parfois quelques images d'avance, et le chapeau se poserait à côté de la tête. */
function instant(v) {
  if (v.requestVideoFrameCallback && !v.suivi) {
    v.suivi = true;
    const noterImage = (_, image) => { v.vue = image.mediaTime; v.vueA = performance.now(); v.requestVideoFrameCallback(noterImage); };
    v.requestVideoFrameCallback(noterImage);
  }
  return performance.now() - (v.vueA ?? -1e9) < 250 ? v.vue : v.currentTime;
}
/* Le film est chargé en entier avant de jouer : il ne s'arrête jamais en route, même sans réseau */
async function ouvrirFilm(nom) {
  if (POMME && bobinesPossibles()) try {
    const r = await fetch(`films/${nom}.mp4`);
    if (r.ok) return await ouvrirBobine(await r.arrayBuffer());
  } catch (e) { noter(e); }
  const v = permis.pop() ?? ecran();
  const ouvrir = (src) => new Promise((ok, non) => {
    const fin = setTimeout(() => non(new Error("trop long")), 9000), clore = (f) => (e) => { clearTimeout(fin); v.onloadedmetadata = v.onloadeddata = v.onerror = null; f(e); };
    /* L'iPhone n'annonce que la durée du film tant qu'il n'a pas commencé */
    v.onloadeddata = clore(ok); if (POMME) v.onloadedmetadata = v.onloadeddata; v.onerror = clore(() => non(v.error ?? new Error("illisible")));
    v.src = src;
  });
  let erreur;
  for (const format of FORMATS) {
    const f = `films/${nom}.${format}`;
    for (const source of [async () => { const r = await fetch(f); if (!r.ok) throw new Error(f); return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: `video/${format}` })); }, async () => f]) {
      try { await ouvrir(await source()); ouverts.push(v); return v; } catch (e) { erreur = e; noter(e); }
    }
  }
  throw erreur;
}

/* Les autres singes : un petit film chacun. Une seule surface de la carte graphique les peint tous,
   puis chaque image est recopiée sur sa toile. Un téléphone n'accepte que quelques surfaces à la fois. */
const ATELIER = { l: 720, h: 520 };
let atelier;
/* Un téléphone peut couper un film ou la carte graphique sans prévenir. Toutes les secondes, on vérifie que ça bouge encore. */
const FIGE = 2500, veilles = [];
setInterval(() => { for (const f of veilles) f(); }, 1000);
function jeter(v) { v.onended = null; v.pause(); v.removeAttribute("src"); v.load(); v.remove(); const i = ouverts.indexOf(v); if (i >= 0) ouverts.splice(i, 1); }
const regard = new IntersectionObserver((l) => { for (const e of l) { e.target.loin = !e.isIntersecting; if (e.isIntersecting) e.target.projecteur.jouer(); } });
let peindreAtelier;
/* Les accessoires, chargés une fois */
const accessoires = {};
const accessoire = (id) => { const i = accessoires[id] ??= Object.assign(new Image(), { src: `images/boutique/${id}.webp` }); return i.complete && i.naturalWidth ? i : null; };
/* L'orang-outan : ce qu'il porte suit sa tête, image par image */
function habiller(c, poses, temps) {
  const porte = surLui("orang");
  if (!porte.length) return;
  const n = poses.length / 4, i = Math.max(0, Math.min(n - 1, temps * 24)), a = Math.floor(i), b = Math.min(n - 1, a + 1);
  const [p, q, x, y] = [0, 1, 2, 3].map((k) => (poses[a * 4 + k] * (1 - i + a) + poses[b * 4 + k] * (i - a)) / (k < 2 ? 1e4 : 10));
  c.setTransform(p, q, -q, p, x, y);
  for (const id of porte) { const im = accessoire(id); if (im) c.drawImage(im, 0, 0); }
  c.setTransform(1, 0, 0, 1, 0, 0);
}
/* rythme : vitesse du film. programme : donne le film à jouer après celui qui se termine, à la place d'une boucle. */
function projecteur(nom, { boucle = true, rythme = 1, programme } = {}) {
  const toile = document.createElement("canvas"), c = toile.getContext("2d");
  const bobines = {};
  let v, tour = 0, tourne = false, vuA = 0, essais = 0;
  toile.className = "film"; toile.setAttribute("aria-hidden", "true");
  const visible = () => toile.isConnected && !toile.loin && !document.hidden && !calme.matches && !(feuilles.length && !toile.closest("#feuilles"));
  function peindre() {
    if (!peindreAtelier) {
      const a = atelier = Object.assign(document.createElement("canvas"), { width: ATELIER.l, height: ATELIER.h });
      a.addEventListener("webglcontextlost", () => { if (a === atelier) peindreAtelier = null; }, { once: true });
      peindreAtelier = peintre(a);
    }
    if (!peindreAtelier || v.readyState < 2) return;
    const l = v.videoWidth, h = v.videoHeight / 2;
    if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
    peindreAtelier(v, [-1, 1 - h / ATELIER.h * 2, l / ATELIER.l * 2, h / ATELIER.h * 2]);
    c.clearRect(0, 0, l, h); c.drawImage(atelier, 0, 0, l, h, 0, 0, l, h);
    if (POSES_ORANG[nom]) habiller(c, POSES_ORANG[nom], instant(v));
    toile.classList.add("vu"); vuA = performance.now(); essais = 0;
  }
  const p = toile.projecteur = {
    toile,
    pret: async () => { v = await (bobines[nom] ??= ouvrirFilm(nom).catch((e) => { delete bobines[nom]; throw e; })); },
    /* Le film devrait tourner, mais plus aucune image n'arrive : on le relance, puis on le recharge si ça ne suffit pas */
    veiller() {
      if (!tourne || !visible()) { vuA = performance.now(); return; }
      if (!v || refuse || performance.now() - vuA < FIGE) return;
      vuA = performance.now(); tour++; tourne = false;
      if (++essais % 3 === 2) { delete bobines[nom]; jeter(v); v = null; }
      p.jouer();
    },
    /* Repart du début, ou d'un autre moment en secondes */
    caler(t = 0) { if (v) v.currentTime = t; },
    async jouer() {
      if (tourne || !visible()) return;
      tourne = true; vuA = performance.now();
      const n = ++tour;
      try {
        await p.pret();
        if (n !== tour) return;
        vuA = performance.now();
        v.loop = boucle && !programme; v.defaultPlaybackRate = v.playbackRate = rythme;
        if (programme && v.ended) v.currentTime = 0;
        v.voulu = true;
        await v.play();
        let dernier = -1;
        const image = () => {
          if (n !== tour) return;
          if (!visible()) { v.voulu = false; v.pause(); tourne = false; return; }
          const t = instant(v);
          if (t !== dernier && !v.seeking) { dernier = t; peindre(); }
          if (v.ended) { v.voulu = false; tourne = false; if (programme) { nom = programme(nom); p.jouer(); } return; }
          requestAnimationFrame(image);
        };
        image();
      } catch (e) { noter(e); if (n === tour && refuse) tourne = false; }
    },
  };
  veilles.push(p.veiller);
  regard.observe(toile);
  return p;
}
/* Partout où une page contient data-film="nom", le film se pose dessus l'image. S'il y en a deux, il va sur celle du dessus. */
const FILMS_POSES = {};
/* L'orang-outan reste tranquille, et lève le doigt une fois de temps en temps */
let repos = 2;
const PROGRAMMES = { orang: (fini) => fini === "orang" ? (repos = 3 + Math.floor(Math.random() * 3), "orang-calme") : --repos > 0 ? "orang-calme" : "orang" };
function poserFilms() {
  const places = {};
  for (const e of document.querySelectorAll("[data-film]")) places[e.dataset.film] = e;
  for (const [nom, e] of Object.entries(places)) {
    const p = FILMS_POSES[nom] ??= PROGRAMMES[nom] ? projecteur(nom + "-calme", { programme: PROGRAMMES[nom] }) : projecteur(nom);
    if (p.toile.parentNode !== e) e.append(p.toile);
    p.jouer();
  }
}
new MutationObserver(poserFilms).observe(document.body, { childList: true, subtree: true });
document.addEventListener("visibilitychange", () => { if (!document.hidden) poserFilms(); });

const REPOS = ["jambe", "allonge"];
/* Il est tranquille : il balance sa jambe, bouge la tête et les bras de temps en temps, et se redresse rarement. Le tout sans se presser. */
const RYTHME = { banane: 1 }, AU_CALME = .82;
const DELAIS = { geste: [35e3, 6e4], assis: [12e4, 2e5] };
/* Allongé, il tourne la tête de côté : un chapeau ou des lunettes ne suivraient pas. Il reste alors à balancer sa jambe. */
const coiffe = () => tenue().some((id) => id !== "tatouage" && id !== "chaine");
const chimp = (() => {
  const neuve = () => { const t = document.createElement("canvas"); t.width = SCENE.l; t.height = SCENE.h; t.setAttribute("aria-hidden", "true"); return t; };
  const lecteurs = {};
  let toile = neuve(), actif = null, vuA = 0, essais = 0;
  let gl, etat = REPOS[0], suite = [], boucle = 0, montre = false;
  const plusTard = (quoi) => performance.now() + DELAIS[quoi][0] + Math.random() * (DELAIS[quoi][1] - DELAIS[quoi][0]);
  let gesteA = plusTard("geste"), assisA = plusTard("assis");

  function preparer() {
    if (gl) return gl;
    /* La carte graphique a lâché : une toile neuve prend la place de l'ancienne */
    if (gl === null) { const t = neuve(); toile.replaceWith(t); toile = t; montre = false; }
    const t = toile;
    t.addEventListener("webglcontextlost", () => { if (t === toile) gl = null; }, { once: true });
    return gl = peintre(t);
  }
  const lecteur = (nom) => lecteurs[nom] ??= ouvrirFilm(nom).then((v) => { v.onended = () => { if (etat === nom) enchainer(); }; return v; }).catch((e) => { delete lecteurs[nom]; throw e; });
  function peindre(v, nom, temps, part, neuve) {
    if (!preparer() || v.readyState < 2) return;
    const [x, y, l, h] = FILMS[nom].cadre;
    const porte = parure(nom, temps);
    gl(v, [(x - SCENE.x) / SCENE.l * 2 - 1, 1 - (y + h - SCENE.y) / SCENE.h * 2, l / SCENE.l * 2, h / SCENE.h * 2], part, neuve);
    for (const p of porte) gl.poser(...p);
    vuA = performance.now(); essais = 0;
    if (!montre) { montre = true; toile.classList.add("vu"); }
  }
  /* Ce qu'il porte, à la bonne place pour cette image du film. Recouché, c'est assis à l'envers. */
  function parure(nom, temps) {
    const porte = tenue(), envers = nom === "recouche", poses = POSES[envers ? "assoit" : nom];
    if (!porte.length || !poses) return [];
    const n = poses.t.length / 4, i = Math.max(0, Math.min(n - 1, (envers ? 192 - temps * 24 - 1 : temps * 24) / 2)), a = Math.floor(i), b = Math.min(n - 1, a + 1);
    const lire = (q) => { const l = poses[q] ?? poses.t; return [0, 1, 2, 3].map((k) => (l[a * 4 + k] * (1 - i + a) + l[b * 4 + k] * (i - a)) / (k < 2 ? 1000 : 2)); };
    const tete = lire("t"), l = [], poser = (id, q, reste) => { const im = porte.includes(id) && accessoire(id); if (im) l.push([im, { o: lire(q), ...reste }]); };
    if (poses.b) { poser("tatouage", "b", { tete }); poser("chaine", "b", { tete }); }
    /* Allongé, sa main cache l'oreille de droite */
    poser("boucles", "g", { cote: [0, .5] });
    if (poses.d && i > 18) poser("boucles", "d", { cote: [.5, 1] });
    poser("lunettes", "t");
    for (const id of ["casquette", "chapeau", "bonnet"]) poser(id, "t");
    return l;
  }
  /* Il est sur le bandeau de l'accueil, ou sur la carte de la fête quand une séance vient d'être validée */
  const visible = () => toile.isConnected && !document.hidden && !calme.matches && !(feuilles.length && !toile.closest("#feuilles"));
  async function jouer(nom) {
    const n = ++boucle;
    try {
      const v = await lecteur(nom);
      if (n !== boucle || !visible()) return;
      etat = nom; vuA = performance.now();
      /* Un seul film à la fois. Redemander celui qui tourne ne doit surtout pas l'arrêter. */
      if (actif && actif !== v) { actif.voulu = false; actif.pause(); }
      actif = v;
      if (v.ended || v.currentTime >= v.duration - .05) v.currentTime = 0;
      v.voulu = true; v.defaultPlaybackRate = v.playbackRate = RYTHME[nom] ?? AU_CALME;
      await v.play();
      /* L'horloge avance avec l'écran, et on montre le film avec une image de retard pour toujours avoir de quoi mélanger */
      let a = -1, b = -1, horloge = 0, avant = 0;
      const suivante = (quand) => {
        if (n !== boucle) return;
        if (!visible()) { v.voulu = false; v.pause(); return; }
        const t = instant(v), neuve = t !== b && !v.seeking;
        horloge += avant && quand ? Math.min(.1, (quand - avant) / 1000) * v.playbackRate : 0; avant = quand;
        if (neuve) { a = b < 0 || t < b || t - b > .2 ? t : b; b = t; }
        const ecart = b - horloge;
        horloge += Math.abs(ecart) > .08 ? ecart : ecart * .06;
        /* Une bobine sait exactement où elle en est. Pour une vidéo, l'horloge suit les images d'une demi-image en moyenne. */
        const part = b > a ? Math.max(0, Math.min(1, v instanceof Bobine ? (v.t - b) / (b - a) : (horloge - b) / (b - a) + .5)) : 1;
        if (b >= 0) peindre(v, nom, a + (b - a) * part, part, neuve);
        requestAnimationFrame(suivante);
      };
      suivante();
    } catch (e) { noter(e); if (n === boucle && e?.name !== "NotAllowedError" && nom !== "allonge") { suite = []; etat = "allonge"; jouer("allonge"); } }
  }
  /* Un film se termine : la suite prévue, ou encore un tour allongé, ou de temps en temps il bouge */
  function enchainer() {
    const t = performance.now();
    if (suite.length) return jouer(suite.shift());
    if (!REPOS.includes(etat)) return jouer("jambe");
    /* Il s'étire la tête en arrière : ses lunettes ou son chapeau ne suivraient pas, il s'en passe */
    if (t > assisA && !$("#bulle")) { assisA = plusTard("assis"); gesteA = plusTard("geste"); suite = coiffe() ? ["recouche"] : ["etire", "recouche"]; return jouer("assoit"); }
    if (t > gesteA && !coiffe()) { gesteA = plusTard("geste"); return jouer("allonge"); }
    jouer("jambe");
  }
  /* Même surveillance que pour les autres singes */
  veilles.push(() => {
    if (!visible() || !actif || refuse) { vuA = performance.now(); return; }
    if (performance.now() - vuA < FIGE) return;
    vuA = performance.now();
    if (actif.ended) return enchainer();
    if (++essais % 3 === 2) { delete lecteurs[etat]; jeter(actif); actif = null; }
    jouer(etat);
  });
  const reprendre = () => { if (visible()) jouer(etat); };
  addEventListener("visibilitychange", reprendre, true);
  return {
    /* Pose le film dans l'accueil, ou le retrouve là où il en était */
    installer(film) { const c = $("#chimp-fete") || $("#chimp"); if (!c) return; if (toile.parentNode !== c) c.append(toile); if (film !== "banane" || !this.banane()) reprendre(); },
    reprendre,
    allonge: () => REPOS.includes(etat) || etat === "banane",
    etat: () => etat,
    /* Vrai si la banane part tout de suite */
    /* Avec sa chaîne, il ne mange pas : la banane passerait derrière */
    banane() { if (!REPOS.includes(etat) || tenue().some((id) => id === "tatouage" || id === "chaine") || calme.matches || !montre) return false; suite = []; jouer("banane"); return true; },
    montrer(nom, ...apres) { suite = apres; jouer(nom); },
  };
})();
