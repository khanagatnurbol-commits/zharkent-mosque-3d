import * as THREE from './vendor/three.module.js';
export {THREE};
export function rng(seed){let a=seed>>>0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(x)=>{x=clamp(x);return x*x*(3-2*x);};
export const ease=(x)=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
export const seg=(t,a,b)=>clamp((t-a)/(b-a));
export const M=(c,o={})=>new THREE.MeshLambertMaterial({color:c,...o});

// ---- procedural builders ----
export function tank(scale=1,col=0x4a4d4f){
  const g=new THREE.Group(), m=M(col), dk=M(0x2a2c2e), wh=M(0xdfe3e6);
  const hull=new THREE.Mesh(new THREE.BoxGeometry(3.0,0.9,5.8),m);hull.position.y=0.95;g.add(hull);
  const front=new THREE.Mesh(new THREE.BoxGeometry(3.0,0.6,1.2),m);front.position.set(0,0.9,3.2);front.rotation.x=-0.5;g.add(front);
  for(const s of[-1,1]){const tr=new THREE.Mesh(new THREE.BoxGeometry(0.65,1.0,6.4),dk);tr.position.set(s*1.75,0.62,0);g.add(tr);
    const sk=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.15,6.2),wh);sk.position.set(s*1.75,1.2,0);g.add(sk);}
  const sup=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.6,2.4),m);sup.position.set(0,1.65,-0.6);g.add(sup);
  const tur=new THREE.Group();tur.position.set(0,2.2,-0.4);
  const tb=new THREE.Mesh(new THREE.BoxGeometry(2.1,0.85,2.3),m);tur.add(tb);
  const cup=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.45,0.45,8),m);cup.position.set(-0.4,0.62,-0.4);tur.add(cup);
  const gun=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.12,3.6,6),dk);gun.rotation.x=Math.PI/2;gun.position.set(0,0.05,2.7);tur.add(gun);
  g.add(tur); const snow=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.12,2.4),wh);snow.position.set(0,2.67,-0.4);g.add(snow);
  g.scale.setScalar(scale);return g;}

export function soldier(opts={}){
  const {coat=0x5b5645,pose='stand',rifle=true,gold=false}=opts;
  const g=new THREE.Group(), c=M(coat), skin=M(0xc7a186), hat=M(0x3a3226), dk=M(0x1e1c18), belt=M(0x2b2519);
  const h=pose==='kneel'?0.62:0.95;
  const legs=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.24,pose==='kneel'?0.4:0.8,6),dk);legs.position.y=pose==='kneel'?0.2:0.4;g.add(legs);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.34,h,7),c);body.position.y=(pose==='kneel'?0.4:0.8)+h/2-0.05;g.add(body);
  const by=(pose==='kneel'?0.4:0.8)+h;
  const bl=new THREE.Mesh(new THREE.CylinderGeometry(0.345,0.345,0.07,7),belt);bl.position.y=by-0.45;g.add(bl);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.17,8,6),skin);head.position.y=by+0.16;g.add(head);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.21,0.17,8),hat);cap.position.y=by+0.27;g.add(cap);
  for(const s of[-1,1]){const fl=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.17,0.12),hat);fl.position.set(s*0.19,by+0.14,0);g.add(fl);}
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,0.6,5),c);arm.position.set(0.24,by-0.22,0.15);arm.rotation.x=-1.0;g.add(arm);
  if(rifle){const r=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.07,1.25),dk);r.position.set(0.18,by-0.15,0.5);g.add(r);}
  if(gold){const d=new THREE.Mesh(new THREE.OctahedronGeometry(0.22),new THREE.MeshBasicMaterial({color:0xffc83a}));d.position.y=by+0.95;d.name='mark';g.add(d);}
  return g;}

export function hedgehog(){const g=new THREE.Group(),m=M(0x23262a);
  for(const r of[[0,0,0],[Math.PI/2,0,0],[0,0,Math.PI/2]]){const b=new THREE.Mesh(new THREE.BoxGeometry(0.12,1.4,0.12),m);b.rotation.set(...r);b.rotation.z+=0.6;b.position.y=0.65;g.add(b);}
  const b2=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.12,0.12),m);b2.position.y=0.65;b2.rotation.y=0.8;g.add(b2);
  const sn=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.08,0.5),M(0xffffff));sn.position.y=1.2;g.add(sn);return g;}

export function izba(w=6,d=8,seed=1){
  const R=rng(seed),g=new THREE.Group(); const wood=M(0x5e4630+((R()*12)|0)*0x010100), roof=M(0xf2f5f8);
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,2.6,d),wood);b.position.y=1.3;g.add(b);
  const rg=new THREE.Shape();rg.moveTo(-w/2-0.5,0);rg.lineTo(w/2+0.5,0);rg.lineTo(0,2.0);rg.lineTo(-w/2-0.5,0);
  const rm=new THREE.Mesh(new THREE.ExtrudeGeometry(rg,{depth:d+1,bevelEnabled:false}),roof);rm.position.set(0,2.6,-d/2-0.5);g.add(rm);
  const rmd=new THREE.Mesh(new THREE.ExtrudeGeometry(rg,{depth:d+1.05,bevelEnabled:false}),M(0x3d3a38));rmd.scale.set(1.0,1.0,1);rmd.position.set(0,2.5,-d/2-0.55);rmd.scale.y=0.97;g.add(rmd);
  const ch=new THREE.Mesh(new THREE.BoxGeometry(0.7,1.8,0.7),M(0x6f4f40));ch.position.set(w*0.25,4.7,0);g.add(ch);
  for(const s of[-1,1]){const wn=new THREE.Mesh(new THREE.PlaneGeometry(0.8,0.9),new THREE.MeshBasicMaterial({color:0xffb347}));wn.position.set(s*w*0.25,1.6,d/2+0.01);wn.name='win';g.add(wn);
    const fr=new THREE.Mesh(new THREE.PlaneGeometry(1.05,1.15),M(0xe9e4da));fr.position.set(s*w*0.25,1.6,d/2+0.005);g.add(fr);}
  return g;}

export function snowTexture(size=512,seed=3){
  const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');const R=rng(seed);
  x.fillStyle='#e9eef3';x.fillRect(0,0,size,size);
  for(let i=0;i<9000;i++){const v=200+R()*55;x.fillStyle=`rgba(${v-12},${v-4},${v},.5)`;x.fillRect(R()*size,R()*size,1+R()*3,1+R()*3);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(60,60);t.colorSpace=THREE.SRGBColorSpace;return t;}
export function dotTexture(){const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');
  const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c);}
