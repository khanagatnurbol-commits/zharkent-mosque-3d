const {chromium}=require('playwright');const {spawn}=require('child_process');const http=require('http');const fs=require('fs');const path=require('path');
const {SHOTS,PATHS}=require('./shots.cjs');
const ROOT='/root/video';
const srv=http.createServer((q,r)=>{let f=q.url==='/'?'/orbulaq/terrain/page.html':decodeURIComponent(q.url);const p=path.join(ROOT,f);
 if(!fs.existsSync(p)){r.writeHead(404);return r.end();}const ext=path.extname(p);r.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg'}[ext]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(8765);
(async()=>{const ids=process.argv.slice(2).length?process.argv.slice(2):Object.keys(SHOTS);
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:1080,height:1920}});pg.on('console',m=>{if(m.type()==='error')console.log('PAGE',m.text())});
 await pg.goto('http://localhost:8765/');await pg.waitForFunction('window.ready===true',null,{timeout:120000});
 for(const id of ids){const s={...SHOTS[id],id};const n=Math.round(s.sec*30);const out=`${ROOT}/public/orb/shots/${id}.mp4`;
  await pg.evaluate(([s,P])=>window.setup(s,P),[s,PATHS]);
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','14','-preset','medium','-pix_fmt','yuv420p',out]);
  const t0=Date.now();
  for(let i=0;i<n;i++){const d=await pg.evaluate(([s,i,n])=>window.frame(s,i,n),[s,i,n]);const ok=ff.stdin.write(Buffer.from(d.split(',')[1],'base64'));if(!ok)await new Promise(r=>ff.stdin.once('drain',r));}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(id,'ok',n,'frames',((Date.now()-t0)/1000).toFixed(0)+'s');}
 await b.close();srv.close();})();
