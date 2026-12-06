import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
import fs from 'fs';
const outDir=".";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', m => { if (m.type() === 'error') console.log('PAGE', m.text()); });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto('http://localhost:8123/adp/web/index.html');
await page.waitForFunction(() => window.READY === true, null, { timeout: 300000 });
await page.evaluate(async () => { for (const w of [500, 700, 800, 900]) await document.fonts.load(`${w} 40px Montserrat`, 'ӘҒҚҢӨҰҮІһ Abc 0123'); });
await page.evaluate(() => {
  window.renderAt(7.2);
  document.getElementById('sub').style.display = 'none';
  document.querySelectorAll('.ov').forEach(d => { if (d.textContent.includes('НЕЛІКТЕН')) d.style.display = 'none'; });
  const h = document.createElement('div');
  h.style.cssText = 'position:absolute;left:60px;right:60px;top:1180px;text-align:center;font-family:Montserrat;font-weight:900;color:#fff;font-size:84px;line-height:1.05;text-shadow:0 6px 30px #000,0 0 4px #000';
  h.innerHTML = 'АСТАНАДАҒЫ ҒИМАРАТ<br><span style="color:#ffcf4a">БУРДЖ-ХАЛИФАДАН</span><br>ҚЫМБАТ ПА?';
  document.getElementById('root').appendChild(h);
});
await page.screenshot({ path: process.argv[2] || 'abu_dhabi_plaza_cover.png' });
await browser.close();
