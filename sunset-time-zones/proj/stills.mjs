import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const frames = process.argv.slice(2).map(Number);
const out = '/tmp/claude-0/s/264052586689/scratchpad/';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const comp = await selectComposition({serveUrl, id: 'Main', chromiumOptions: {gl: 'swangle'}, browserExecutable: '/usr/bin/google-chrome'});
for (const f of frames) {
  const t0 = Date.now();
  await renderStill({composition: comp, serveUrl, output: out + `f${f}.jpg`, frame: f, imageFormat: 'jpeg', jpegQuality: 80, chromiumOptions: {gl: 'swangle'}, browserExecutable: '/usr/bin/google-chrome', scale: 0.5});
  console.log(f, Date.now() - t0, 'ms');
}
