// Re-renders individual frames serially (one browser tab) — used to repair frames
// corrupted by parallel swangle rendering. Usage: node fix_frames.mjs frames.json outDir
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import fs from 'fs'; import path from 'path';
const [,, listFile, outDir] = process.argv;
const frames = JSON.parse(fs.readFileSync(listFile,'utf8'));
fs.mkdirSync(outDir,{recursive:true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browser = await openBrowser('chrome',{browserExecutable:'/usr/bin/google-chrome',chromiumOptions:{gl:'swangle'}});
const composition = await selectComposition({serveUrl,id:'News',puppeteerInstance:browser,browserExecutable:'/usr/bin/google-chrome',chromiumOptions:{gl:'swangle'}});
let n=0;
for (const f of frames){
  const out = path.join(outDir, `f${String(f).padStart(4,'0')}.png`);
  if (fs.existsSync(out)) {n++; continue;}
  await renderStill({composition,serveUrl,frame:f,output:out,imageFormat:'png',puppeteerInstance:browser,
    browserExecutable:'/usr/bin/google-chrome',chromiumOptions:{gl:'swangle'},timeoutInMilliseconds:240000});
  n++; if(n%10===0) console.log(`done ${n}/${frames.length}`);
}
await browser.close({silent:true});
console.log('FINISHED');
