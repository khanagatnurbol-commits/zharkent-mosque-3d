import {THREE,clamp,lerp,smooth,ease,seg,M} from './common.js';
import {createBattle,roadX} from './world.js';
import {createGlobe,createMap,ll2w,ll2px} from './geo.js';
import {createHeritage,createFlag} from './heritage.js';
import {buildOverlay} from './overlay.js';

const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(720,1280,false);
renderer.outputColorSpace=THREE.SRGBColorSpace;

const TL=await (await fetch('timeline.json')).json();
const battle=createBattle();
const globe=await createGlobe();
const map=await createMap();
const heritage=await createHeritage();
const flag=createFlag();

const cam=new THREE.PerspectiveCamera(55,720/1280,0.1,900);
const camTop=new THREE.PerspectiveCamera(55,720/640,0.1,900);
const camPip=new THREE.PerspectiveCamera(55,600/287,0.1,900);

// path helper: keys [{t,p:[x,y,z],l:[x,y,z]}]
function path(keys,t,c){
  let i=0;while(i<keys.length-2&&t>keys[i+1].t)i++;
  const a=keys[i],b=keys[Math.min(i+1,keys.length-1)];const f=b.t===a.t?1:smooth((t-a.t)/(b.t-a.t));
  c.position.set(lerp(a.p[0],b.p[0],f),lerp(a.p[1],b.p[1],f),lerp(a.p[2],b.p[2],f));
  c.lookAt(lerp(a.l[0],b.l[0],f),lerp(a.l[1],b.l[1],f),lerp(a.l[2],b.l[2],f));}
function lin(keys,t,c){ // linear (no ease) between keys
  let i=0;while(i<keys.length-2&&t>keys[i+1].t)i++;
  const a=keys[i],b=keys[i+1];const f=clamp((t-a.t)/(b.t-a.t));
  c.position.set(lerp(a.p[0],b.p[0],f),lerp(a.p[1],b.p[1],f),lerp(a.p[2],b.p[2],f));
  c.lookAt(lerp(a.l[0],b.l[0],f),lerp(a.l[1],b.l[1],f),lerp(a.l[2],b.l[2],f));}
const rx=roadX;

// ---- map geometry points ----
const VOL=ll2w(56.0356,35.9586),KRY=ll2w(55.9822,37.1613),MOS=ll2w(55.7558,37.6173),MAT=ll2w(56.012,36.30);
const mapPts={Мәскеу:[55.7558,37.6173],Волоколамск:[56.0356,35.9586],'Матренино*':[56.012,36.30],Крюково:[55.9822,37.1613]};
map.setHeight(0);
const elev=(la,lo)=>map.elevAt(la,lo);

// arrows on map
function ribbon(pts,width,color,hsMul=1){
  const curve=new THREE.CatmullRomCurve3(pts,false,'catmullrom',0.5);const N=80;
  const pos=new Float32Array((N+1)*2*3),idx=[];
  const P=[],T=[];for(let i=0;i<=N;i++){P.push(curve.getPoint(i/N));T.push(curve.getTangent(i/N));}
  for(let i=0;i<=N;i++){const nx=-T[i].z,nz=T[i].x;const l=Math.hypot(nx,nz)||1;
    pos.set([P[i].x+nx/l*width/2,P[i].y,P[i].z+nz/l*width/2,P[i].x-nx/l*width/2,P[i].y,P[i].z-nz/l*width/2],i*6);if(i<N){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);
  const mat=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:0.95,depthTest:false});
  const m=new THREE.Mesh(g,mat);m.renderOrder=10;
  const head=new THREE.Mesh(new THREE.ConeGeometry(width*1.1,width*2.2,3),new THREE.MeshBasicMaterial({color,depthTest:false}));head.renderOrder=11;
  const grp=new THREE.Group();grp.add(m,head);
  grp.setP=(p)=>{p=clamp(p);const n=Math.max(0,Math.floor(p*N));g.setDrawRange(0,n*6);const i=Math.min(N,Math.max(1,n));
    head.position.copy(P[i]);head.position.y+=0.02;const tt=T[i];head.rotation.set(0,0,0);head.rotation.x=Math.PI/2;head.rotation.order='YXZ';head.rotation.y=Math.atan2(tt.x,tt.z);head.visible=p>0.02;m.visible=p>0.01;};
  grp.setP(0);return grp;}
const ground=(la,lo,up=0.35)=>{const [x,z]=ll2w(la,lo);return new THREE.Vector3(x,elev(la,lo)*0.016+up,z);};
// final heights are with s=1 -> arrows built using s=1
const redA=ribbon([ground(56.0356,35.9586),ground(56.04,36.4),ground(56.0,36.95),ground(55.985,37.10)],0.30,0xe5483f);
const redStop=new THREE.Mesh(new THREE.TorusGeometry(0.28,0.05,8,24),new THREE.MeshBasicMaterial({color:0xe5483f,depthTest:false}));redStop.position.copy(ground(55.982,37.17,0.45));redStop.rotation.x=Math.PI/2;redStop.renderOrder=12;
const blueA=ribbon([ground(55.76,37.55),ground(55.88,37.35),ground(55.98,37.12),ground(56.02,36.6),ground(56.03,36.05)],0.30,0x3d8bff);
const blueB=ribbon([ground(55.80,37.50),ground(56.05,37.30),ground(56.22,37.0),ground(56.32,36.75)],0.26,0x3d8bff);
map.group.add(redA,redStop,blueA,blueB);redA.visible=blueA.visible=blueB.visible=redStop.visible=false;
// markers
const markers={};
for(const [k,[la,lo]] of Object.entries(mapPts)){const m=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.5,10),new THREE.MeshBasicMaterial({color:k.startsWith('Мат')?0xffc83a:0xffffff,depthTest:false}));m.renderOrder=13;
  const p=ground(la,lo,0.3);m.position.copy(p);map.group.add(m);markers[k]=m;m.visible=false;}

// overlay
const ov=buildOverlay(document.getElementById('ov'),TL,{mapPts,project:(la,lo,upc)=>{const p=ground(la,lo,upc||0.9);p.project(cam);return [(p.x*0.5+0.5)*1080,(-p.y*0.5+0.5)*1920,p.z];},markers,
  ll2w,mapCamera:cam});

// ------------- camera per time ------------
function mapCam(t,c){
  const mid=new THREE.Vector3((VOL[0]+MOS[0])/2,0,(VOL[1]+MOS[1])/2);
  let pitch,d,az,tgt=mid.clone();
  if(t<27.4){const f=seg(t,17,27.4);pitch=lerp(1.25,0.62,smooth(f));d=lerp(20,16.5,f);az=lerp(0.1,0.45,f);tgt.x+=lerp(0,0,f);}
  else{const f=seg(t,100.4,120);pitch=lerp(0.8,0.6,smooth(f));d=lerp(17.5,15,smooth(f));az=lerp(0.38,0.5,smooth(f));}
  const hs=map.hs||0;tgt.y=0.4*hs;
  c.position.set(tgt.x+Math.cos(az)*Math.cos(pitch)*d,tgt.y+Math.sin(pitch)*d,tgt.z+Math.sin(az)*Math.cos(pitch)*d);c.lookAt(tgt);}
const ST={mapHs:-1};
function setMapHeight(s,grow){if(Math.abs(s-ST.mapHs)<1e-4&&Math.abs(grow-(ST.grow||0))<1e-4)return;ST.mapHs=s;ST.grow=grow;map.hs=s;map.setHeight(s);map.setObjects(s,grow);}

function globeCam(t,c){
  const f=seg(t,10.7,17.0);const e=ease(f);
  const d=lerp(4.2,1.012+0.34,Math.pow(e,0.8));
  // look target: Moscow direction; approach arc via Europe
  const eu=globe.dir2(50,15),mo=globe.mos;
  const dir=(f<0.5?eu.clone().lerp(mo,smooth(f/0.5)*0.35):eu.clone().lerp(mo,0.35+0.65*smooth((f-0.5)/0.5))).normalize();
  c.position.copy(dir.clone().multiplyScalar(d));
  const up=new THREE.Vector3(0,1,0);c.up.copy(up);
  c.lookAt(dir.clone().multiplyScalar(d>1.5?0.0:0.99).lerp(new THREE.Vector3(0,0,0),0));
  if(d<1.5){const tgtp=mo.clone().multiplyScalar(0.99);c.lookAt(tgtp);}
  c.up.set(0,1,0);
}
let tankT=0;
function battleCamHook(t,c){const z=lerp(75,18,seg(t,0,10.7));const bob=Math.sin(t*1.7)*0.05;
  c.position.set(rx(z)+1.5+Math.sin(t*0.4)*0.6,4.2+bob,z);c.lookAt(rx(z-120)+3,0.6,z-120);}
const SOV=[{t:0,p:[rx(8)-14,1.9,24],l:[rx(-60),1.5,-60]},{t:1,p:[rx(8)-12,2.1,20],l:[rx(-60),1.8,-60]}];
function soviet(t,c,t0,t1){const f=seg(t,t0,t1);c.position.set(rx(10)-9+f*3,1.75+f*0.5,14-f*3);c.lookAt(rx(-12)+f*3,1.2,-34);}

function frame(t){
  battle.setFog(0xaeb9c4,0.0095);
  let mode='battle',dip=0;
  const renderSplit=()=>{
    const tk=12+(t-27.4)*1.2;tankT=tk;
    battle.setFog(0xb3bcc6,0.0075);
    battle.update(t,cam,tk);
    renderer.setScissorTest(true);
    camTop.position.set(rx(-140)+3,3.4,-140);camTop.lookAt(rx(-270),2.0,-280);camTop.updateProjectionMatrix();
    renderer.setViewport(0,640,720,640);renderer.setScissor(0,640,720,640);renderer.render(battle.scene,camTop);
    soviet(t,camTop,27.4,35.5);
    renderer.setViewport(0,0,720,640);renderer.setScissor(0,0,720,640);renderer.render(battle.scene,camTop);
    renderer.setScissorTest(false);renderer.setViewport(0,0,720,1280);
  };
  const full=(scene,c)=>{renderer.setScissorTest(false);renderer.setViewport(0,0,720,1280);renderer.render(scene,c);};
  if(t<10.7){tankT=25+t*4;battleCamHook(t,cam);battle.setFog(0xb4bec8,0.0048);battle.update(t,cam,tankT);full(battle.scene,cam);}
  else if(t<17){globeCam(t,cam);{const dd=cam.position.length();const k=clamp((dd-1)*1.6,0.12,1);globe.pin.scale.setScalar(k);globe.ring.scale.setScalar(k*(1+0.3*Math.sin(t*6)));}globe.ring.material.opacity=0.6+0.4*Math.sin(t*6);full(globe.scene,cam);mode='globe';}
  else if(t<27.4){const f=seg(t,23,26.5);setMapHeight(smooth(f),smooth(seg(t,24.5,27.4)));mapCam(t,cam);
    map.uni.uMix.value=smooth(seg(t,20.4,21.8));map.uni.uDark.value=0;
    for(const k in markers)markers[k].visible=t>19.2&&!(k.startsWith('Мат')&&false);
    redA.visible=blueA.visible=blueB.visible=redStop.visible=false;full(map.scene,cam);mode='map';}
  else if(t<35.5){renderSplit();mode='split';}
  else if(t<45){tankT=0;soviet(t,cam,35.5,45);battle.update(t,cam,12+8*1.2);full(battle.scene,cam);mode='sov';}
  else if(t<75.4){
    const f=t-45;const th=0.35+f*0.028,R=lerp(105,66,seg(t,45,70)),H=lerp(62,30,seg(t,45,70));
    const cx=rx(-40);cam.position.set(cx+Math.sin(th)*R*0.9-20,H,-40+Math.cos(th)*R*0.9+30);cam.lookAt(cx,0,-45);
    battle.update(t,cam,0);full(battle.scene,cam);
    // PiP
    const p=Math.min(3,Math.floor((t-47.5)/6.6));const pk=[{p:[rx(0)-24,5,20],l:[rx(-6),1,-8]},{p:[rx(-30)+6,2,-30],l:[rx(-170),2.5,-200]},{p:[rx(-55)+16,1.7,-46],l:[rx(-66),1.3,-72]},{p:[rx(-28)-10,7,-18],l:[rx(-92),2,-100]}][Math.max(0,p)];
    const ff=clamp((t-47.5)/6.6-Math.max(0,p));camPip.position.set(...pk.p);camPip.position.x+=Math.sin(ff*1.2)*1.5;camPip.lookAt(...pk.l);camPip.updateProjectionMatrix();
    renderer.setScissorTest(true);renderer.setViewport(60,813,600,287);renderer.setScissor(60,813,600,287);renderer.render(battle.scene,camPip);renderer.setScissorTest(false);renderer.setViewport(0,0,720,1280);
    mode='pano';}
  else if(t<78.7){soviet(t,cam,75.4,78.7);battle.update(t,cam,0);full(battle.scene,cam);mode='matmap';}
  else if(t<100.4){
    const A=[rx(-28)+4,1.7,-30],A2=[rx(-38)+4,1.7,-40],AL=[rx(-70)+10,1.5,-72];
    const B=[rx(-57)-3.4,1.65,-51.5],B2=[rx(-57)-3.9,1.7,-52.5],BL=[rx(-57)-6.2,1.5,-57];
    const C=[rx(-98)-5,2.3,-86],C2=[rx(-102)-4,2.4,-92],CL=[rx(-128),2.4,-124];
    const D=[rx(-60)+4,1.9,-40],D2=[rx(-64)+6,2.0,-48],DL=[rx(-72)+10,1.4,-80];
    const K=[{t:78.7,p:A,l:AL},{t:84.6,p:A2,l:AL},{t:85.3,p:B,l:BL},{t:90.6,p:B2,l:BL},{t:91.3,p:C,l:CL},{t:95.6,p:C2,l:CL},{t:96.3,p:D,l:DL},{t:99.2,p:D2,l:DL},{t:100.4,p:[rx(-30)+4,17,-20],l:[rx(-95),1,-100]}];
    path(K,t,cam);battle.update(t,cam,0);full(battle.scene,cam);mode='recon';}
  else if(t<120){const hsOn=1;setMapHeight(1,1);mapCam(t,cam);map.uni.uMix.value=1;map.uni.uDark.value=0.0;
    for(const k in markers)markers[k].visible=true;
    redA.visible=blueA.visible=blueB.visible=redStop.visible=true;
    redA.setP(smooth(seg(t,101.2,105.5))*0.9);blueA.setP(smooth(seg(t,104.4,108.6)));blueB.setP(smooth(seg(t,105.4,109)));
    redStop.visible=t>105.6;redStop.scale.setScalar(1+0.15*Math.sin(t*5));
    full(map.scene,cam);mode='map2';}
  else if(t<132.4){const f=t-120.4;
    heritage.books.rotation.y=Math.sin(f*0.5)*0.2;heritage.books.position.set(0.75,2.0+Math.sin(f)*0.05,0);heritage.books.scale.setScalar(0.62);
    heritage.medal.rotation.y=Math.sin(f*0.9)*0.45;heritage.medal.scale.setScalar(0.6);heritage.medal.position.set(0.5,-0.05,0.5);
    heritage.dust.rotation.y=f*0.02;
    cam.position.set(0,0.6,9.6-Math.min(f,10)*0.08);cam.lookAt(0,0,0);
    full(heritage.scene,cam);mode='heritage';}
  else{const f=t-132.4;flag.wave(t);flag.flag.position.set(0.2,2.6,0);cam.position.set(0.2,0,11-f*0.08);cam.lookAt(0.2,0,0);full(flag.scene,cam);mode='flag';}
  ov.update(t,mode,cam);
}
window.__map=map;window.__redA=redA;window.__cam=cam;window.__ready=true;
window.setTime=(t)=>{frame(t);return true;};
frame(0);
