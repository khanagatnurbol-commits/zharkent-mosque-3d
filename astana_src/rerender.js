const {chromium}=require('playwright');
const [,,outDir,list]=process.argv; const frames=list.split(',').map(Number);
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('http://localhost:8765/scene.html');
await p.waitForFunction('window.timelineReady',null,{timeout:180000});await p.evaluate(()=>document.fonts.ready);
for(const f of frames){
  await p.evaluate(t=>window.frame(t),f/30);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  await p.evaluate(t=>window.frame(t),f/30);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  await p.screenshot({path:`${outDir}/${String(f).padStart(5,'0')}.jpg`,type:'jpeg',quality:93});
}
await b.close();})();
