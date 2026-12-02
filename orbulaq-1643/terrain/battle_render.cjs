const {chromium}=require('playwright');const {spawn}=require('child_process');const http=require('http');const fs=require('fs');const path=require('path');
const {SHOTS}=require('./battle_shots.cjs');const ROOT='/root/video';
const srv=http.createServer((q,r)=>{let f=q.url==='/'?'/orbulaq/terrain/battle.html':decodeURIComponent(q.url.split('?')[0]);const p=path.join(ROOT,f);
 if(!fs.existsSync(p)){r.writeHead(404);return r.end();}const ext=path.extname(p);r.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg'}[ext]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(8766);
(async()=>{const a=process.argv.slice(2);const preview=a[0]==='--preview';const ids=preview?[a[1]]:(a.length?a:Object.keys(SHOTS));
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:1080,height:1920}});pg.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('PAGE',m.text().slice(0,400))});pg.on('pageerror',e=>console.log('ERR',e.message));
 await pg.goto('http://localhost:8766/');await pg.waitForFunction('window.ready===true',null,{timeout:180000});
 for(const id of ids){const s={...SHOTS[id],id};const n=Math.round(s.sec*30);await pg.evaluate((s)=>window.setup(s),s);
  if(preview){const out=a[3]||'.';for(const ts of a[2].split(',')){const i=Math.min(n-1,Math.round(+ts*30));const t0=Date.now();const d=await pg.evaluate(([s,i,n])=>window.frame(s,i,n),[s,i,n]);
    fs.writeFileSync(`${out}/${id}_${ts}.jpg`,Buffer.from(d.split(',')[1],'base64'));console.log(id,ts,(Date.now()-t0)+'ms');}continue;}
  const outp=`${ROOT}/public/orb/shots/${id}.mp4`;
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','15','-preset','medium','-pix_fmt','yuv420p',outp]);
  const t0=Date.now();for(let i=0;i<n;i++){const d=await pg.evaluate(([s,i,n])=>window.frame(s,i,n),[s,i,n]);const ok=ff.stdin.write(Buffer.from(d.split(',')[1],'base64'));if(!ok)await new Promise(r=>ff.stdin.once('drain',r));if(i%60===0)console.log(id,i,'/',n,((Date.now()-t0)/1000).toFixed(0)+'s');}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(id,'ok',n,'frames',((Date.now()-t0)/1000).toFixed(0)+'s');}
 await b.close();srv.close();})();
