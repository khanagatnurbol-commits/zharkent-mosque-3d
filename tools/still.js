// node tools/still.js out_dir t1 t2 ...   -> renders JPEG stills for checking
const { chromium } = require('playwright');
(async () => {
  const [out, ...ts] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1440 }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (m.type() === 'error' || m.type()==='warning') console.log('PAGE', m.type(), m.text().slice(0, 300)); });
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  const t0 = Date.now();
  await p.goto('http://127.0.0.1:8123/web/index.html');
  await p.waitForFunction(() => window.__ready && window.renderFrame, null, { timeout: 120000 });
  console.log('load ms', Date.now() - t0);
  for (const t of ts) {
    const s = Date.now();
    await p.evaluate((t) => window.renderTime(+t), t);
    await p.screenshot({ path: `${out}/t${String(Math.round(t*10)).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 85 });
    console.log('t', t, 'ms', Date.now() - s);
  }
  await b.close();
})();
