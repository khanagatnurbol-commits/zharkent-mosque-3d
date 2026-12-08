const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
await p.goto('http://localhost:8765/scene.html');
await p.waitForFunction('window.timelineReady',null,{timeout:180000});
await p.addStyleTag({url:'cover.css'});await p.evaluate(()=>document.fonts.ready);
await p.evaluate(()=>{
  const T=window.THREE;
  window.railMat.emissive=new T.Color(0.4,2.6,3.4);window.railMat.emissiveIntensity=1;
  const o={s:7050,cam:[-70,-24,26],tgt:[200,8,15],fov:55,build:{foot:1e9,col:1e9,cap:1e9,gird:1e9,deck:1e9,bar:1e9},upper:true,time:7,carWin:[6000,8400],nearR:260,bloom:1.1};
  window.shot(o);
  const r=window.routeAt(7120); const [ux,uy]=window.project(r[0],18.5,r[1]);
  const r2=window.routeAt(7020); const nx=-r2[3],nz=r2[2];
  const [lx,ly]=window.project(r2[0]+nx*-14,0.5,r2[1]+nz*-14);
  let h=`<div class="cv-grade"></div><img class="logo" src="logo.png">
  <div class="cv-kick">АСТАНАДА</div>
  <div class="cv-title">Жолдың үстінен<br><em>тағы бір жол</em></div>
  <div class="cv-chip"><span>12,4 км · екі деңгейлі магистраль</span></div>
  <div class="cv-line" style="left:788px;top:930px;height:180px"></div><div class="cv-dot" style="left:790px;top:1110px"></div>
  <div class="cv-tag up" style="left:600px;top:870px">ЖОҒАРҒЫ ДЕҢГЕЙ</div>
  <div class="cv-line" style="left:438px;top:1330px;height:110px"></div><div class="cv-dot" style="left:440px;top:1330px;border-color:#e08a00"></div>
  <div class="cv-tag lo" style="left:290px;top:1440px">ТӨМЕНГІ ДЕҢГЕЙ</div>
  <div class="cv-badge"><span>Болжамды 3D визуализация</span></div>`;
  document.getElementById('ov').innerHTML=h;
  window.__pos=[ux,uy,lx,ly];
});
console.log(await p.evaluate(()=>window.__pos));
await p.waitForTimeout(300);
await p.screenshot({path:process.argv[2],type:'png'});
await b.close();})();
