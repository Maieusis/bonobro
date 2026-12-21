/* Rassemble l'appli en une seule page, pour un essai avant la mise en ligne.
   Usage : node outils/apercu.cjs sortie.html */
const fs = require("fs"), path = require("path");
const r = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const b64 = (f) => fs.readFileSync(path.join(__dirname, "..", f)).toString("base64");
const manifeste = JSON.parse(r("manifest.webmanifest"));
let h = r("index.html")
  .replace(/<title>.*<\/title>/, () => `<title>Essai de l'appli</title>\n<meta name="claude:search" content="Carnet d'entraînement en salle, sur téléphone, avec un singe et des bananes. On choisit ses exercices, on les coche, on note séries, répétitions et charges, puis on valide la séance.">`)
  .replace(/<link rel="(manifest|icon|apple-touch-icon)".*\n/g, "").replace(", viewport-fit=cover", "")
  .replace(/<link rel="stylesheet".*>/, () => `<style>${r("style.css").replace(/url\((polices\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${r(f)}</script>`)
  .replace("<script>", () => `<script>window.MANIFESTE_INTEGRE=${JSON.stringify(manifeste)}</script>\n<script>`);
fs.writeFileSync(process.argv[2], h);
