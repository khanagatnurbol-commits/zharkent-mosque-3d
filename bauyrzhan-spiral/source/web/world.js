import {THREE,rng,M,clamp,tank,soldier,hedgehog,izba,snowTexture,dotTexture} from './common.js';

export function roadX(z){return 5*Math.sin(z*0.018)+2*Math.sin(z*0.05);}
function height(x,z){
  const d=Math.abs(x-roadX(z)); const flat=Math.min(1,Math.max(0,(d-6)/14));
  const h=2.2*Math.sin(x*0.021+1.0)*Math.cos(z*0.017)+1.1*Math.sin(x*0.07+z*0.05)+0.5*Math.sin(x*0.19)*Math.sin(z*0.17)+(Math.abs(z+30)<400?1.5*Math.sin(z*0.011):0);
  return h*flat*0.9 - (d<5?0.15:0);
}
export function createBattle(){
  const scene=new THREE.Scene();
  const fogCol=new THREE.Color(0xaeb9c4);
  scene.background=fogCol.clone(); scene.fog=new THREE.FogExp2(fogCol.getHex(),0.0095);
  scene.add(new THREE.HemisphereLight(0xdde7f2,0x7d848c,1.05));
  const sun=new THREE.DirectionalLight(0xffe8cf,1.15);sun.position.set(-60,45,40);scene.add(sun);

  // terrain
  const SZ=560,SEG=190,geo=new THREE.PlaneGeometry(SZ,SZ,SEG,SEG);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,col=new Float32Array(pos.count*3),R=rng(11);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i)-100;pos.setZ(i,z);
    const y=height(x,z);pos.setY(i,y);
    const d=Math.abs(x-roadX(z));let r=0.93,g=0.95,b=0.98;
    const n=0.5+0.5*Math.sin(x*0.3+z*0.23)*Math.sin(x*0.11-z*0.17);
    r-=n*0.12;g-=n*0.10;b-=n*0.05;
    if(d<5.5){const k=1-d/5.5;const m=Math.min(1,k*1.6);r=r*(1-m)+0.36*m;g=g*(1-m)+0.33*m;b=b*(1-m)+0.31*m;}
    else if(d<8){const k=(8-d)/2.5;r-=0.28*k;g-=0.28*k;b-=0.2*k;}
    // dirty patches
    if(R()<0.025){r-=0.2;g-=0.22;b-=0.2;}
    col[i*3]=r;col[i*3+1]=g;col[i*3+2]=b;}
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
  const ground=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));scene.add(ground);

  // forest
  const Rt=rng(7),trees=[];
  function blocked(x,z){const d=Math.abs(x-roadX(z));
    if(d<11)return true;
    if(z<-62&&z>-142&&d<46)return true;      // village
    if(z<35&&z>-52&&d<30)return true;        // trenches/defence
    if(z<-175&&z>-320&&d<16)return true;     // enemy column corridor
    return false;}
  while(trees.length<1500){const x=(Rt()-0.5)*480,z=-300+Rt()*400;if(blocked(x,z))continue;trees.push([x,z,0.8+Rt()*1.1,Rt()]);}
  const cone1=new THREE.ConeGeometry(2.3,4.2,7);cone1.translate(0,3.0,0);
  const cone2=new THREE.ConeGeometry(1.8,3.6,7);cone2.translate(0,5.4,0);
  const cone3=new THREE.ConeGeometry(1.3,3.2,7);cone3.translate(0,7.5,0);
  const trunk=new THREE.CylinderGeometry(0.25,0.35,3,5);trunk.translate(0,1.5,0);
  const mats={g:new THREE.MeshLambertMaterial({color:0x2f4034}),s:new THREE.MeshLambertMaterial({color:0xf4f7fa}),t:M(0x3a2c22)};
  const mk=(g,m)=>{const im=new THREE.InstancedMesh(g,m,trees.length);scene.add(im);return im;};
  const iC1=mk(cone1,mats.g),iC2=mk(cone2,mats.g),iC3=mk(cone3,mats.g),iT=mk(trunk,mats.t);
  const sn1=new THREE.ConeGeometry(1.75,2.4,7);sn1.translate(0,3.6,0);
  const sn2=new THREE.ConeGeometry(1.35,2.1,7);sn2.translate(0,6.0,0);
  const sn3=new THREE.ConeGeometry(0.95,1.9,7);sn3.translate(0,8.1,0);
  const iS1=mk(sn1,mats.s),iS2=mk(sn2,mats.s),iS3=mk(sn3,mats.s);
  const mtx=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),p=new THREE.Vector3();
  trees.forEach(([x,z,s,r],i)=>{p.set(x,height(x,z)-0.1,z);q.setFromEuler(new THREE.Euler(0,r*6.28,0));sc.set(s,s*(0.9+r*0.4),s);mtx.compose(p,q,sc);
    for(const im of[iC1,iC2,iC3,iT,iS1,iS2,iS3])im.setMatrixAt(i,mtx);});
  // extra roadside trees (frame the road)
  { const Rx=rng(77),ex=[];while(ex.length<260){const z=-220+Rx()*330,x=roadX(z)+(Rx()<0.5?-1:1)*(12+Rx()*26);
      if(z<-52+0&&z>-142&&Math.abs(x-roadX(z))<46)continue; if(z<35&&z>-52&&Math.abs(x-roadX(z))<30)continue; if(z<-175&&Math.abs(x-roadX(z))<16)continue; ex.push([x,z,1.0+Rx()*0.9]);}
    const n=ex.length;const ims=[[cone1,mats.g],[cone2,mats.g],[cone3,mats.g],[trunk,mats.t],[sn1,mats.s],[sn2,mats.s],[sn3,mats.s]].map(([g,m])=>{const im=new THREE.InstancedMesh(g,m,n);scene.add(im);return im;});
    ex.forEach(([x,z,s],i)=>{p.set(x,height(x,z)-0.1,z);q.setFromEuler(new THREE.Euler(0,i*1.7,0));sc.set(s,s*1.1,s);mtx.compose(p,q,sc);ims.forEach(im=>im.setMatrixAt(i,mtx));}); }
  // birches with autumn leaves
  const Rb=rng(21),bi=[];while(bi.length<260){const x=(Rb()-0.5)*420,z=-260+Rb()*360;if(blocked(x,z))continue;bi.push([x,z,0.8+Rb()*0.7]);}
  const bt=new THREE.CylinderGeometry(0.12,0.2,9,5);bt.translate(0,4.5,0);
  const bl=new THREE.IcosahedronGeometry(1.6,0);bl.translate(0,9,0);
  const iBT=new THREE.InstancedMesh(bt,M(0xd9d6cf),bi.length),iBL=new THREE.InstancedMesh(bl,M(0xb48a3c),bi.length);
  bi.forEach(([x,z,s],i)=>{p.set(x,height(x,z),z);q.identity();sc.set(s,s,s);mtx.compose(p,q,sc);iBT.setMatrixAt(i,mtx);
    sc.set(s*(0.6+((i*37)%10)/14),s*0.8,s*(0.6+((i*53)%10)/14));mtx.compose(p,q,sc);iBL.setMatrixAt(i,mtx);});
  scene.add(iBT,iBL);

  // village (Matrenino reconstruction)
  const houses=[];const R2=rng(5);
  const spots=[[-16,-70],[17,-78],[-20,-96],[19,-104],[-15,-120],[16,-128],[-26,-84],[27,-92]];
  spots.forEach(([dx,z],i)=>{const h=izba(5.5+R2()*2,7+R2()*2.5,i+3);const x=roadX(z)+dx;h.position.set(x,height(x,z),z);h.rotation.y=(dx<0?1:-1)*(Math.PI/2)+(R2()-0.5)*0.15;scene.add(h);houses.push(h);
    for(let k=0;k<5;k++){const f=new THREE.Mesh(new THREE.BoxGeometry(0.1,1.2,0.1),M(0x4a3b2d));f.position.set(x+(k-2)*1.6*(dx<0?1:1),height(x,z)+0.6,z+((dx<0)?7:-7)*1);scene.add(f);} });
  // church-like tower silhouette? skip. smoke puffs
  const smoke=[];const dot=dotTexture();
  houses.forEach((h,i)=>{for(let k=0;k<6;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,color:0x9a9fa5,transparent:true,opacity:0.5,depthWrite:false}));s.userData={h,k,i};scene.add(s);smoke.push(s);}});

  // telephone poles + wire along road
  const poleMat=M(0x3d3027);const pts=[];
  for(let z=60;z>-260;z-=24){const x=roadX(z)+8.5;const g=height(x,z);const pl=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,8,5),poleMat);pl.position.set(x,g+4,z);scene.add(pl);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(2,0.12,0.12),poleMat);arm.position.set(x,g+7.2,z);scene.add(arm);pts.push(new THREE.Vector3(x,g+7.2,z));}
  const wire=[];for(let i=0;i<pts.length-1;i++){for(let s=0;s<=8;s++){const f=s/8;const v=pts[i].clone().lerp(pts[i+1],f);v.y-=Math.sin(f*Math.PI)*0.9;wire.push(v);if(s<8){}}}
  const wg=new THREE.BufferGeometry();const arr=[];for(let i=0;i<pts.length-1;i++){let prev=null;for(let s=0;s<=8;s++){const f=s/8;const v=pts[i].clone().lerp(pts[i+1],f);v.y-=Math.sin(f*Math.PI)*0.9;if(prev){arr.push(prev.x,prev.y,prev.z,v.x,v.y,v.z);}prev=v;}}
  wg.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));scene.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x1b1b1b})));

  // Soviet defence
  const soviets=[];const Rs=rng(33);
  const trenchMat=M(0x2e251d),bagMat=M(0x8c7c63);
  function trench(z,x0,x1){const len=x1-x0;const t=new THREE.Mesh(new THREE.BoxGeometry(len,0.2,1.1),trenchMat);const cx=(x0+x1)/2;t.position.set(cx,height(cx,z)+0.12,z);scene.add(t);
    for(let x=x0;x<x1;x+=1.1){const b=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.45,0.55),bagMat);const y=height(x,z);b.position.set(x,y+0.35,z-0.9);b.rotation.y=(Rs()-0.5)*0.15;scene.add(b);
      const sbs=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.07,0.55),M(0xf3f6f9));sbs.position.set(x,y+0.6,z-0.9);scene.add(sbs);}}
  const rows=[[-4,-30,-6],[8,-22,-12],[-8,-34,4],[2,-18,14]];
  rows.forEach(([zz,a,b],ri)=>{const z=zz+0; const x0=roadX(z)+a-4,x1=roadX(z)+b;trench(z,x0,x1);
    for(let x=x0+1;x<x1;x+=2.6+Rs()*1.2){const s=soldier({pose:Rs()<0.4?'kneel':'stand',coat:Rs()<0.5?0x5b5645:0x6a6249});s.position.set(x,height(x,z),z+0.2);s.rotation.y=Math.PI+(Rs()-0.5)*0.5;s.userData.ph=Rs()*6;scene.add(s);soviets.push(s);}
    if(zz<-3){ /* gun */ }});
  const cmd=soldier({gold:true,coat:0x6d6850});cmd.scale.setScalar(1.15);cmd.position.set(roadX(-4)+7,height(roadX(-4)+7,-4),-4);cmd.rotation.y=Math.PI-0.3;scene.add(cmd);
  // right-side group
  for(let i=0;i<12;i++){const z=-10-i*3.5,x=roadX(z)+12+Rs()*14;const s=soldier({pose:Rs()<0.5?'kneel':'stand'});s.position.set(x,height(x,z),z);s.rotation.y=Math.PI+(Rs()-0.5)*0.6;s.userData.ph=Rs()*6;scene.add(s);soviets.push(s);}
  // road hedgehogs
  for(let i=0;i<7;i++){const z=-46-i*2.4,x=roadX(z)+(i-3)*1.7;const h=hedgehog();h.position.set(x,height(x,z),z);h.rotation.y=i;scene.add(h);}
  // AT gun
  const gunG=new THREE.Group();{const sh=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.9,0.1),M(0x3b4a3a));sh.position.set(0,0.9,0.4);gunG.add(sh);
    const br=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.08,2.1,6),M(0x2b2e2a));br.rotation.x=Math.PI/2;br.position.set(0,0.9,-0.6);gunG.add(br);
    for(const s of[-1,1]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.45,0.1,10),M(0x1d1e1d));w.rotation.z=Math.PI/2;w.position.set(s*0.7,0.45,0.1);gunG.add(w);}}
  gunG.position.set(roadX(-8)-12,height(roadX(-8)-12,-8)+0,-8);gunG.rotation.y=Math.PI+0.2;gunG.scale.setScalar(1.6);scene.add(gunG);
  // line of commanders in village (for scene 5)
  const squad=[];for(let i=0;i<9;i++){const z=-58-i*4.5,x=roadX(z)+9+(i%2)*3;const s=soldier({pose:i%3==0?'kneel':'stand'});s.position.set(x,height(x,z),z);s.rotation.y=Math.PI*0.65+(Rs()-0.5)*0.4;s.userData.ph=Rs()*6;scene.add(s);squad.push(s);}
  const cmd2=soldier({gold:true,coat:0x6d6850});cmd2.scale.setScalar(1.12);{const z=-57,x=roadX(z)-6;cmd2.position.set(x,height(x,z),z);cmd2.rotation.y=Math.PI*0.35;}scene.add(cmd2);
  // field phone box + cable near cmd2
  const phone=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.3,0.4),M(0x2c2f24));phone.position.set(roadX(-57)-6.9,height(roadX(-57)-6.9,-57)+0.2,-56.3);scene.add(phone);
  const cg=new THREE.BufferGeometry();const ca=[];{let a=new THREE.Vector3(phone.position.x,phone.position.y+0.1,phone.position.z);for(let i=1;i<=30;i++){const z=-56.3-i*3.2;const b=new THREE.Vector3(roadX(z)-7.5+0.5*Math.sin(i),height(roadX(z)-7.5,z)+0.08,z);ca.push(a.x,a.y,a.z,b.x,b.y,b.z);a=b;}}
  cg.setAttribute('position',new THREE.Float32BufferAttribute(ca,3));scene.add(new THREE.LineSegments(cg,new THREE.LineBasicMaterial({color:0x121212})));

  // German column (far)
  const tanks=[];for(let i=0;i<12;i++){const t=tank(1.15,i%3==0?0x6a6d6c:0x4a4d4f);const z=-200-i*17;t.position.set(roadX(z)+(i%2?1.6:-1.6),height(roadX(z),z)+0,z);t.rotation.y=Math.PI*0+ (Math.cos(z*0.018)*0.09);t.userData.z0=z;t.userData.i=i;scene.add(t);tanks.push(t);}
  const infantry=[];for(let i=0;i<46;i++){const z=-188-i*5.1,x=roadX(z)+(i%2?6.5:-6.5)+(i%5)*0.4;const s=soldier({coat:0x4c5256,rifle:true});s.position.set(x,height(x,z),z);s.rotation.y=0;s.userData.ph=i;s.userData.z0=z;scene.add(s);infantry.push(s);}
  const halftrack=[];
  // muzzle flashes far
  const flashes=[];for(let i=0;i<6;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,color:0xffa54d,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    s.scale.set(26,16,1);s.position.set(-70+i*28,4,-300+((i*37)%5)*-4);s.userData={ph:i*0.77};scene.add(s);flashes.push(s);}
  // snow particles
  const N=3600,sp=new THREE.BufferGeometry(),spa=new Float32Array(N*3),R3=rng(99),seed=[];
  for(let i=0;i<N;i++){seed.push([R3(),R3(),R3(),0.6+R3()]);}
  sp.setAttribute('position',new THREE.BufferAttribute(spa,3));
  const snowPts=new THREE.Points(sp,new THREE.PointsMaterial({map:dot,color:0xffffff,size:0.28,transparent:true,opacity:0.85,depthWrite:false,sizeAttenuation:true}));snowPts.frustumCulled=false;scene.add(snowPts);

  const api={scene,sun,height,soviets,squad,tanks,cmd,cmd2,fogCol,houses,
    setFog(c,d){scene.fog.color.set(c);scene.background.set(c);scene.fog.density=d;},
    update(t,cam,tkv=0){
      // snow around camera
      const W=90,H=40,L=90;
      for(let i=0;i<N;i++){const s=seed[i];
        const x=cam.position.x+((s[0]*W+t*s[3]*0.8+ (s[3]*Math.sin(t*0.6+i))*0.5)%W)-W/2;
        const y=cam.position.y-8+(((s[1]*H - t*(1.1+s[3]*1.2))%H)+H)%H;
        const z=cam.position.z-((s[2]*L)%L)+L*0.15;
        spa[i*3]=x;spa[i*3+1]=y;spa[i*3+2]=z;}
      sp.attributes.position.needsUpdate=true;
      // tanks advance slowly
      tanks.forEach(tk=>{tk.position.z=tk.userData.z0+tkv*1.6;tk.position.x=roadX(tk.position.z)+(tk.userData.i%2?1.6:-1.6);tk.position.y=height(tk.position.x,tk.position.z);tk.rotation.y=Math.atan2(roadX(tk.position.z+1)-roadX(tk.position.z),1)*-1+Math.PI*0;});
      infantry.forEach(s=>{const z=s.userData.z0+tkv*1.5;s.position.z=z;s.position.x=roadX(z)+((s.userData.ph%2)?6.5:-6.5);s.position.y=height(s.position.x,z)+Math.abs(Math.sin(t*3+s.userData.ph))*0.08;s.rotation.y=0;});
      soviets.concat(squad).forEach(s=>{s.position.y+=0;const b=Math.sin(t*1.2+s.userData.ph)*0.01;s.scale.y=1+b;});
      for(const c of [cmd,cmd2]){const m=c.getObjectByName('mark');if(m){m.rotation.y=t*2;m.position.y=2.35+Math.sin(t*3)*0.08;}}
      smoke.forEach(s=>{const {h,k,i}=s.userData;const ph=((t*0.35+k/6+i*0.13)%1);s.position.set(h.position.x+h.position.x*0+ (h.rotation.y>0?0.25:-0.25)*0+Math.sin(ph*5+i)*0.8+ph*3.5,h.position.y+5.3+ph*9,h.position.z+Math.cos(ph*4+k)*0.5);
        s.scale.setScalar(1.2+ph*4.5);s.material.opacity=0.5*(1-ph)*Math.min(1,ph*8);});
      flashes.forEach(f=>{const ph=(t*0.7+f.userData.ph)%1;const p=ph<0.05?1-ph/0.05:(ph>0.5&&ph<0.54?0.6*(1-(ph-0.5)/0.04):0);f.material.opacity=p*0.75;});
    }};
  return api;
}
