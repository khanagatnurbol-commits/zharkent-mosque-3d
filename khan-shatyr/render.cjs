const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOTS={'/khan/':__dirname,'/three/':path.join(process.env.HOME,'claude-animation-skills/kit/node_modules/three')};
const TY={'.html':'text/html','.js':'text/javascript','.json':'application/json'};
const [mode,a,b,outdir]=process.argv.slice(2); // mode: stills "t1,t2" | frames start end outdir
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const p=Object.keys(ROOTS).find(k=>u.startsWith(k));if(!p){r.writeHead(404);return r.end();}
 const f=path.join(ROOTS[p],u.slice(p.length));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':TY[path.extname(f)]||'application/octet-stream'});r.end(d);});}).listen(0,'127.0.0.1');
srv.on('listening',async()=>{
 const br=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await br.newPage({viewport:{width:1080,height:1920}});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message)); pg.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())});
 await pg.goto(`http://127.0.0.1:${srv.address().port}/khan/scene.html`);
 await pg.waitForFunction('window.ready===true',null,{timeout:120000});
 await pg.evaluate(()=>document.fonts.ready);
 if(mode==='info'){console.log(JSON.stringify(await pg.evaluate(()=>window.TL)));}
 else if(mode==='stills'){ for(const t of a.split(',').map(Number)){ const t0=Date.now(); await pg.evaluate(t=>window.renderAt(t),t); await pg.screenshot({path:`${b}/still_${t}.jpg`,type:'jpeg',quality:85}); console.log('t',t,Date.now()-t0,'ms'); } }
 else { fs.mkdirSync(outdir,{recursive:true}); for(let f=+a;f<+b;f++){ await pg.evaluate(t=>window.renderAt(t),f/30); await pg.screenshot({path:`${outdir}/f${String(f).padStart(5,'0')}.jpg`,type:'jpeg',quality:92}); if(f%100==0)console.log('frame',f);} }
 await br.close(); srv.close();
});
