import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const frames = process.argv.slice(2).map(Number);
const serveUrl = await bundle({entryPoint: path.resolve('src/Main.tsx'), publicDir: path.resolve('public')});
const opts = {serveUrl, id: 'Main', browserExecutable: '/usr/bin/google-chrome', chromiumOptions: {gl: 'angle'}};
const composition = await selectComposition(opts);
for (const f of frames) {
  await renderStill({...opts, composition, frame: f, output: `out/stills/f${String(f).padStart(4, '0')}.png`, scale: 0.5});
  console.log('ok', f);
}
