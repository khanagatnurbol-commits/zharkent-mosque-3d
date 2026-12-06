import {THREE,M,mat,box,cyl,grp,trap,grow,rise,fatLine,drawPart,lights,skyBG,setCam,lookCam,camKeys,P,EP,eo,ease,clamp,lerp,lerpV,flowDots,polyAt,train,truck,car} from './core.js';

const lab=(p,text,a,cls='',dx=0,dy=0)=>({p,text,a,cls,dx,dy});
const fadeIO=(t,a,b,f=.25)=>P(t,a,a+f)*(1-P(t,b-f,b));
function ground(s,size=800,color=0x9c8f6a,y=0){const g=new THREE.Mesh(new THREE.PlaneGeometry(size,size),mat(color,{roughness:1}));g.rotation.x=-Math.PI/2;g.position.y=y;g.receiveShadow=true;s.add(g);return g}
function noiseTerrain(s,size,seg,f,color,y0=0,flat=null){const g=new THREE.PlaneGeometry(size,size,seg,seg);g.rotateX(-Math.PI/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);let h=f(x,z);if(flat)h*=flat(x,z);p.setY(i,y0+h)}g.computeVertexNormals();const m=new THREE.Mesh(g,mat(color,{roughness:1,flatShading:true}));m.receiveShadow=true;s.add(m);return m}
const nz=(x,z)=>Math.sin(x*.031+1.3)*Math.cos(z*.027)+0.5*Math.sin(x*.071+z*.053)+0.25*Math.sin(x*.13-z*.11+2);
function dimLine(parent,a,b,color=0xffd54a){const l=fatLine([a,b],color,4,{depthTest:false});parent.add(l);
 const t1=fatLine([[a[0],a[1],a[2]],[a[0],a[1],a[2]]],color,4,{depthTest:false});return l}
function ticks(parent,a,b,n,color=0xffd54a,len=3,dir=[0,1,0]){const pts=[];for(const p of[a,b])pts.push([[p[0]-dir[0]*len,p[1]-dir[1]*len,p[2]-dir[2]*len],[p[0]+dir[0]*len,p[1]+dir[1]*len,p[2]+dir[2]*len]]);
 return pts.map(q=>{const l=fatLine(q,color,4,{depthTest:false});parent.add(l);return l})}
function instRow(geo,m,positions,parent){const im=new THREE.InstancedMesh(geo,m,positions.length);const o=new THREE.Object3D();
 positions.forEach((p,i)=>{o.position.set(p[0],p[1],p[2]);o.rotation.set(p[3]||0,p[4]||0,p[5]||0);o.scale.set(p[6]||1,p[7]||1,p[8]||1);o.updateMatrix();im.setMatrixAt(i,o.matrix)});
 im.castShadow=im.receiveShadow=true;im.count=0;parent.add(im);im.userData.N=positions.length;return im}
const showN=(im,k)=>{im.count=Math.round(im.userData.N*clamp(k));im.visible=im.count>0};
function scene0(top,bot,o={}){const s=new THREE.Scene();skyBG(s,top,bot);const sun=lights(s,o);return[s,sun]}

export const BUILDS={
// ================= HOOK =================
async hook({cam}){
 const [s]=scene0('#0c1420','#1c2a3a',{hemiI:1.3,sunI:1.6});
 // A: metro tunnel
 const A=grp(s);const tub=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.2,400,32,1,true),mat(0x6f6c66,{side:THREE.BackSide,roughness:.95}));tub.rotation.z=Math.PI/2;tub.position.y=3;A.add(tub);
 box(400,0.5,4.6,M.concreteD(),0,0.25,0,A);for(const z of[-.75,.75])box(400,.18,.12,M.rail(),0,.6,z,A);box(400,.25,.3,M.yellow(),0,.55,-1.9,A);
 const lm=new THREE.MeshBasicMaterial({color:0xfff2c0});for(let x=-200;x<200;x+=8)box(1.6,.12,.3,lm,x,5.9,1.4,A);
 for(let x=-200;x<200;x+=6){const r=new THREE.Mesh(new THREE.TorusGeometry(3.15,.08,6,32),mat(0x55524d));r.rotation.y=Math.PI/2;r.position.set(x,3,0);A.add(r)}
 const trA=train(60,3,{stripe:0x1e88e5,h:3.1,w:2.7});trA.rotation.y=Math.PI;trA.position.y=.3;A.add(trA);const amb=new THREE.AmbientLight(0xfff1d8,0);s.add(amb);const hl=new THREE.PointLight(0xfff3d0,0,60,1.5);hl.position.set(0,2,0);A.add(hl);
 // B: LRT over street
 const B=grp(s);ground(B,900,0x7d8a6a);box(900,.1,26,M.asphalt(),0,.05,0,B);
 for(let x=-400;x<400;x+=12){box(5,.12,.3,mat(0xffffff),x,.12,-6,B);box(5,.12,.3,mat(0xffffff),x,.12,6,B)}
 for(let x=-400;x<400;x+=36){cyl(1.2,1.4,11,M.concrete(),x,5.5,0,B,16);box(3,1.6,7,M.concrete(),x,11.6,0,B)}
 box(800,1.8,7.4,M.concrete(),0,13.3,0,B);for(const z of[-1.6,1.6])for(const d of[-.7,.7])box(800,.15,.12,M.rail(),0,14.3,z+d,B);
 const bm=[0xc9c4bb,0xa9b4bf,0xd9d1c2,0x8c9aa8];for(let x=-400;x<400;x+=28)for(const z of[-30,30]){const h=18+((x*7+z)%23+23)%23;box(22,h,18,mat(bm[Math.abs(x/28|0)%4]),x,h/2,z+(z>0?8:-8),B)}
 const trB=train(70,3,{stripe:0x1fa2ff,h:3.3,w:2.8});trB.position.set(0,14.2,1.6);B.add(trB);
 const carsB=[];for(let i=0;i<8;i++){const c=car([0xd8382c,0x3b6fb6,0xeeeeee,0x222222][i%4]);c.position.set(-200+i*55,0,i%2?-3.5:3.5);if(i%2)c.rotation.y=Math.PI;B.add(c);carsB.push(c)}
 // C: ice road (reconstruction)
 const C=grp(s);const ice=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),mat(0xcfe2f0,{roughness:.25,metalness:.1}));ice.rotation.x=-Math.PI/2;C.add(ice);
 noiseTerrain(C,1400,90,(x,z)=>Math.max(0,(Math.abs(z)-140))*0.18*(1.2+nz(x,z)),0xeef3f7,-2);
 for(let x=-500;x<500;x+=20)for(const z of[-6,6]){cyl(.08,.1,2.2,M.dark(),x,1.1,z,C,6);box(.5,.3,.05,M.red(),x,2.1,z,C)}
 const road=new THREE.Mesh(new THREE.PlaneGeometry(1000,9),mat(0xb3c4d1,{roughness:.6}));road.rotation.x=-Math.PI/2;road.position.y=.05;C.add(road);
 const uaz=truck(0x3d5a3a);C.add(uaz);
 return{scene:s,upd(t){
  const sh=t<2.4?0:t<4.8?1:2;A.visible=sh==0;B.visible=sh==1;C.visible=sh==2;
  if(sh==0){skyBG(s,'#0a0f16','#0a0f16');s.fog=new THREE.Fog(0x0a0f16,20,160);amb.intensity=1.6;trA.position.x=lerp(140,14,eo(P(t,0,2.4)));hl.intensity=40;hl.position.x=trA.position.x-34;lookCam(cam,[-12,2.6,-.8],[40,2.8,0]);return{chip:'3D реконструкция'}}
  amb.intensity=0;hl.intensity=0;if(sh==1){if(!B.userData.sky){B.userData.sky=1}skyBG(s,'#4f86c6','#dbe7f1');s.fog=new THREE.Fog(0xdbe7f1,200,700);const k=P(t,2.4,4.8);trB.position.x=lerp(-20,90,k);carsB.forEach((c,i)=>c.position.x+=(i%2?-1:1)*0.0);
   carsB.forEach((c,i)=>c.position.x=-200+i*55+(i%2?-1:1)*k*60);lookCam(cam,[-70+k*25,19,24],[10,14,0]);return{chip:'3D реконструкция'}}
  skyBG(s,'#8aa4bd','#e9eff4');s.fog=new THREE.Fog(0xe9eff4,150,700);const k=P(t,4.8,6.3);uaz.position.set(lerp(-60,20,k),0,-2.5);lookCam(cam,[uaz.position.x-26,6,15],[uaz.position.x+10,1.5,-2]);
  return{chip:'3D реконструкция • бұрынғы мұз жолы',labels:[lab([uaz.position.x,5,-2.5],'Мұз үстіндегі жол',P(t,5.0,5.3),'c',80,-110)]}}}
},
// ================= METRO =================
async metro({cam,sp}){
 const [s]=scene0('#16263a','#40556b',{hemiI:1.4,sunI:2.2,sunPos:[120,300,160]});
 const X=grp(s); // section block
 const soilC=[0x9b7b55,0x7f6347,0x6b5845],th=[8,16,22];let y=0;
 th.forEach((h,i)=>{const b=box(70,h,200,mat(soilC[i],{transparent:true,opacity:.28,depthWrite:false}),0,y-h/2,-80,X);b.castShadow=false;y-=h;
  const e=new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry),new THREE.LineBasicMaterial({color:0xd9c7a8,transparent:true,opacity:.5}));e.position.copy(b.position);X.add(e)});
 box(70,.6,200,mat(0x6f8f4a,{transparent:true,opacity:.25,depthWrite:false}),0,.3,-80,X);box(16,.2,200,mat(0x34373b,{transparent:true,opacity:.35,depthWrite:false}),0,.65,-80,X);
 const tun=[-8,8].map(x=>{const g=grp(X,x,-24,0);
  const rings=instRow(new THREE.CylinderGeometry(3.1,3.1,3.6,24,1,true),mat(0xc9c5bd,{side:THREE.DoubleSide}),Array.from({length:46},(_,i)=>[0,0,10-i*4,Math.PI/2,0,0]),g);
  const tbm=grp(g);cyl(3.3,3.3,10,M.yellow(),0,0,0,tbm).rotation.x=Math.PI/2;const head=grp(tbm,0,0,-5.3);cyl(3.35,3.35,.6,M.steel(),0,0,0,head).rotation.x=Math.PI/2;
  for(let k=0;k<6;k++){const sp=box(.5,6.4,.3,M.dark(),0,0,-.4,head);sp.rotation.z=k*Math.PI/6}
  return{g,rings,tbm,head}});
 // stations
 box(26,8,22,mat(0x5f7d9b,{transparent:true,opacity:.6}),0,-24,18,X);box(26,8,22,mat(0x9b5f5f,{transparent:true,opacity:.6}),0,-24,-178,X);
 const dim=fatLine([[8,-17,10],[8,-17,-170]],0xffd54a,5,{depthTest:false});X.add(dim);
 const tk=[[[8,-19.5,10],[8,-14.5,10]],[[8,-19.5,-170],[8,-14.5,-170]]].map(q=>{const l=fatLine(q,0xffd54a,5,{depthTest:false});X.add(l);return l});
 // inside group
 const I=grp(s,500,0,0);
 const tube=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.2,120,32,1,true),mat(0x8c8880,{side:THREE.BackSide}));tube.rotation.x=Math.PI/2;tube.position.set(0,3,-60);I.add(tube);
 for(let z=0;z>-120;z-=3.6){const r=new THREE.Mesh(new THREE.TorusGeometry(3.15,.07,6,28),mat(0x6d6a64));r.position.set(0,3,z);I.add(r)}
 const lm=new THREE.MeshBasicMaterial({color:0xfff2c0});for(let z=-2;z>-120;z-=7)box(.3,.12,1.6,lm,1.5,5.9,z,I);
 const slab=box(4.8,.6,120,M.concrete(),0,.3,-60,I);slab.geometry.translate(0,0,60);slab.position.z=0;
 const rails=[-.75,.75].map(x=>{const r=box(.14,.2,120,M.rail(),x,.72,0,I);r.geometry.translate(0,0,-60);return r});
 const cr=box(.3,.25,120,M.yellow(),-2.0,.75,0,I);cr.geometry.translate(0,0,-60);
 const slp=instRow(new THREE.BoxGeometry(2.4,.16,.3),M.concreteD(),Array.from({length:150},(_,i)=>[0,.66,-i*.8]),I);
 // station hall
 const st=grp(I,0,0,-120);box(26,.6,80,M.concrete(),5,-.3,-40,st);box(9,1.1,74,mat(0xd7d3cc),7.5,.55,-40,st);box(.4,.06,74,M.yellow(),3.3,1.12,-40,st);
 box(30,.5,80,mat(0xe8e4dc),5,9.5,-40,st);for(let z=-4;z>-80;z-=8)cyl(.45,.45,8.4,mat(0xcfc8bb),9,4.8,z,st,16);
 for(let z=-4;z>-80;z-=6)box(1,.1,4,lm,7,9.2,z,st);box(1,8,80,mat(0xc8b48a),12.2,4.6,-40,st);box(1,8,80,mat(0x9aa3ab),-4.5,4.6,-40,st);
 for(const x of[-.75,.75])box(.14,.2,80,M.rail(),x,.72,-40,st);box(4.8,.6,80,M.concrete(),0,.3,-40,st);
 const sign=box(8,1.4,.3,mat(0x1e3a5f),7,6.8,-12,st);
 const tr=train(54,3,{stripe:0xe1251b,h:3.1,w:2.7});tr.rotation.y=Math.PI/2;tr.position.set(0,.3,40);I.add(tr);
 return{scene:s,upd(t){
  if(t<17){X.visible=true;I.visible=false;s.fog=null;
   tun.forEach((u,i)=>{const k=EP(t,12.2+i*.3,16.6+i*.1);const z=lerp(15,-172,k);u.tbm.position.z=z+5;u.head.rotation.z=t*6;showN(u.rings,clamp((10-z)/182))});
   const kd=P(t,12.6,13.4);drawPart(dim,kd);tk.forEach(l=>l.visible=kd>0.9);
   camKeys(cam,[{t:12,target:[0,-20,-70],dist:240,yaw:42,pitch:24},{t:17,target:[0,-22,-85],dist:215,yaw:32,pitch:20}],t);
   return{labels:[lab([8,-16,-80],'1 593 м',P(t,13.2,13.5),'dim',0,0),lab([-8,-24,-120],'Сол жақ тоннель',fadeIO(t,13.6,16.9),'sm',-120,-60),lab([8,-24,-40],'Оң жақ тоннель',fadeIO(t,13.6,16.9),'sm',150,40),
    lab([0,-24,18],'Б. Момышұлы',fadeIO(t,12.3,16.9),'sm',-60,90),lab([0,-24,-178],'Қалқаман',fadeIO(t,12.3,16.9),'r',0,-70),lab([0,-24,u_(tun)],'Қабырға сақиналары',fadeIO(t,14.5,16.9),'sm c',-160,120)]}}
  X.visible=false;I.visible=true;s.fog=new THREE.Fog(0x0b1118,30,140);
  slab.scale.z=Math.max(.001,EP(t,17.0,18.2));rails.forEach(r=>r.scale.z=Math.max(.001,EP(t,17.6,18.8)));showN(slp,EP(t,17.3,18.5));cr.scale.z=Math.max(.001,EP(t,18.2,19.2));
  const ktr=EP(t,20.2,21.7);tr.position.z=lerp(20,-150,ktr)+500*0;tr.position.z=lerp(10,-152,ktr);
  const kc=EP(t,19.2,20.4);const cp=lerpV([0,2.4,4],[9,3.4,-178],kc),ct=lerpV([0,1.6,-40],[0,2,-125],kc);lookCam(cam,[500+cp[0],cp[1],cp[2]],[500+ct[0],ct[1],ct[2]]);
  return{labels:[lab([500-1.2,.7,-12],'Жүріс рельстері',fadeIO(t,17.7,19.2),'sm',-130,-90),lab([500-2,.8,-8],'Контакт рельсі',fadeIO(t,18.4,19.3),'sm',-90,90),lab([507,6.8,-132],'«Қалқаман»',fadeIO(t,20.4,22),'r',0,-60)]}}};
 function u_(tu){return -100}
},
// ================= KOKSARAY =================
async koksaray({cam}){
 const [s]=scene0('#6f9fd1','#e6eef3',{shadow:2048,shadowBox:260,sunPos:[200,300,120]});
 ground(s,1600,0xb5a27a);
 const riverPts=[[-150,-300],[-130,-150],[-150,0],[-125,150],[-145,300]];
 const rcurve=new THREE.CatmullRomCurve3(riverPts.map(p=>new THREE.Vector3(p[0],0,p[1])));
 const rg=new THREE.TubeGeometry(rcurve,80,9,6,false);const river=new THREE.Mesh(rg,M.water());river.scale.y=.08;river.position.y=.3;s.add(river);
 // reservoir dam ring (rounded rect) via segments
 const C=[40,10],RX=95,RZ=70;const ring=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2;ring.push([C[0]+RX*Math.cos(a),C[1]+RZ*Math.sin(a)])}
 const dams=ring.map((p,i)=>{const q=ring[(i+1)%24];const L=Math.hypot(q[0]-p[0],q[1]-p[1]);const d=trap(L+2,9,3,4,mat(0xa38a62),s);d.position.set((p[0]+q[0])/2,0,(p[1]+q[1])/2);d.rotation.y=-Math.atan2(q[1]-p[1],q[0]-p[0]);return d});
 const resW=new THREE.Mesh(new THREE.CircleGeometry(1,48),M.water());resW.rotation.x=-Math.PI/2;resW.scale.set(RX-4,RZ-4,1);resW.position.set(C[0],0.2,C[1]);s.add(resW);
 // inlet canal & structure
 const inl=[[-128,-60,0],[-90,-55,0],[-45,-48,0]];const canal=fatLine(inl.map(p=>[p[0],.6,p[1]]),0x3d8fd0,14);s.add(canal);
 const node=grp(s,-118,0,-59);box(10,6,16,M.concrete(),0,3,0,node);for(let i=-1;i<=1;i++)box(2.4,4,.6,M.steel(),0,5,i*4.6,node);
 const outl=[[-40,70],[-90,95],[-135,105]];const canal2=fatLine(outl.map(p=>[p[0],.6,p[1]]),0x3d8fd0,12);s.add(canal2);
 const node2=grp(s,-44,0,69);box(8,5,10,M.concrete(),0,2.5,0,node2);
 const fl1=flowDots(s,inl.map(p=>[p[0],2,p[1]]),10,0xbff0ff,1.6),fl2=flowDots(s,outl.map(p=>[p[0],2,p[1]]),9,0xbff0ff,1.6),flR=flowDots(s,riverPts.map(p=>[p[0],2,p[1]]),16,0xbff0ff,1.5);
 const arrow=fatLine([[-150,4,-250],[-150,4,-120]],0x9fe3ff,3);s.add(arrow);
 // fields downstream
 const fields=[];for(let i=0;i<6;i++)for(let j=0;j<3;j++){const f=box(26,.4,22,mat(0xb39f6a),-230+j*30,.2,150+i*26,s);fields.push(f)}
 const green=new THREE.Color(0x5f9b3c),dry=new THREE.Color(0xb39f6a);
 return{scene:s,upd(t){
  dams.forEach((d,i)=>grow(d,EP(t,25.3+i*.04,26.4+i*.04)));grow(node,EP(t,26.6,27.3));grow(node2,EP(t,26.9,27.5));
  drawPart(canal,EP(t,26.2,27.0));drawPart(canal2,EP(t,26.6,27.4));
  const kw=EP(t,27.4,29.6);resW.visible=kw>0;resW.position.y=lerp(.2,3.2,kw);resW.scale.set((RX-4)*(0.3+.7*kw),(RZ-4)*(0.3+.7*kw),1);
  fl1.userData.upd(t,P(t,27.2,27.5)*(1-P(t,29.4,29.7)));fl2.userData.upd(t,P(t,28.9,29.2));flR.userData.upd(t,1);
  const kf=EP(t,29.8,31.2);fields.forEach((f,i)=>{f.material=f.material.clone?f.material:f.material;});
  if(!fields[0].userData.m){fields.forEach(f=>{f.material=f.material.clone();f.userData.m=1})}fields.forEach((f,i)=>f.material.color.copy(dry).lerp(green,clamp(kf*1.4-i*.02)));
  camKeys(cam,[{t:25.3,target:[-40,0,0],dist:720,yaw:-25,pitch:50},{t:29,target:[-45,0,15],dist:640,yaw:-12,pitch:46},{t:32,target:[-90,0,70],dist:560,yaw:-28,pitch:42}],t);
  return{labels:[lab([-135,2,-150],'Сырдария',fadeIO(t,25.4,29.3),'c',-40,-40),lab([-118,6,-59],'Су қабылдағыш торап',fadeIO(t,26.9,29.3),'sm',-40,-120),lab([C[0]+RX,4,C[1]],'Үйінді бөгет',fadeIO(t,25.8,28.5),'sm',30,-70),
   lab([C[0],3,C[1]],'Қойма',fadeIO(t,27.8,29.3),'c',0,-20),lab([-90,1,95],'Су шығару арнасы',fadeIO(t,28.9,32),'sm c',80,40),lab([-200,1,200],'Егіске су',fadeIO(t,30.2,32),'g',-40,-80)]}}};
},
// ================= MOINAK =================
async moinak({cam}){
 const [s]=scene0('#7aa6d6','#eef2f5',{shadow:2048,shadowBox:220,sunPos:[-150,280,200]});
 noiseTerrain(s,1400,120,(x,z)=>z<-32?Math.max(0,(x<60?60:20)+14*nz(x*.7,z*.7)+Math.min(60,(-z-32)*.5)):-20,0x8a7a62,-10);
 // section profile (x: -200 .. 200), high left, low right
 const sh=new THREE.Shape();sh.moveTo(-200,-30);sh.lineTo(200,-30);sh.lineTo(200,0);sh.lineTo(90,0);sh.lineTo(40,50);sh.lineTo(-40,75);sh.lineTo(-200,80);sh.closePath();
 const rockG=new THREE.ExtrudeGeometry(sh,{depth:60,bevelEnabled:false});rockG.translate(0,0,-30);
 const rock=new THREE.Mesh(rockG,mat(0x7d7166,{transparent:true,opacity:.42,depthWrite:false,flatShading:true}));s.add(rock);
 const edge=new THREE.LineSegments(new THREE.EdgesGeometry(rockG),new THREE.LineBasicMaterial({color:0xe8dcc8,transparent:true,opacity:.6}));s.add(edge);
 // dam & reservoir at left top (gorge along z)
 const dam=trap(70,40,8,34,M.rock(),s);dam.rotation.y=0;dam.position.set(-120,80,0);dam.rotation.y=Math.PI/2;
 const resW=box(90,1,64,M.water(),-175,80,0,s);
 const intake=grp(s,-100,80,-12);box(8,22,8,M.concrete(),0,11,0,intake);
 // tunnel path
 const tpath=[[-100,80,-12],[-100,62,-12],[-40,60,-12],[40,30,-12],[100,8,-12],[130,8,-12]];
 const tl=fatLine(tpath,0x9fe3ff,7);s.add(tl);const td=flowDots(s,tpath,14,0xd6f4ff,1.6);
 // powerhouse
 const ph=grp(s,140,0,-12);box(34,20,26,mat(0xd7dde3,{transparent:true,opacity:.35,depthWrite:false}),0,10,0,ph);box(34,1,26,M.concrete(),0,20,0,ph);
 const tur=grp(ph,-6,6,0);cyl(5,5,1.5,M.steel(),0,0,0,tur);for(let k=0;k<8;k++){const b=box(4.2,1.2,.6,M.blue(),2,0,0,tur);b.rotation.y=k*Math.PI/4;b.position.set(Math.cos(k*Math.PI/4)*2.5,0,Math.sin(k*Math.PI/4)*2.5);b.rotation.y=-k*Math.PI/4}
 const shaft=cyl(.8,.8,8,M.steel(),-6,11,0,ph,12);const gen=grp(ph,-6,15,0);cyl(5.5,5.5,4,M.red(),0,0,0,gen);box(1,4.2,11.5,M.dark(),0,0,0,gen);
 // power line to town
 const towers=[];for(let i=0;i<5;i++){const x=180+i*55;const tw=grp(s,x,0,-12);cyl(.5,1.4,34,M.steel(),0,17,0,tw,6);box(14,.8,.8,M.steel(),0,32,0,tw);towers.push(tw)}
 const wire=fatLine([[150,24,-12],...towers.map(t=>[t.position.x,31,-12]),[430,14,-12]],0x444444,2);s.add(wire);
 const pulse=fatLine([[150,24,-12],...towers.map(t=>[t.position.x,31,-12]),[430,14,-12]],0xffe27a,6);s.add(pulse);
 const town=grp(s,460,0,-10);const winM=mat(0x333a44,{emissive:0x000000});const houses=[];for(let i=0;i<14;i++){const h=box(10,6+i%4*3,10,mat(0xc9c0b0),(i%5)*14,3,Math.floor(i/5)*14-14,town);houses.push(h);const w=box(10.2,1.4,10.2,winM,(i%5)*14,4+i%4,Math.floor(i/5)*14-14,town)}
 return{scene:s,upd(t){
  grow(dam,EP(t,35.2,36.6));const kr=EP(t,36.4,37.6);resW.visible=kr>0;resW.scale.y=Math.max(.01,kr*28);resW.position.y=80+kr*14;grow(intake,EP(t,36.8,37.4));
  drawPart(tl,EP(t,37.2,38.0));td.userData.upd(t*2.2,P(t,37.6,37.9));
  tur.rotation.y=t*EP(t,38.2,39)*9;gen.rotation.y=tur.rotation.y;
  drawPart(pulse,EP(t,39.3,40.6));winM.emissive.setHex(t>40.5?0xffd27a:0x000000);winM.emissiveIntensity=EP(t,40.5,41)*1.4;
  camKeys(cam,[{t:35.2,target:[-110,70,0],dist:330,yaw:20,pitch:22},{t:37.6,target:[0,40,0],dist:560,yaw:12,pitch:16},{t:39.3,target:[130,12,-12],dist:150,yaw:22,pitch:14},{t:42,target:[300,20,-12],dist:480,yaw:10,pitch:16}],t);
  return{labels:[lab([-120,110,0],'Тас үйінді бөгет',fadeIO(t,35.6,37.6),'sm',-60,-80),lab([-175,94,0],'Су қоймасы',fadeIO(t,36.8,38.3),'c',-20,-60),lab([-100,102,-12],'Су қабылдағыш',fadeIO(t,37.1,38.6),'sm',90,-70),
   lab([0,45,-12],'Қысымды тоннель',fadeIO(t,37.6,39.2),'c',40,-70),lab([134,6,-12],'Турбина',fadeIO(t,38.4,40),'sm',-120,60),lab([134,15,-12],'Генератор',fadeIO(t,38.6,40),'sm',110,-60),lab([520,12,-10],'Электр жарығы',fadeIO(t,40.6,42),'g',0,-70)]}}};
},
// ================= RAIL =================
async rail({cam}){
 const [s]=scene0('#86aedb','#f1ebdd',{shadow:2048,shadowBox:120,sunPos:[100,200,140]});
 noiseTerrain(s,1600,80,(x,z)=>2*nz(x*.5,z*.5),0xc2ad7e,-1.5);
 const L=300;const emb=trap(L,16,9,2.4,mat(0x9a7a55),s);emb.geometry.translate(L/2,0,0);emb.position.x=-150;
 const bal=trap(L,8.6,5.4,0.9,M.gravel(),s);bal.geometry.translate(L/2,0,0);bal.position.set(-150,2.4,0);
 const slp=instRow(new THREE.BoxGeometry(.3,.25,3.4),M.concreteD(),Array.from({length:300},(_,i)=>[-150+i+.5,3.4,0]),s);
 const rails=[-.76,.76].map(z=>{const r=box(L,.22,.14,M.rail(),0,3.62,z,s);r.geometry.translate(L/2,0,0);r.position.x=-150;return r});
 const tr=grp(s);const loco=train(20,1,{color:0x2b6cb0,stripe:0xf2b705,h:3.6,w:3});tr.add(loco);
 for(let i=0;i<7;i++){const w=grp(tr,-16-i*14.5,0,0);box(13.5,3.2,3,mat([0x9a3b2f,0x5a6b7a,0x3d6b4f][i%3]),0,2.6,0,w);box(12,.6,2.2,M.dark(),0,.7,0,w)}
 tr.position.set(-260,3.6,0);
 const sign=grp(s,140,0,8);cyl(.15,.15,6,M.steel(),0,3,0,sign,6);box(12,3,.3,mat(0x1e5aa8),0,6,0,sign);
 return{scene:s,upd(t){
  emb.scale.x=Math.max(.001,EP(t,45.4,46.6));bal.scale.x=Math.max(.001,EP(t,46.3,47.3));bal.visible=t>46.3;showN(slp,EP(t,46.9,48.2));rails.forEach(r=>{r.scale.x=Math.max(.001,EP(t,47.7,48.7));r.visible=t>47.7});
  tr.position.x=lerp(-150,90,EP(t,48.6,51.2));tr.visible=t>48.5;
  camKeys(cam,[{t:45.4,target:[-40,2,0],dist:170,yaw:-55,pitch:26},{t:48.4,target:[10,3,0],dist:125,yaw:-35,pitch:20},{t:51,target:[60,4,0],dist:150,yaw:-25,pitch:16}],t);
  return{labels:[lab([-90,2.4,6],'Жер төсемі',fadeIO(t,45.6,47.4),'sm',0,80),lab([-40,3.2,3],'Қиыршық тас',fadeIO(t,46.6,48.0),'sm',-40,90),lab([0,3.5,1.7],'Шпал',fadeIO(t,47.3,48.6),'sm',60,90),lab([40,3.8,-.8],'Рельс',fadeIO(t,47.9,49),'sm',40,-80),lab([140,7.6,8],'Бейнеу →',fadeIO(t,48.6,51),'r',0,-60)]}}};
},
// ================= BAKAD =================
async bakad({cam}){
 const [s]=scene0('#7fb0e0','#eef1ee',{shadow:2048,shadowBox:140,sunPos:[120,260,150]});
 noiseTerrain(s,1400,60,(x,z)=>1.2*nz(x,z),0x8aa264,-4);
 // layered cross-section at origin, along Z
 const Ls=[['Жер төсемі',0x8a6a48,1.6,34],['Құм қабаты',0xc9b07a,.8,31],['Қиыршық тас',0x8d877d,.8,30],['Асфальт негізі',0x4a4c4f,.5,29],['Үстіңгі асфальт',0x2e3134,.35,28.4]];
 let yy=0;const layers=Ls.map(([n,c,h,w])=>{const b=box(w,h,90,mat(c),0,yy+h/2,0,s);b.userData.y=yy+h/2;b.userData.n=n;yy+=h;return b});
 const marks=[];for(let z=-40;z<45;z+=8)for(const x of[-7,0,7])marks.push(box(.3,.05,4,mat(0xffffff),x,yy+.03,z,s));
 // crossing road & overpass at z=-140
 box(400,4.3,16,M.asphalt(),0,-1.85,-150,s);
 const piers=[-12,12].map(x=>cyl(1.2,1.2,8,M.concrete(),x,4,-150,s,16));
 const deck=box(29,1.4,48,M.concrete(),0,8.7,-150,s);const deckTop=box(28,.3,48,M.asphalt(),0,9.5,-150,s);deck.add(deckTop);deckTop.position.set(0,.85,0);
 box(28.4,.3,100,M.asphalt(),0,3.85,-70,s);
 const crane=grp(s,24,0,-150);cyl(.6,.6,30,M.yellow(),0,15,0,crane,8);const boom=box(30,.8,.8,M.yellow(),-14,30,0,crane);const hook=fatLine([[-26,30,0],[-26,10,0]],0x222222,2);crane.add(hook);
 // city cluster far
 const city=grp(s,-190,0,-260);for(let i=0;i<30;i++){const h=12+((i*37)%40);box(12,h,12,mat([0xc7c2b8,0xa8b3bd,0xd6cfbf][i%3]),(i%6)*18,h/2,Math.floor(i/6)*18,city)}
 // ramp path for truck
 const path=[[-160,0.5,-150],[-60,0.5,-150],[-30,0.5,-145],[-18,1,-125],[-8,3,-100],[-5,4,-70],[-5,4.4,0],[-5,4.4,60]];
 const tk=truck(0xe1251b);s.add(tk);
 return{scene:s,upd(t){
  layers.forEach((b,i)=>{const k=EP(t,54.4+i*.4,54.9+i*.4);b.visible=k>0;b.position.y=b.userData.y+(1-k)*8;b.scale.y=Math.max(.01,k)});marks.forEach(m=>m.visible=t>56.6);
  const kd=EP(t,56.2,57.4);deck.position.y=lerp(26,8.7,kd);deck.visible=t>56;hook.visible=kd<1&&t>56;
  const ktk=EP(t,57.6,60);const p=polyAt(path,ktk),p2=polyAt(path,Math.min(1,ktk+.01));tk.position.set(...p);tk.rotation.y=Math.atan2(-(p2[2]-p[2]),p2[0]-p[0]);tk.visible=t>57.5;
  camKeys(cam,[{t:54.4,target:[0,2,45],dist:62,yaw:8,pitch:9},{t:56.3,target:[0,4,-90],dist:150,yaw:50,pitch:24},{t:60,target:[-40,4,-110],dist:220,yaw:60,pitch:30}],t);
  const L=layers.map((b,i)=>lab([-9+i*4.5,b.userData.y,45],b.userData.n,fadeIO(t,54.5+i*.4,56.3),'sm',0,-130-(4-i)*0-i*50));
  return{labels:[...L,lab([0,10,-150],'Жол өткелі',fadeIO(t,56.6,58.6),'sm',-130,-80),lab([-160,8,-230],'Қала орталығы',fadeIO(t,57.8,60),'w',0,60),lab([...p.slice(0,1),8,p[2]],'Транзит жүк көлігі',fadeIO(t,58.2,60),'r',90,-60)]}}};
},
// ================= SEMEY =================
async semey({cam}){
 const [s]=scene0('#79a7d8','#eef3f6',{shadow:2048,shadowBox:120,sunPos:[80,200,120]});
 const water=new THREE.Mesh(new THREE.PlaneGeometry(130,900),M.water());water.rotation.x=-Math.PI/2;water.position.y=0;s.add(water);
 noiseTerrain(s,1400,80,(x,z)=>Math.abs(x)<60?-3:2+1.5*nz(x,z),0x9aa36d,0,null);
 const S=37.5; // half span (1 unit = 10 m)
 const pyl=[-S,S].map(x=>{const g=grp(s,x,0,0);cyl(1.4,1.8,4,M.concrete(),0,-1,0,g);for(const z of[-6,6])box(1.6,34,1.6,M.white(),0,17,z,g);box(1.6,1.6,13.6,M.white(),0,33,0,g);box(1.4,1.2,13.6,M.white(),0,20,0,g);return g});
 const deckY=9;const cab=z=>{const pts=[];const add=(x,y)=>pts.push([x,y,z]);add(-66,4);add(-S,34);for(let i=1;i<20;i++){const x=-S+2*S*i/20;add(x,deckY+2+ (34-deckY-2)*Math.pow(x/S,2))}add(S,34);add(66,4);return pts};
 const cables=[-6,6].map(z=>{const l=fatLine(cab(z),0xdfe6ee,5);s.add(l);return l});
 const hangers=[];for(let i=1;i<20;i++){const x=-S+2*S*i/20;const y=deckY+2+(34-deckY-2)*Math.pow(x/S,2);for(const z of[-6,6]){const l=fatLine([[x,y,z],[x,deckY+.6,z]],0xc9d3de,2);s.add(l);hangers.push(l)}}
 const segs=[];for(let i=0;i<20;i++){const x=-S+2*S*(i+.5)/20;const d=box(2*S/20-.1,1.2,13,M.concreteD(),x,deckY,0,s);const r=box(2*S/20-.1,.15,11,M.asphalt(),0,.7,0,d);segs.push(d)}
 box(30,1.2,13,M.concreteD(),-S-15,deckY-.5,0,s).rotation.z=.1;box(30,1.2,13,M.concreteD(),S+15,deckY-.5,0,s).rotation.z=-.1;
 for(const x of[-66,66])box(5,4,16,M.concrete(),x,2,0,s);
 const dim=fatLine([[-S,40,0],[S,40,0]],0xffd54a,5,{depthTest:false});s.add(dim);
 const c1=car(0xe1251b);c1.position.set(0,deckY+.6,2.5);s.add(c1);
 const lp1=fatLine([[0,deckY+1.4,2.5],[0,deckY+.8,6]],0xff5a4f,7,{depthTest:false});s.add(lp1);
 const lp2=fatLine([[-2,deckY+.8,6],[-2,deckY+2.3,6]],0xff5a4f,7,{depthTest:false});s.add(lp2);
 const lp3=fatLine(cab(6).slice(1,11).reverse(),0xff5a4f,7,{depthTest:false});s.add(lp3);
 return{scene:s,upd(t){
  pyl.forEach((p,i)=>grow(p,EP(t,62.6+i*.15,63.8+i*.15)));cables.forEach(c=>drawPart(c,EP(t,63.6,64.8)));
  hangers.forEach((h,i)=>h.visible=t>64.6+(i>>1)*.055);
  segs.forEach((d,i)=>{const k=EP(t,65.6+Math.abs(i-9.5)*.06,66.3+Math.abs(i-9.5)*.06);d.visible=k>0;d.position.y=lerp(0,deckY,k)});
  drawPart(dim,EP(t,63.9,64.6));c1.visible=t>67;c1.position.x=lerp(-20,0,EP(t,67,67.6));
  drawPart(lp1,EP(t,67.6,67.9));drawPart(lp2,EP(t,67.9,68.2));drawPart(lp3,EP(t,68.2,68.9));
  camKeys(cam,[{t:62.6,target:[0,16,0],dist:190,yaw:30,pitch:12},{t:66,target:[0,16,0],dist:175,yaw:20,pitch:10},{t:67.5,target:[0,14,3],dist:80,yaw:15,pitch:12},{t:69,target:[-8,18,3],dist:95,yaw:25,pitch:14}],t);
  return{labels:[lab([0,40,0],'750 м',P(t,64.4,64.7),'dim',0,-34),lab([-S,34,-6],'Пилон',fadeIO(t,63.0,65.0),'sm',90,-60),lab([S*.6,24,6],'Негізгі арқан',fadeIO(t,64.2,65.8),'sm',90,-60),lab([10,12,6],'Тік аспалар',fadeIO(t,65.0,66.8),'sm',110,90),
   lab([0,deckY+2,2.5],'Жүктеме',fadeIO(t,67.6,69),'r',-140,90)]}}};
},
// ================= BUKHTARMA =================
async bukh({cam}){
 const [s]=scene0('#88b0d8','#eef3f6',{shadow:2048,shadowBox:160,sunPos:[100,220,140]});
 noiseTerrain(s,1600,90,(x,z)=>Math.abs(x)<90?-14:Math.min(30,(Math.abs(x)-90)*.35)*(1+.3*nz(x,z)),0xb69f73,0);
 const bed=new THREE.Mesh(new THREE.PlaneGeometry(200,600),mat(0x6e6252));bed.rotation.x=-Math.PI/2;bed.position.y=-14;s.add(bed);
 const water=new THREE.Mesh(new THREE.BoxGeometry(190,14,600),mat(0x2f6fa3,{transparent:true,opacity:.38,depthWrite:false,roughness:.1}));water.position.y=-7;s.add(water);
 const top=new THREE.Mesh(new THREE.PlaneGeometry(190,600),mat(0x2f6fa3,{transparent:true,opacity:.55,roughness:.1}));top.rotation.x=-Math.PI/2;top.position.y=0.01;s.add(top);
 const iceM=mat(0xdbe9f3,{roughness:.3});
 const N=14,span=180/N;const piers=[];for(let i=0;i<=N;i++){const x=-90+i*span;const g=grp(s,x,0,0);cyl(1.2,1.2,8,M.concreteD(),0,-18,0,g,12);box(4,2,8,M.concrete(),0,-14,0,g);for(const z of[-2.2,2.2])cyl(.9,.9,20,M.concrete(),0,-4,z,g,14);box(2,1.4,8,M.concrete(),0,6.6,0,g);piers.push(g)}
 const gird=[];for(let i=0;i<N;i++){const x=-90+(i+.5)*span;const g=grp(s,x,7.9,0);for(const z of[-2.6,-.9,.9,2.6])box(span-.2,1.1,.6,mat(0xa9a59c),0,0,z,g);box(span-.2,.4,9,M.concrete(),0,.75,0,g);box(span-.2,.1,7,M.asphalt(),0,1,0,g);box(span*.4,.12,.15,mat(0xffffff),0,1.06,0,g);gird.push(g)}
 const ferry=grp(s,0,0,40);box(18,2,7,M.white(),0,1,0,ferry);box(6,3,4,mat(0x3d6fa8),-2,3.5,0,ferry);const fcar=car(0x3d5a3a);fcar.position.set(4,2,0);ferry.add(fcar);
 const icecar=truck(0x3d5a3a);icecar.scale.setScalar(.7);icecar.position.set(0,0,40);s.add(icecar);
 const vcar=car(0xe1251b);vcar.position.y=9;s.add(vcar);
 return{scene:s,upd(t){
  const fb=t>=75.4&&t<76.9;const ice=t>=76.15&&t<76.9;
  top.material=ice?iceM:top.material===iceM?mat(0x2f6fa3,{transparent:true,opacity:.55,roughness:.1}):top.material;
  piers.forEach((p,i)=>{const k=EP(t,72+i*.08,72.8+i*.08);p.visible=k>0;p.position.y=lerp(-20,0,k)});
  gird.forEach((g,i)=>{const k=EP(t,73.6+i*.1,74.2+i*.1);g.visible=k>0&&!fb;g.position.y=lerp(20,7.9,k)});piers.forEach(p=>p.visible=p.visible&&!fb);
  ferry.visible=fb&&!ice;ferry.position.x=lerp(-60,40,P(t,75.4,76.15));icecar.visible=ice;icecar.position.x=lerp(-50,30,P(t,76.15,76.9));
  vcar.visible=t>=76.9;vcar.position.x=lerp(-95,95,P(t,76.9,79));
  if(fb)camKeys(cam,[{t:75.4,target:[0,0,40],dist:110,yaw:20,pitch:20},{t:76.9,target:[0,0,40],dist:100,yaw:30,pitch:18}],t);
  else camKeys(cam,[{t:72,target:[-20,-6,0],dist:160,yaw:25,pitch:6},{t:75.4,target:[0,4,0],dist:200,yaw:35,pitch:16},{t:76.9,target:[-40,8,0],dist:60,yaw:30,pitch:14},{t:79,target:[40,8,0],dist:70,yaw:40,pitch:12}],t);
  return{labels:fb?[lab([0,4,40],ice?'Қыс: мұз үстімен':'Жаз: паром',1,'c',0,-90)]:[lab([-90+span*3,-14,0],'Су астындағы іргетас',fadeIO(t,72.4,74.4),'sm',-60,120),lab([-90+span*5,0,4],'Тіректер',fadeIO(t,72.8,74.6),'sm',90,90),lab([0,8.5,4],'Аралық арқалықтар',fadeIO(t,74,75.4),'sm',-30,-90),
   lab([vcar.position.x,10,0],'2 жолақ',fadeIO(t,77.2,79),'r',0,-70),lab([-120,10,0],'Самар жағы',fadeIO(t,77,79),'w',30,-40),lab([120,10,0],'Күршім жағы',fadeIO(t,77,79),'w',-30,-40)],
   chip:fb?'Бұрын • 3D реконструкция':null}}};
},
// ================= MOSQUE =================
async mosque({cam}){
 const [s]=scene0('#6fa2da','#f4efe6',{shadow:2048,shadowBox:200,sunPos:[150,260,120]});
 ground(s,2000,0xb9c39a);
 const base=box(150,4,110,mat(0xe9e3d6),0,2,0,s);
 const vol=grp(s);box(96,30,72,mat(0xf1ece2),0,19,0,vol);for(let i=-4;i<=4;i++){box(6,14,1,mat(0xc9bfa9),i*10,14,36.2,vol)}
 const MIN=[[-66,-46],[66,-46],[-66,46],[66,46]].map(([x,z])=>{const g=grp(s,x,4,z);cyl(3.2,3.8,40,M.white(),0,20,0,g,16);cyl(4.6,4.6,2,mat(0xd9cfb9),0,40,0,g,16);cyl(2.8,3.2,36,M.white(),0,59,0,g,16);cyl(4,4,2,mat(0xd9cfb9),0,77,0,g,16);cyl(2.4,2.8,30,M.white(),0,93,0,g,16);cyl(3.2,3.2,2,mat(0xd9cfb9),0,108,0,g,16);cyl(1.8,2.2,10,M.white(),0,114,0,g,14);
  const c=new THREE.Mesh(new THREE.ConeGeometry(1.9,8,14),M.blue());c.position.y=123;g.add(c);cyl(.15,.15,3,mat(0xd9b04a),0,128,0,g,6);return g});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(31,40,24,0,Math.PI*2,0,Math.PI/2),M.blue());dome.position.y=40;dome.castShadow=true;s.add(dome);cyl(31.5,31.5,6,mat(0xe9e3d6),0,37,0,s,40);
 const small=[];for(const [x,z] of[[-38,-26],[38,-26],[-38,26],[38,26],[0,-30],[0,30]]){const d=new THREE.Mesh(new THREE.SphereGeometry(8,20,12,0,Math.PI*2,0,Math.PI/2),M.blue());d.position.set(x,34,z);s.add(d);small.push(d)}
 const dH=fatLine([[-31,52,40],[31,52,40]],0xffd54a,5,{depthTest:false});s.add(dH);
 const dV=fatLine([[78,4,46],[78,131,46]],0xffd54a,5,{depthTest:false});s.add(dV);
 const ppl=instRow(new THREE.CapsuleGeometry(.5,1.2,3,6),mat(0x2d3a4a),Array.from({length:120},(_,i)=>[0,0,0]),s);ppl.count=0;
 const o=new THREE.Object3D();
 return{scene:s,upd(t){
  grow(base,EP(t,81.6,82.3));const kv=EP(t,82.2,83.2);vol.visible=kv>0;vol.scale.y=Math.max(.01,kv);
  MIN.forEach((g,i)=>grow(g,EP(t,83+i*.12,85+i*.12)));const kd=EP(t,84.4,85.6);dome.visible=kd>0;dome.scale.set(kd,kd,kd);small.forEach(d=>{d.visible=kd>0;d.scale.setScalar(Math.max(.01,kd))});
  drawPart(dH,EP(t,85.4,85.9));drawPart(dV,EP(t,84.9,85.6));
  if(t>86.2){ppl.count=120;ppl.visible=true;for(let i=0;i<120;i++){const a=(i*137.5)%360*Math.PI/180;const r0=150+(i%7)*12;const u=clamp((t-86.2)/1.8-(i%10)*.04);const r=lerp(r0,58,u);o.position.set(Math.sin(a)*r*.7,1.2,90+Math.abs(Math.cos(a))*r*.5-(u*30));o.updateMatrix();ppl.setMatrixAt(i,o.matrix)}ppl.instanceMatrix.needsUpdate=true}else ppl.visible=false;
  camKeys(cam,[{t:81.6,target:[0,30,0],dist:380,yaw:35,pitch:24},{t:85,target:[0,55,0],dist:400,yaw:15,pitch:16},{t:88,target:[0,45,30],dist:420,yaw:-5,pitch:20}],t);
  return{labels:[lab([0,52,40],'62 м',P(t,85.8,86.1),'dim',0,-36),lab([78,70,46],'130 м',P(t,85.5,85.8),'dim',70,0),lab([-66,60,-46],'Мұнара',fadeIO(t,83.6,85.4),'sm',-120,-30),lab([0,70,0],'Бас күмбез',fadeIO(t,84.8,86.2),'sm',-40,-160),
   lab([0,2,120],'Намазға келушілер',fadeIO(t,86.4,88),'g',160,40)]}}};
},
// ================= ABU DHABI PLAZA =================
async adp({cam}){
 const [s]=scene0('#6a9bd3','#f0eee9',{shadow:2048,shadowBox:120,sunPos:[120,300,140]});
 for(const [x,z,w,d] of [[0,-455,1600,800],[0,455,1600,800],[-455,0,800,110],[455,0,800,110]]){const g=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat(0xb7b3a6));g.rotation.x=-Math.PI/2;g.position.set(x,0,z);s.add(g)}
 const soil=box(110,40,110,mat(0x8a6a48,{transparent:true,opacity:.3,depthWrite:false}),0,-20.05,0,s);
 const piles=[];for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)piles.push([i*9,-24,j*9]);
 const pl=instRow(new THREE.CylinderGeometry(.9,.9,30,10),M.concreteD(),piles,s);
 const raft=box(66,3,66,M.concrete(),0,-1.5,0,s);
 const FL=75,FH=4;const floorW=f=>40-14*Math.pow(f/FL,2.2);
 const floors=[];for(let f=0;f<FL;f++){const w=floorW(f);floors.push([0,f*FH+FH,0,0,0,0,w/40,1,w/40])}
 const slabs=instRow(new THREE.BoxGeometry(40,.6,40),M.concrete(),floors,s);
 const core=box(12,FL*FH,12,M.concreteD(),0,FL*FH/2,0,s);core.geometry.translate(0,FL*FH/2,0);core.position.y=0;
 const cols=[];for(const x of[-17,17])for(const z of[-17,17])cols.push(box(1.2,FL*FH,1.2,M.steel(),x,0,z,s));cols.forEach(c=>{c.geometry.translate(0,FL*FH/2,0)});
 const glassG=[];for(let f=0;f<FL;f++){const w=floorW(f)+.6;glassG.push([0,f*FH+FH/2+FH/2,0,0,0,0,w/40,1,w/40])}
 const glass=instRow(new THREE.BoxGeometry(40,FH-.2,40),M.glass(),glassG,s);
 const spire=cyl(.5,1.6,10.8,M.steel(),0,FL*FH+5.4+FH,0,s,8);
 const tower2=box(30,120,30,M.glass(),60,60,-40,s);const t3=box(26,90,26,M.glass(),-58,45,-50,s);
 const dV=fatLine([[34,0,22],[34,310.8,22]],0xffd54a,5,{depthTest:false});s.add(dV);
 return{scene:s,upd(t){
  showN(pl,EP(t,90.4,91.2));grow(raft,EP(t,91,91.6));
  const kf=EP(t,91.4,94.2);showN(slabs,kf);core.scale.y=Math.max(.001,kf);cols.forEach(c=>c.scale.y=Math.max(.001,kf));core.visible=kf>0;cols.forEach(c=>c.visible=kf>0);
  showN(glass,EP(t,93.2,95.2));spire.visible=t>95;tower2.visible=t>94.6;t3.visible=t>94.6;
  drawPart(dV,EP(t,94.6,95.6));
  camKeys(cam,[{t:90.4,target:[0,-10,0],dist:170,yaw:30,pitch:18},{t:92,target:[0,40,0],dist:260,yaw:35,pitch:12},{t:94.5,target:[0,150,0],dist:560,yaw:40,pitch:6},{t:97,target:[0,160,0],dist:620,yaw:50,pitch:8}],t);
  return{labels:[lab([0,-30,30],'Қадалар',fadeIO(t,90.6,92.4),'sm',-140,40),lab([33,-1,0],'Іргетас тақтасы',fadeIO(t,91.1,92.6),'sm',120,60),lab([20,100,0],'Қабат-қабат қаңқа',fadeIO(t,92.2,94),'sm',140,40),lab([20,200,0],'Әйнек қасбет',fadeIO(t,94,95.8),'c',120,60),
   lab([34,155,22],'310,8 м',P(t,95.4,95.7),'dim',80,0)]}}};
},
// ================= LRT =================
async lrt({cam}){
 const [s]=scene0('#6fa6dc','#eef2f3',{shadow:2048,shadowBox:120,sunPos:[120,260,150]});
 ground(s,2400,0x9aa57a);box(2400,.12,30,M.asphalt(),0,.06,0,s);for(let x=-1200;x<1200;x+=12)for(const z of[-7,7])box(5,.13,.3,mat(0xffffff),x,.07,z,s);
 const bm=[0xc9c4bb,0xa9b4bf,0xd9d1c2,0x8c9aa8];for(let x=-1000;x<1000;x+=34)for(const z of[-40,40]){const h=14+((Math.abs(x)*7+z)%26+26)%26;box(26,h,20,mat(bm[Math.abs(x/34|0)%4]),x,h/2,z+(z>0?8:-8),s)}
 const SP=30;const pierAt=(x)=>{const g=grp(s,x,0,0);cyl(1.3,1.5,12,M.concrete(),0,6,0,g,16);box(3.2,1.6,8,M.concrete(),0,12.6,0,g);return g};
 const P0=pierAt(0),P1=pierAt(SP);const far=[];for(let i=-14;i<=20;i++){if(i===0||i===1)continue;far.push(pierAt(i*SP))}
 const beamAt=x=>{const g=grp(s,x,14,0);box(SP-.3,1.6,7.6,M.concrete(),0,0,0,g);box(SP-.3,1.2,.4,M.concrete(),0,1.3,3.6,g);box(SP-.3,1.2,.4,M.concrete(),0,1.3,-3.6,g);return g};
 const B0=beamAt(SP/2);const beams=[];for(let i=-14;i<20;i++){if(i===0)continue;beams.push([beamAt(i*SP+SP/2),Math.abs(i)])}
 const crane=grp(s,SP/2,0,18);cyl(.7,.7,32,M.yellow(),0,16,0,crane,8);box(.8,.8,26,M.yellow(),0,32,-10,crane);const cable=fatLine([[0,32,-18],[0,16,-18]],0x222222,2);crane.add(cable);
 const rails=[];for(const z of[-1.8,1.8])for(const d of[-.72,.72]){const r=box(1000,.16,.13,M.rail(),0,15.0,z+d,s);r.geometry.translate(500,0,0);r.position.x=-400;rails.push(r)}
 const plat=grp(s,200,14.8,0);box(60,1,4,mat(0xd7d3cc),0,0,6,plat);box(60,1,4,mat(0xd7d3cc),0,0,-6,plat);box(64,.5,18,mat(0xe9edf2),0,6,0,plat);for(let x=-28;x<=28;x+=14)for(const z of[-7,7])cyl(.25,.25,6,M.steel(),x,3,z,plat,8);
 const tr=train(48,2,{stripe:0x1fa2ff,h:3.3,w:2.8});tr.position.set(-200,14.8,1.8);s.add(tr);
 return{scene:s,upd(t){
  grow(P0,EP(t,101,101.9));grow(P1,EP(t,101.4,102.3));
  const kb=EP(t,102.6,104.4);B0.position.set(SP/2,lerp(30,14,kb),lerp(-18,0,Math.min(1,kb*1.6)));B0.visible=t>102.4;cable.visible=kb<1;
  const kr=EP(t,104.6,106.6);far.forEach((p,i)=>{const d=Math.abs(p.position.x)/SP;grow(p,clamp(kr*20-d*0.5))});beams.forEach(([b,d])=>{b.visible=kr*20-d*.5-1>0});crane.visible=t<105.2;
  rails.forEach(r=>{r.scale.x=Math.max(.001,EP(t,107,108.4));r.visible=t>107});const kp=EP(t,107.6,108.4);plat.visible=kp>0;plat.scale.setScalar(Math.max(.01,kp));
  tr.visible=t>108.4;tr.position.x=lerp(-120,212,EP(t,108.4,110.6));
  camKeys(cam,[{t:101,target:[SP/2,8,0],dist:75,yaw:55,pitch:10},{t:104.4,target:[SP/2,12,0],dist:80,yaw:40,pitch:12},{t:106.6,target:[100,10,0],dist:330,yaw:55,pitch:18},{t:108.2,target:[200,15,0],dist:150,yaw:50,pitch:16},{t:111,target:[200,16,0],dist:110,yaw:35,pitch:12}],t);
  return{labels:[lab([0,7,4],'Темірбетон тірек',fadeIO(t,101.2,103),'sm',-120,60),lab([SP/2,16,0],'Алдын ала дайындалған арқалық',fadeIO(t,102.8,104.8),'sm',20,-120),lab([120,16,0],'Эстакада',fadeIO(t,105.6,107),'c',0,-90),
   lab([60,15.2,-1.8],'Қос рельс жолы',fadeIO(t,107.2,108.6),'sm',-60,90),lab([200,21,0],'Бекет',fadeIO(t,108,109.6),'sm',0,-90),lab([tr.position.x,19,2],'Жүргізушісіз пойыз',fadeIO(t,109.2,111),'r',-60,-80)]}}};
},
};
