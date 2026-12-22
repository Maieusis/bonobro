/* Le chimpanzé de l'accueil, en vrai film. Il se la coule douce sur le bord de la carte de la semaine,
   se redresse, s'étire, se recouche, et mange sa banane quand on le touche.
   Chaque film empile deux images : les couleurs en haut, la découpe en bas. La carte graphique les réunit.
   Les cadres sont en points de l'image allongée : [gauche, haut, largeur, hauteur]. Le bord de la carte est à 415. */
const FILMS = {
  allonge: { cadre: [110, 50, 992, 660] },
  banane: { cadre: [110, 30, 1000, 690] },
  assoit: { cadre: [108.8, -130.7, 996.8, 846] },
  etire: { cadre: [-98, -168.5, 1362.6, 883.9] },
  recouche: { cadre: [108.8, -130.7, 996.8, 846] },
};
const SCENE = { x: -99, y: -172, l: 1364, h: 892 };
const PEINTRE = {
  points: "attribute vec2 p;uniform vec4 c;varying vec2 t;void main(){t=vec2(p.x,1.-p.y);gl_Position=vec4(c.xy+p*c.zw,0,1);}",
  couleurs: "precision mediump float;varying vec2 t;uniform sampler2D f;void main(){float y=clamp(t.y,.002,.998)*.5;float a=smoothstep(.05,.95,texture2D(f,vec2(t.x,y+.5)).r);gl_FragColor=vec4(texture2D(f,vec2(t.x,y)).rgb*a,a);}",
};

const chimp = (() => {
  const toile = document.createElement("canvas"), lecteurs = {};
  toile.width = SCENE.l; toile.height = SCENE.h; toile.setAttribute("aria-hidden", "true");
  let gl, place, etat = "allonge", suite = [], tours = 0, prevus = 2, boucle = 0, montre = false;

  function preparer() {
    if (gl !== undefined) return gl;
    gl = toile.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false }) || null;
    if (!gl) return null;
    const pr = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, PEINTRE.points], [gl.FRAGMENT_SHADER, PEINTRE.couleurs]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    place = gl.getUniformLocation(pr, "c");
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [q, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
    toile.addEventListener("webglcontextlost", () => { gl = undefined; toile.classList.remove("vu"); });
    return gl;
  }
  /* Le film est chargé en entier avant de jouer : il ne s'arrête jamais en route, même sans réseau */
  function lecteur(nom) {
    return lecteurs[nom] ??= (async () => {
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.preload = "auto";
      const f = `films/${nom}.webm`, ouvrir = (src) => new Promise((ok, non) => { v.onloadeddata = ok; v.onerror = non; v.src = src; v.load(); });
      try { const r = await fetch(f); if (!r.ok) throw new Error(f); await ouvrir(URL.createObjectURL(await r.blob())); }
      catch { await ouvrir(f); }
      v.onended = () => { if (etat === nom) enchainer(); };
      return v;
    })().catch((e) => { delete lecteurs[nom]; throw e; });
  }
  function peindre(v, nom) {
    if (!preparer() || v.readyState < 2) return;
    const [x, y, l, h] = FILMS[nom].cadre;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    gl.uniform4f(place, (x - SCENE.x) / SCENE.l * 2 - 1, 1 - (y + h - SCENE.y) / SCENE.h * 2, l / SCENE.l * 2, h / SCENE.h * 2);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!montre) { montre = true; toile.classList.add("vu"); }
  }
  const visible = () => toile.isConnected && !document.hidden && !calme.matches && !feuilles.length;
  async function jouer(nom) {
    const n = ++boucle;
    try {
      const v = await lecteur(nom);
      if (n !== boucle || !visible()) return;
      etat = nom;
      if (v.ended || v.currentTime >= v.duration - .05) v.currentTime = 0;
      await v.play();
      let dernier = -1;
      const image = () => {
        if (n !== boucle) return v.pause();
        if (!visible()) { v.pause(); return; }
        if (v.currentTime !== dernier && !v.seeking) { dernier = v.currentTime; peindre(v, nom); }
        requestAnimationFrame(image);
      };
      image();
    } catch { if (n === boucle && nom !== "allonge") { suite = []; etat = "allonge"; jouer("allonge"); } }
  }
  /* Un film se termine : la suite prévue, ou encore un tour allongé, ou il se redresse */
  function enchainer() {
    if (suite.length) return jouer(suite.shift());
    if (etat !== "allonge") { tours = 0; prevus = 2 + Math.floor(Math.random() * 2); return jouer("allonge"); }
    if (++tours >= prevus && !$("#bulle") && !vexe()) { suite = ["etire", "recouche"]; return jouer("assoit"); }
    jouer("allonge");
  }
  const reprendre = () => { if (visible()) jouer(etat); };
  addEventListener("visibilitychange", reprendre, true);
  return {
    /* Pose le film dans l'accueil, ou le retrouve là où il en était */
    installer() { const c = $("#chimp"); if (!c) return; if (toile.parentNode !== c) c.append(toile); reprendre(); },
    reprendre,
    allonge: () => etat === "allonge" || etat === "banane",
    etat: () => etat,
    /* Vrai si la banane part tout de suite */
    banane() { if (etat !== "allonge" || calme.matches || !montre) return false; suite = []; tours = 0; jouer("banane"); return true; },
    montrer(nom, ...apres) { suite = apres; jouer(nom); },
  };
})();
