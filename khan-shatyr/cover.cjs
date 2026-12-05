const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOTS={'/khan/':__dirname,'/three/':path.join(process.env.HOME,'claude-animation-skills/kit/node_modules/three')};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const p=Object.keys(ROOTS).find(k=>u.startsWith(k));const f=path.join(ROOTS[p],u.slice(p.length));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/json'});r.end(d);});}).listen(0,'127.0.0.1');
srv.on('listening',async()=>{const br=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await br.newPage({viewport:{width:1080,height:1920}}); await pg.goto(`http://127.0.0.1:${srv.address().port}/khan/scene.html`); await pg.waitForFunction('window.ready===true');
 const cam=[215,55,150];
 await pg.evaluate(c=>{window.OV={cam:c,skin:1,cab:0.12};window.renderAt(3)},cam); await pg.screenshot({path:'cover_a.png'});
 await pg.evaluate(c=>{window.OV={cam:c,skin:0,cab:1,tens:0.6,leg:0.7};window.renderAt(3)},cam); await pg.screenshot({path:'cover_b.png'});
 await br.close(); srv.close();});
