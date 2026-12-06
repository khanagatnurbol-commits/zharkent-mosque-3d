import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
import fs from 'fs';
const [,, outDir, startF, endF, step = '1', fmt = 'jpg'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', m => { if (m.type() === 'error') console.log('PAGE', m.text()); });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto('http://localhost:8123/adp/web/index.html');
await page.waitForFunction(() => window.READY === true, null, { timeout: 300000 });
await page.evaluate(async () => { for (const w of [500, 700, 800, 900]) await document.fonts.load(`${w} 40px Montserrat`, 'ӘҒҚҢӨҰҮІһ Abc 0123'); });
for (let f = +startF; f < +endF; f += +step) {
  const t = f / 30;
  await page.evaluate(t => window.renderAt(t), t);
  const name = `${outDir}/f${String(f).padStart(5, '0')}.${fmt}`;
  await page.screenshot({ path: name, type: fmt === 'jpg' ? 'jpeg' : 'png', quality: fmt === 'jpg' ? 93 : undefined });
}
await browser.close();
