const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1440 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8123/web/index.html');
  await p.waitForFunction(() => window.__ready && window.renderCoverFrame, null, { timeout: 120000 });
  await p.evaluate(() => window.renderCoverFrame());
  await p.screenshot({ path: process.argv[2] || 'build/Zharkent_Mosque_Cover.png', type: 'png' });
  await b.close();
})();
