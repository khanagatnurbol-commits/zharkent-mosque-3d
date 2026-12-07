import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const [,, wid, nw, fpsS='30', total='4200']=process.argv; const W=+wid,N=+nw,fps=+fpsS,T=+total;
fs.mkdirSync('frames',{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('[err]',e.message.slice(0,300)));
await p.goto('http://localhost:8765/index.html');
await p.waitForFunction('window.__ready===true',null,{timeout:300000});await p.evaluate(()=>document.fonts.ready);
let n=0;const t0=Date.now();
for(let i=W;i<T;i+=N){const f=`frames/f${String(i).padStart(5,'0')}.jpg`;if(fs.existsSync(f))continue;
  await p.evaluate(t=>window.setTime(t),i/fps);await p.screenshot({path:f,type:'jpeg',quality:92});
  if(++n%50==0)console.log(W,i,((Date.now()-t0)/n).toFixed(0)+'ms/frame');}
await b.close();console.log('worker',W,'done');
