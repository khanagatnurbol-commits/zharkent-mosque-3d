import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const frames = process.argv.slice(2).map(Number);
const serveUrl = await bundle({entryPoint: path.resolve('src1814/index.ts'), publicDir: path.resolve('public')});
const comp = await selectComposition({serveUrl, id: 'Main', browserExecutable: '/usr/bin/google-chrome'});
for (const fr of frames) {
  await renderStill({serveUrl, composition: comp, frame: fr, output: `/tmp/claude-0/s/136598304021/scratchpad/st_${fr}.png`, browserExecutable: '/usr/bin/google-chrome', scale: 0.5});
  console.log('ok', fr);
}
