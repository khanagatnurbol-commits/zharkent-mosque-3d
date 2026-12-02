import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import fs from 'fs';
const [,, bundle, outDir, ...frames] = process.argv;
const browser = await openBrowser('chrome', {browserExecutable: '/usr/bin/google-chrome'.replace(/.*/, fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : '/opt/pw-browsers/chromium')});
const comp = await selectComposition({serveUrl: bundle, id: 'A7', puppeteerInstance: browser});
for (const f of frames) {
  const out = `${outDir}/${f}.png`;
  if (fs.existsSync(out)) continue;
  await renderStill({composition: comp, serveUrl: bundle, frame: +f, output: out, scale: 2, puppeteerInstance: browser});
}
await browser.close({silent: true});
