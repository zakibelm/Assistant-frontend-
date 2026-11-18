const { chromium } = require('../../../node_modules/playwright');
const sc = require('../../../tests/dept-achat/scenario.cjs');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:4310/'); await sc.connexion(p);
  const q = await ctx.newPage();
  await q.addInitScript(() => {
    window.__releves = []; const t0 = performance.now();
    const lire = () => { const h = [...document.querySelectorAll('p')].find((x) => x.textContent === 'Budgets & entrées'); if (h) window.__releves.push([Math.round(performance.now() - t0), h.parentElement.innerText.split('\n').find((l) => /\$/.test(l))]); requestAnimationFrame(lire); };
    requestAnimationFrame(lire);
  });
  await q.goto('http://127.0.0.1:4310/tableau-de-bord'); await q.waitForTimeout(3000);
  const r = await q.evaluate(() => window.__releves);
  const vus = []; for (const [ms, v] of r) if (!vus.length || vus[vus.length - 1][1] !== v) vus.push([ms, v]);
  console.log(JSON.stringify([vus[0], vus[1], vus[Math.floor(vus.length / 2)], vus[vus.length - 1], { valeursDistinctes: vus.length }]));
  await b.close();
})();
