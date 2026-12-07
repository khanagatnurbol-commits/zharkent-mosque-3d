import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const times=process.argv.slice(2).map(Number);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('console',m=>console.log('[c]',m.text().slice(0,300)));p.on('pageerror',e=>console.log('[err]',e.message.slice(0,400)));
await p.goto('http://localhost:8765/index.html');
await p.waitForFunction('window.__ready===true',null,{timeout:180000});
await p.evaluate(()=>document.fonts.ready);
for(const t of times){const t0=Date.now();await p.evaluate(t=>window.setTime(t),t);await p.screenshot({path:`/tmp/claude-0/s/983125939837/scratchpad/f_${String(t).replace('.','_')}.jpg`,type:'jpeg',quality:88});console.log(t,Date.now()-t0,'ms');}
await b.close();
