// Exports the finished 3D model (state at t=45 s) as GLB via three.js GLTFExporter
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8123/web/index.html');
  await p.waitForFunction(() => window.__ready && window.renderTime, null, { timeout: 120000 });
  const b64 = await p.evaluate(async () => {
    window.renderTime(45.0);
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const root = window.B.root;
    window.B.parts.plan.group.visible = false; window.B.parts.site.visible = false;
    const ab = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
    let s = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  });
  fs.writeFileSync(process.argv[2], Buffer.from(b64, 'base64'));
  console.log('bytes', fs.statSync(process.argv[2]).size);
  await b.close();
})();
