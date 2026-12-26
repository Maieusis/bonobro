/* Écrit versions.json : l'empreinte de chaque fichier de l'appli. Les téléphones ne retéléchargent que ce qui a changé.
   À relancer avant chaque mise en ligne : node outils/versions.cjs (les tests vérifient qu'il est à jour). */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const racine = path.join(__dirname, "..");
function empreintes() {
  const liste = [...fs.readFileSync(path.join(racine, "sw.js"), "utf8").match(/FICHIERS = \[(.*?)\]/s)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const tous = liste.flatMap((f) => f.endsWith(".webm") ? [f, f.replace(".webm", ".mp4")] : [f]);
  return Object.fromEntries(tous.map((f) => [f, crypto.createHash("sha256").update(fs.readFileSync(path.join(racine, f === "./" ? "index.html" : f))).digest("hex").slice(0, 24)]));
}
if (require.main === module) fs.writeFileSync(path.join(racine, "versions.json"), JSON.stringify(empreintes(), null, 1) + "\n");
module.exports = { empreintes };
