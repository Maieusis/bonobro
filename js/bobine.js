/* Un film lu image par image, sans la balise vidéo. L'iPhone refuse souvent de lancer une vidéo à l'ouverture de l'appli
   (batterie faible, retour dans l'appli) tant qu'on n'a pas touché l'écran. Ici, c'est l'appli qui décode et qui choisit l'image.
   Une bobine se manipule comme une vidéo : play, pause, currentTime, ended, loop, playbackRate. L'image à peindre est dans .image */

/* Ouvre un fichier mp4 et renvoie la liste de ses images */
function demonter(tampon) {
  const d = new DataView(tampon), mot = (p) => String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3));
  const boites = (a, b) => {
    const l = {};
    for (let p = a; p + 8 <= b;) {
      let n = d.getUint32(p), debut = p + 8;
      if (n === 1) { n = Number(d.getBigUint64(p + 8)); debut = p + 16; } else if (n === 0) n = b - p;
      if (n < 8) break;
      (l[mot(p + 4)] ??= []).push([debut, Math.min(p + n, b)]);
      p += n;
    }
    return l;
  };
  const trouver = (zone, ...noms) => noms.reduce((z, n) => z && boites(...z)[n]?.[0], zone);
  const moov = trouver([0, tampon.byteLength], "moov");
  const piste = moov && boites(...moov).trak?.find((t) => { const h = trouver(t, "mdia", "hdlr"); return h && mot(h[0] + 8) === "vide"; });
  if (!piste) throw new Error("mp4");
  const mdhd = trouver(piste, "mdia", "mdhd"), echelle = d.getUint32(mdhd[0] + (d.getUint8(mdhd[0]) ? 20 : 12)), table = trouver(piste, "mdia", "minf", "stbl"), T = boites(...table);
  const lire = (nom, champs, saut = 8) => { const z = T[nom]?.[0]; if (!z) return null; const n = d.getUint32(z[0] + saut - 4); return Array.from({ length: n }, (_, i) => champs(z[0] + saut + i * champs.taille)); };
  const paire = Object.assign((p) => [d.getUint32(p), d.getInt32(p + 4)], { taille: 8 }), un = Object.assign((p) => d.getUint32(p), { taille: 4 }), trois = Object.assign((p) => [d.getUint32(p), d.getUint32(p + 4)], { taille: 12 }), long = Object.assign((p) => Number(d.getBigUint64(p)), { taille: 8 });
  /* Le format des images */
  const e = T.stsd[0][0] + 8, genre = mot(e + 4), largeur = d.getUint16(e + 32), hauteur = d.getUint16(e + 34), detail = boites(e + 86, e + d.getUint32(e)), hex = (p) => d.getUint8(p).toString(16).padStart(2, "0");
  const reglage = { codedWidth: largeur, codedHeight: hauteur };
  if (genre === "avc1") { const [a, b] = detail.avcC[0]; reglage.codec = `avc1.${hex(a + 1)}${hex(a + 2)}${hex(a + 3)}`; reglage.description = new Uint8Array(tampon, a, b - a); }
  else if (genre === "vp09") reglage.codec = "vp09.00.40.08";
  else throw new Error(genre);
  /* Où commence chaque image dans le fichier, et quand elle s'affiche */
  const z = T.stsz[0][0], fixe = d.getUint32(z + 4), n = d.getUint32(z + 8), taille = (i) => fixe || d.getUint32(z + 12 + i * 4);
  const etaler = (l) => l.flatMap(([combien, v]) => Array(combien).fill(v));
  const durees = etaler(lire("stts", paire)), decalages = T.ctts ? etaler(lire("ctts", paire)) : null, clefs = T.stss ? new Set(lire("stss", un)) : null, morceaux = lire("stco", un) ?? lire("co64", long), parMorceau = lire("stsc", trois);
  const images = [];
  let i = 0, temps = 0;
  morceaux.forEach((place, m) => {
    const combien = parMorceau.findLast ? parMorceau.findLast(([premier]) => premier <= m + 1)[1] : [...parMorceau].reverse().find(([premier]) => premier <= m + 1)[1];
    for (let k = 0; k < combien && i < n; k++, i++) { const t = taille(i); images.push({ place, taille: t, t: temps + (decalages?.[i] ?? 0), clef: !clefs || clefs.has(i + 1) }); place += t; temps += durees[i]; }
  });
  const zero = images.reduce((a, x) => Math.min(a, x.t), Infinity);
  for (const x of images) x.t = (x.t - zero) / echelle;
  return { tampon, reglage, images, duree: temps / echelle, largeur, hauteur };
}

const AVANCE = 6; // images décodées d'avance
class Bobine {
  constructor(film) {
    Object.assign(this, { film, duration: film.duree, videoWidth: film.largeur, videoHeight: film.hauteur, paused: true, ended: false, loop: false, seeking: false, playbackRate: 1, image: null, file: [], t: 0, suivante: 0, tours: 0, visee: 0, pannes: 0 });
  }
  get readyState() { return this.image ? 4 : 0; }
  get currentTime() { return this.vu ?? 0; }
  set currentTime(t) { this.caler(t); }
  /* Se place à un moment du film : on repart de l'image complète juste avant, et on saute jusqu'au bon endroit */
  caler(t) {
    this.vider();
    this.t = this.visee = Math.max(0, Math.min(t, this.duration)); this.ended = false; this.tours = 0; this.vu = this.t; this.complet = false;
    this.suivante = 0;
    this.film.images.forEach((x, i) => { if (x.clef && x.t <= this.t + 1e-6) this.suivante = i; });
    if (!this.paused) this.nourrir();
  }
  vider() {
    for (const f of this.file) f.close();
    this.file = [];
    this.serie = (this.serie || 0) + 1;
    try { if (this.decodeur && this.decodeur.state !== "closed") this.decodeur.close(); } catch { /* déjà fermé */ }
    this.decodeur = null;
  }
  decoder() {
    const serie = this.serie;
    this.decodeur = new VideoDecoder({
      output: (f) => { if (serie !== this.serie || f.timestamp / 1e6 < this.visee - 1e-3) return f.close(); this.file.push(f); this.pannes = 0; },
      /* Le téléphone a coupé le décodeur, en général quand l'appli passe derrière : on reprend là où on en était */
      error: () => { if (serie !== this.serie) return; if (++this.pannes > 4) { this.vider(); this.paused = true; this.casse = true; return; } const t = (this.vu ?? 0) % this.duration; this.caler(t); },
    });
    this.decodeur.configure(this.film.reglage);
  }
  nourrir() {
    if (this.casse) return;
    if (!this.decodeur) this.decoder();
    const { images, tampon } = this.film, serie = this.serie;
    while (serie === this.serie && !this.complet && this.decodeur.decodeQueueSize + this.file.length < AVANCE) {
      const x = images[this.suivante];
      this.decodeur.decode(new EncodedVideoChunk({ type: x.clef ? "key" : "delta", timestamp: Math.round((x.t + this.tours * this.duration) * 1e6), data: new Uint8Array(tampon, x.place, x.taille) }));
      if (++this.suivante < images.length) continue;
      if (this.loop) { this.suivante = 0; this.tours++; } else { this.complet = true; this.decodeur.flush().then(() => { if (serie === this.serie) this.fini = serie; }).catch(() => {}); }
    }
  }
  async play() {
    if (this.casse) throw new Error("bobine cassée");
    if (this.ended) this.caler(0);
    if (!this.paused) return;
    this.paused = false; this.avant = performance.now();
    this.nourrir();
    const tour = (this.tour = (this.tour || 0) + 1), avancer = (quand) => { if (tour !== this.tour || this.paused) return; this.avancer(quand); requestAnimationFrame(avancer); };
    requestAnimationFrame(avancer);
  }
  avancer(a = performance.now()) {
    const dt = Math.max(0, Math.min(.1, (a - this.avant) / 1000)) * this.playbackRate;
    this.avant = a;
    if (this.file.length) {
      /* Le temps n'avance que si une image l'attend : un téléphone lent ralentit le film, il ne saute pas dedans */
      this.t = Math.min(this.t + dt, this.file.at(-1).timestamp / 1e6 + .02);
      let f;
      while (this.file.length && this.file[0].timestamp / 1e6 <= this.t + .004) { f?.close(); f = this.file.shift(); }
      if (f) { this.image?.close(); this.image = f; this.vu = this.loop ? (f.timestamp / 1e6) % this.duration : f.timestamp / 1e6; }
    } else if (this.complet && this.fini === this.serie) { this.vider(); this.ended = true; this.paused = true; return this.onended?.(); }
    this.nourrir();
  }
  pause() { this.paused = true; }
  /* Ce que l'appli demande à une vidéo quand elle s'en débarrasse */
  removeAttribute() {} load() { this.vider(); this.image?.close(); this.image = null; } remove() { this.paused = true; }
}
const bobinesPossibles = () => typeof VideoDecoder === "function" && typeof EncodedVideoChunk === "function";
/* Vérifie que ce téléphone sait vraiment décoder ce film, en sortant une première image */
async function ouvrirBobine(tampon) {
  const film = demonter(tampon);
  if (!(await VideoDecoder.isConfigSupported(film.reglage)).supported) throw new Error("décodeur");
  const b = new Bobine(film);
  b.caler(0); b.nourrir();
  for (let i = 0; i < 60 && !b.file.length && !b.casse; i++) await new Promise((ok) => setTimeout(ok, 50));
  if (!b.file.length) { b.vider(); throw new Error("aucune image"); }
  return b;
}
