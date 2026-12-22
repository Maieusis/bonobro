/* Prépare une page d'essai, avec des données d'exemple, avant la mise en ligne.
   Usage : node outils/apercu.cjs dossier-de-sortie */
const fs = require("fs"), path = require("path"), racine = path.join(__dirname, ".."), sortie = process.argv[2];
for (const d of ["js", "images", "polices", "icones", "sons", "films"]) fs.cpSync(path.join(racine, d), path.join(sortie, d), { recursive: true });
for (const f of ["style.css", "manifest.webmanifest"]) fs.copyFileSync(path.join(racine, f), path.join(sortie, f));
fs.copyFileSync(path.join(__dirname, "exemple.js"), path.join(sortie, "js/exemple.js"));
fs.writeFileSync(path.join(sortie, "index.html"), fs.readFileSync(path.join(racine, "index.html"), "utf8")
  .replace("<title>BonoBro</title>", `<title>BonoBro, version d'essai</title>\n<meta name="claude:search" content="Version d'essai d'une appli d'entraînement en salle sur le thème des singes. On planifie sa semaine, on coche ses exercices, on note ses charges et on suit ses progrès. Trois ambiances de couleurs, singes animés.">`)
  .replace(/<link rel="manifest".*\n/, "").replace(", viewport-fit=cover", "")
  .replace('<script src="js/app.js">', '<script src="js/exemple.js"></script>\n<script src="js/app.js">'));
