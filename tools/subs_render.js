const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const cues = JSON.parse(fs.readFileSync('build/cues.json', 'utf8'));
  fs.mkdirSync('build/subs', { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('http://127.0.0.1:8123/web/subs.html'); await p.evaluate(() => window.ready);
  for (let i = 0; i < cues.length; i++) {
    const h = await p.evaluate((t) => window.setText(t), cues[i].text);
    await p.screenshot({ path: `build/subs/c${String(i).padStart(2, '0')}.png`, omitBackground: true });
    console.log(i, h, cues[i].text);
  }
  await b.close();
})();
