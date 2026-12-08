const {chromium}=require('playwright');
const [,,outDir,fps,t0,t1,step]=process.argv;
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/scene.html');
await p.waitForFunction('window.timelineReady',null,{timeout:180000});await p.evaluate(()=>document.fonts.ready);
const F=+fps; let n=0;
for(let f=Math.round(+t0*F); f<Math.round(+t1*F); f+=(+step||1)){
  await p.evaluate(t=>window.frame(t),f/F);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
  await p.screenshot({path:`${outDir}/${String(f).padStart(5,'0')}.jpg`,type:'jpeg',quality:93});
  if(++n%100==0)console.log('frame',f);
}
await b.close();})();
