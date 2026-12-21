/* Fabrique les icônes à partir du dessin du singe. Usage : node outils/icones.cjs */
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path");
(async () => {
  const racine = path.join(__dirname, "..");
  const { singe } = new Function(fs.readFileSync(racine + "/js/singe.js", "utf8") + ";return {singe}")();
  const b = await chromium.launch();
  for (const [nom, t, part, rond] of [["icone-192", 192, .86, 22], ["icone-512", 512, .86, 22], ["icone-masque-512", 512, .68, 0]]) {
    const p = await b.newPage({ viewport: { width: t, height: t } });
    await p.setContent(`<style>body{margin:0;display:grid;place-items:center;height:100vh;background:#FFD21F;border-radius:${rond}%}html{background:transparent}svg{width:${part * 100}vw}</style>${singe(0, "clin")}`);
    await p.evaluate((r) => { document.documentElement.style.cssText = r ? "background:transparent;" : "background:#FFD21F"; }, rond);
    await p.screenshot({ path: `${racine}/icones/${nom}.png`, omitBackground: !!rond });
  }
  await b.close();
})();
