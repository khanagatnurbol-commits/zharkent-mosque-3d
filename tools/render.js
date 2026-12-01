// node tools/render.js outDir workerIndex workerCount [start end]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [out, wi, wn, s = 0, e = 2340] = process.argv.slice(2).map((x, i) => (i ? +x : x));
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', (er) => console.log('PAGEERR', er.message));
  await p.goto('http://127.0.0.1:8123/web/index.html');
  await p.waitForFunction(() => window.__ready && window.renderFrame, null, { timeout: 120000 });
  const t0 = Date.now(); let n = 0;
  for (let f = s + wi; f < e; f += wn) {
    const fn = `${out}/f${String(f).padStart(4, '0')}.jpg`;
    if (fs.existsSync(fn)) continue;
    await p.evaluate((f) => window.renderFrame(f), f);
    await p.screenshot({ path: fn + '.tmp', type: 'jpeg', quality: 93 });
    fs.renameSync(fn + '.tmp', fn); n++;
    if (n % 25 === 0) console.log(`w${wi} frame ${f} avg ${((Date.now() - t0) / n / 1000).toFixed(2)}s`);
  }
  await b.close(); console.log(`w${wi} done`);
})();
