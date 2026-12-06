// node src/render.mjs --stills 3,10 | --from 0 --to 30 --out file.mp4
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const a=process.argv.slice(2),o={};for(let i=0;i<a.length;i+=2)o[a[i].slice(2)]=a[i+1];
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.bin':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split('?')[0]);if(u==='/')u='/web/index.html';const f=path.join(ROOT,u);
 if(!f.startsWith(ROOT)){res.writeHead(403);return res.end()}fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});res.end(d)})}).listen(0,'127.0.0.1');
await new Promise(r=>srv.on('listening',r));
const browser=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1080,height:1920}});
page.on('pageerror',e=>console.log('PAGEERR',e.message));page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())});
await page.goto(`http://127.0.0.1:${srv.address().port}/`);
await page.waitForFunction('window.ready===true',null,{timeout:180000});
const FPS=30;
if(o.stills){fs.mkdirSync(path.join(ROOT,'out/stills'),{recursive:true});
 for(const t of o.stills.split(',').map(Number)){const t0=Date.now();await page.evaluate(t=>window.renderFrame(t),t);await page.screenshot({path:path.join(ROOT,`out/stills/f_${t.toFixed(2)}.jpg`),type:'jpeg',quality:88});console.log('still',t,Date.now()-t0,'ms')}}
else{const f0=Math.round(+o.from*FPS),f1=Math.round(+o.to*FPS);
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-r',String(FPS),o.out],{stdio:['pipe','inherit','inherit']});
 const T=Date.now();for(let f=f0;f<f1;f++){await page.evaluate(t=>window.renderFrame(t),f/FPS);const buf=await page.screenshot({type:'jpeg',quality:93});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));
  if(f%60===0)console.log(o.out,'frame',f,'/',f1,((Date.now()-T)/(f-f0+1)).toFixed(0),'ms/f')}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));}
await browser.close();srv.close();
