/* Fait marcher l'appli sans réseau, et la met à jour toute seule.
   L'appli s'ouvre toujours depuis le téléphone, tout de suite. Ensuite, si le réseau est là,
   les fichiers qui ont changé sur le site sont téléchargés, et la nouvelle version sert au lancement suivant.
   Avant chaque mise en ligne : node outils/versions.cjs. Si on ajoute un fichier, l'ajouter à la liste.
   Les données du téléphone ne passent jamais par ici. */
const CACHE = "carnet-entrainement-fichiers";
const FICHIERS = [
  "./", "style.css", "manifest.webmanifest",
  "js/textes.js", "js/bibliotheque.js", "js/calculs.js", "js/comprendre.js", "js/corps.js", "js/donnees.js", "js/outils.js", "js/dessins.js", "js/poses.js", "js/bobine.js", "js/film.js", "js/vie.js", "js/boutique.js", "js/intro.js", "js/demo.js", "js/glisser.js", "js/seance.js",
  "js/choix.js", "js/creer.js", "js/accueil.js", "js/exercices.js", "js/calendrier.js", "js/stats.js", "js/reglages.js", "js/app.js",
  "films/allonge.webm", "films/jambe.webm", "films/assoit.webm", "films/etire.webm", "films/recouche.webm", "films/banane.webm", "images/chimp-allonge.webp",
  "films/orang.webm", "films/orang-calme.webm", "films/bebes-noel.webm", "films/bebe-banane.webm", "films/bebe-court.webm", "films/bebe-tete.webm",
  "polices/titre.woff2", "polices/corps.woff2",
  "images/banane.webp", "images/chimp.webp", "images/chimp-clin.webp", "images/orang.webp",
  "images/bebe.webp", "images/bebes-noel.webp", "images/cadeau-boite.webp", "images/cadeau-couvercle.webp", "images/coffret.webp",
  "images/boutique/boucles.webp", "images/boutique/boucles-vignette.webp", "images/boutique/bonnet.webp", "images/boutique/bonnet-vignette.webp", "images/boutique/casquette.webp", "images/boutique/casquette-vignette.webp", "images/boutique/tatouage.webp", "images/boutique/tatouage-vignette.webp", "images/boutique/chapeau.webp", "images/boutique/chapeau-vignette.webp", "images/boutique/lunettes.webp", "images/boutique/lunettes-vignette.webp", "images/boutique/chaine.webp", "images/boutique/chaine-vignette.webp",
  "images/boutique/orang-bandeau.webp", "images/boutique/orang-bandeau-vignette.webp", "images/boutique/orang-lunettes.webp", "images/boutique/orang-lunettes-vignette.webp", "images/boutique/orang-bob.webp", "images/boutique/orang-bob-vignette.webp", "images/boutique/orang-couronne.webp", "images/boutique/orang-couronne-vignette.webp",
  "sons/chimpanze.mp3", "sons/gorille.mp3", "sons/rale.mp3",
  "sons/chimpanze-2.mp3", "sons/chimpanze-3.mp3", "sons/chimpanze-4.mp3", "sons/chimpanze-5.mp3", "sons/chimpanze-6.mp3", "sons/chimpanze-7.mp3", "sons/gorille-2.mp3", "sons/gorille-3.mp3", "sons/gorille-4.mp3", "sons/rale-2.mp3", "sons/rale-3.mp3", "sons/rale-4.mp3",
  "images/corps/dos-avant-bras.webp", "images/corps/dos-corps.webp", "images/corps/dos-dorsaux.webp", "images/corps/dos-epaules-arriere.webp", "images/corps/dos-epaules-cote.webp", "images/corps/dos-fessiers.webp", "images/corps/dos-ischios.webp", "images/corps/dos-lombaires.webp", "images/corps/dos-milieu-dos.webp", "images/corps/dos-mollets.webp", "images/corps/dos-obliques.webp", "images/corps/dos-trapezes.webp", "images/corps/dos-triceps.webp", "images/corps/face-adducteurs.webp", "images/corps/face-avant-bras.webp", "images/corps/face-biceps.webp", "images/corps/face-corps.webp", "images/corps/face-dorsaux.webp", "images/corps/face-epaules-avant.webp", "images/corps/face-epaules-cote.webp", "images/corps/face-grand-droit.webp", "images/corps/face-mollets.webp", "images/corps/face-obliques.webp", "images/corps/face-pecs-bas.webp", "images/corps/face-pecs-haut.webp", "images/corps/face-quadriceps.webp", "images/corps/face-trapezes.webp", "images/corps/face-triceps.webp",
  "icones/icone-192.png", "icones/icone-512.png", "icones/icone-masque-512.png", "icones/icone-iphone-180.png",
].map((f) => /iP(hone|ad|od)/.test(navigator.userAgent) ? f.replace(".webm", ".mp4") : f);

/* L'empreinte de chaque fichier est dans versions.json : on ne télécharge que ce qui a changé, et on vérifie ce qu'on reçoit.
   Tout ou rien : si un seul fichier manque, on garde la version en place. Rend vrai si une nouvelle version remplace une ancienne. */
const empreinte = async (b) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await b.arrayBuffer()))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 24);
async function prendre(f, attendue) {
  for (const [adresse, cache] of [[f, "no-cache"], [`${f}?v=${attendue}`, "reload"]]) {
    const r = await fetch(adresse, { cache });
    if (!r.ok) throw new Error(f + " : " + r.status);
    const b = await r.blob();
    if (await empreinte(b) === attendue) return [f, new Response(b, { headers: r.headers })];
  }
  throw new Error(f + " : pas encore à jour sur le site");
}
let encours = null;
const rafraichir = () => encours ??= comparer().finally(() => { encours = null; });
async function comparer() {
  const r = await fetch("versions.json", { cache: "no-store" });
  if (!r.ok) throw new Error("versions : " + r.status);
  const voulu = await r.clone().json(), c = await caches.open(CACHE), ancien = await c.match("versions.json").then((x) => x?.json()).catch(() => null);
  const la = new Set((await c.keys()).map((q) => q.url)), manque = FICHIERS.filter((f) => ancien?.[f] !== voulu[f] || !la.has(new URL(f, self.registration.scope).href));
  if (!manque.length) return false;
  const pleins = await Promise.all(manque.map((f) => prendre(f, voulu[f])));
  await Promise.all(pleins.map(([f, x]) => c.put(f, x)));
  await c.put("versions.json", r);
  return !!ancien;
}
async function verifier() {
  if (await rafraichir().catch(() => false)) for (const page of await self.clients.matchAll({ includeUncontrolled: true })) page.postMessage("nouvelle-version");
}
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(rafraichir()); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) => { if (e.data === "rafraichir") e.waitUntil(verifier()); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.href.startsWith(self.registration.scope)) return;
  const cle = e.request.mode === "navigate" ? "./" : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(cle, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
