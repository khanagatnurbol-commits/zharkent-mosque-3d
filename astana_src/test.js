const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('console',m=>console.log('LOG',m.text())); p.on('pageerror',e=>console.log('ERR',e.message));
let t=Date.now(); await p.goto('http://localhost:8765/scene.html'); await p.waitForFunction('window.ready',null,{timeout:180000});await p.evaluate(()=>document.fonts.ready);
console.log('load',Date.now()-t);
const shots=JSON.parse(process.argv[2]);
for(const [name,o] of Object.entries(shots)){t=Date.now();await p.evaluate(o=>{window.shot(o);window.ov(o.ov||{});},o);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);await p.screenshot({path:`${process.argv[3]}/${name}.png`});console.log(name,Date.now()-t);}
await b.close();})();
