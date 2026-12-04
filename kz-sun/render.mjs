// node render.mjs <scene> "<query>" <dur> <outdir> [fps=30] [from=0] [to=end] [--still t]
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire('/opt/node-tools/node_modules/');
let pw;try{pw=require('playwright')}catch{pw=await import('playwright')}
const ROOT=path.dirname(new URL(import.meta.url).pathname);
const [scene,query,durS,outdir,fpsS='30',fromS='0',toS]=process.argv.slice(2);
const Q=/comp=1/.test(query)?0.96:0.93;const T0=+(/(?:^|&)t0=([\d.]+)/.exec(query)?.[1]||0);const dur=+durS,fps=+fpsS,N=Math.round(dur*fps),from=+fromS,to=toS?+toS:N;
const T={'.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));
 fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0);
const port=srv.address().port;
const br=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const m=/w=(\d+)/.exec(query),n=/h=(\d+)/.exec(query);const W=m?+m[1]:1080,H=n?+n[1]:1920;
const pg=await br.newPage({viewport:{width:W,height:H}});
pg.on('console',x=>{if(x.type()==='error')console.error('[page]',x.text())});pg.on('pageerror',e=>console.error('[pageerror]',e.message));
await pg.goto(`http://localhost:${port}/scenes/page.html?scene=${scene}&${query}`);
await pg.waitForFunction(()=>window.__ready||window.__err,null,{timeout:600000});
const err=await pg.evaluate(()=>window.__err);if(err){console.error(err);process.exit(1)}
fs.mkdirSync(outdir,{recursive:true});
const t0=Date.now();
for(let i=from;i<to;i++){
 const t=T0+i/fps;
 const url=await pg.evaluate(async([t,d,Q])=>{await window.renderAt(t,d);return (window.__out||document.querySelector('canvas')).toDataURL('image/jpeg',Q)},[t,dur,Q]);
 fs.writeFileSync(path.join(outdir,String(i).padStart(5,'0')+'.jpg'),Buffer.from(url.split(',')[1],'base64'));
 if(i%15===0)console.log(`${scene} ${i}/${to} ${((Date.now()-t0)/(i-from+1)/1000).toFixed(2)}s/кадр`);
}
await br.close();srv.close();
