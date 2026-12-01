const {chromium}=require('playwright');const {spawn}=require('child_process');const http=require('http');const fs=require('fs');const path=require('path');
const ROOT='/root/video';
const srv=http.createServer((q,r)=>{let f=q.url==='/'?'/orbulaq/terrain/globe.html':decodeURIComponent(q.url);const p=path.join(ROOT,f);if(!fs.existsSync(p)){r.writeHead(404);return r.end();}
 r.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg'}[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(8766);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1080,height:1920}});
 await pg.goto('http://localhost:8766/');await pg.waitForFunction('window.ready===true',null,{timeout:120000});
 const n=96,p={lat0:22,lon0:20,lat1:47,lon1:68,d0:4.6,d1:2.6};
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv420p',ROOT+'/public/orb/shots/globe.mp4']);
 for(let i=0;i<n;i++){const d=await pg.evaluate(([i,n,p])=>window.frame(i,n,p),[i,n,p]);ff.stdin.write(Buffer.from(d.split(',')[1],'base64'));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('globe ok');await b.close();srv.close();})();
