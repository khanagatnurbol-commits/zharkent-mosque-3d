import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const [,,a,b]=process.argv;const b0=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b0.newPage({viewport:{width:1080,height:1920}});await p.goto('http://localhost:8765/index.html');
await p.waitForFunction('window.__ready===true',null,{timeout:300000});await p.evaluate(()=>document.fonts.ready);
for(let i=+a;i<+b;i++){await p.evaluate(t=>window.setTime(t),i/30);await p.screenshot({path:`frames/f${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92});}
await b0.close();
