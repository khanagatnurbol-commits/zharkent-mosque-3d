import {THREE,rng,M,dotTexture} from './common.js';

function coverTex(title,sub,bg,fg){
  const c=document.createElement('canvas');c.width=512;c.height=720;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,512,720);g.addColorStop(0,bg[0]);g.addColorStop(1,bg[1]);x.fillStyle=g;x.fillRect(0,0,512,720);
  x.strokeStyle=fg;x.lineWidth=5;x.strokeRect(28,28,456,664);x.lineWidth=2;x.strokeRect(40,40,432,640);
  x.fillStyle=fg;x.textAlign='center';x.font='800 50px Montserrat, sans-serif';
  const words=title.split(' ');const lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(x.measureText(t).width>400){lines.push(cur);cur=w;}else cur=t;}lines.push(cur);
  lines.forEach((l,i)=>x.fillText(l,256,250+i*62));
  x.font='500 30px Montserrat, sans-serif';x.fillText(sub,256,600);
  // star ornament
  x.beginPath();for(let i=0;i<10;i++){const r=i%2?22:50,a=-Math.PI/2+i*Math.PI/5;x.lineTo(256+Math.cos(a)*r,130+Math.sin(a)*r);}x.closePath();x.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}

function book(tex,spine){const g=new THREE.Group();
  const w=1.5,h=2.1,d=0.34;
  const mats=[M(0xe8dfc8),M(spine),M(0xe8dfc8),M(0xe8dfc8),new THREE.MeshLambertMaterial({map:tex}),M(spine)];
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats);g.add(b);
  const pg=new THREE.Mesh(new THREE.BoxGeometry(w-0.08,h-0.1,d-0.06),M(0xf1ead6));pg.position.set(0.04,0,0);g.add(pg);return g;}

export async function createHeritage(){
  await document.fonts.load('800 40px Montserrat');
  const scene=new THREE.Scene();
  const bgc=document.createElement('canvas');bgc.width=8;bgc.height=256;const bx=bgc.getContext('2d');const gr=bx.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#2a1d14');gr.addColorStop(.5,'#3a2a1b');gr.addColorStop(1,'#120d09');bx.fillStyle=gr;bx.fillRect(0,0,8,256);
  const bt=new THREE.CanvasTexture(bgc);bt.colorSpace=THREE.SRGBColorSpace;scene.background=bt;
  scene.add(new THREE.AmbientLight(0xffe7c4,0.9));const key=new THREE.DirectionalLight(0xffe2b8,2.2);key.position.set(-3,4,5);scene.add(key);
  const rim=new THREE.DirectionalLight(0x6aa2ff,0.9);rim.position.set(4,2,-3);scene.add(rim);
  const books=new THREE.Group();scene.add(books);
  const defs=[['МОСКВА ҮШІН ШАЙҚАС','Б. Момышұлы',['#6b1d1d','#2e0b0b'],'#e9c46a',0x4a1313],
              ['СОҒЫС ПСИХОЛОГИЯСЫ','Б. Момышұлы',['#1f3d2c','#0d1c13'],'#e9c46a',0x16301f],
              ['ВОЛОКОЛАМСК ТАС ЖОЛЫ','А. Бек',['#25364f','#0e1624'],'#e9c46a',0x1a2a40]];
  const bk=defs.map(([t,s,bg,fg,sp],i)=>{const b=book(coverTex(t,s,bg,fg),sp);b.position.set((i-1)*1.75,0,0);b.rotation.y=(i-1)*-0.25;books.add(b);return b;});
  // medal: star on ring with ribbon
  const medal=new THREE.Group();
  const star=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?0.34:0.8,a=Math.PI/2+i*Math.PI/5;i?star.lineTo(Math.cos(a)*r,Math.sin(a)*r):star.moveTo(Math.cos(a)*r,Math.sin(a)*r);}star.closePath();
  const gold=new THREE.MeshStandardMaterial({color:0xffc83a,metalness:0.95,roughness:0.28,emissive:0x5a3b00,emissiveIntensity:0.5});
  const sm=new THREE.Mesh(new THREE.ExtrudeGeometry(star,{depth:0.12,bevelEnabled:true,bevelSize:0.03,bevelThickness:0.03,bevelSegments:2}),gold);sm.position.z=-0.06;medal.add(sm);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.16,0.045,10,24),gold);ring.position.y=0.95;medal.add(ring);
  const bar=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.38,0.07),gold);bar.position.y=1.25;medal.add(bar);
  const rib=new THREE.Mesh(new THREE.BoxGeometry(0.5,1.0,0.03),M(0xc4161c));rib.position.y=1.8;medal.add(rib);
  const rib2=new THREE.Mesh(new THREE.BoxGeometry(0.08,1.0,0.035),M(0xffc83a));rib2.position.set(0,1.8,0.004);medal.add(rib2);
  medal.position.set(0,-2.6,0.4);medal.scale.setScalar(0.95);scene.add(medal);
  // dust
  const dot=dotTexture(),R=rng(2),da=[];for(let i=0;i<260;i++)da.push((R()-.5)*14,(R()-.5)*14,(R()-.5)*6);
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.Float32BufferAttribute(da,3));
  const dust=new THREE.Points(dg,new THREE.PointsMaterial({map:dot,size:0.08,color:0xffe2b0,transparent:true,opacity:0.5,depthWrite:false}));scene.add(dust);
  return {scene,books,medal,dust,bk};
}

// ---------- FLAG ----------
export function flagTexture(){
  const W=1800,H=900,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  x.fillStyle='#00afca';x.fillRect(0,0,W,H);
  const gold='#fec50c';x.fillStyle=gold;x.strokeStyle=gold;
  // sun
  const cx=W/2+60,cy=H*0.40;x.beginPath();x.arc(cx,cy,118,0,7);x.fill();
  for(let i=0;i<32;i++){const a=i/32*Math.PI*2,a2=(i+.5)/32*Math.PI*2,a1=(i-.5)/32*Math.PI*2;x.beginPath();x.moveTo(cx+Math.cos(a1)*140,cy+Math.sin(a1)*140);x.lineTo(cx+Math.cos(a)*(i%2?205:225),cy+Math.sin(a)*(i%2?205:225));x.lineTo(cx+Math.cos(a2)*140,cy+Math.sin(a2)*140);x.closePath();x.fill();}
  // eagle (stylised soaring steppe eagle)
  const ex=cx,ey=H*0.745;x.save();x.translate(ex,ey);
  x.beginPath();x.moveTo(0,-60);x.bezierCurveTo(-20,-60,-26,-30,-22,0);x.bezierCurveTo(-18,30,-14,50,0,78);x.bezierCurveTo(14,50,18,30,22,0);x.bezierCurveTo(26,-30,20,-60,0,-60);x.fill();
  x.beginPath();x.arc(0,-72,17,0,7);x.fill();x.beginPath();x.moveTo(8,-76);x.lineTo(30,-68);x.lineTo(10,-62);x.closePath();x.fill();
  for(const s of[-1,1]){x.save();x.scale(s,1);
    x.beginPath();x.moveTo(14,-40);x.bezierCurveTo(90,-90,200,-70,280,-8);x.bezierCurveTo(230,-34,180,-26,150,-8);x.bezierCurveTo(176,-4,200,10,215,40);x.bezierCurveTo(170,10,140,6,112,14);x.bezierCurveTo(130,26,150,46,152,72);x.bezierCurveTo(110,38,76,28,40,30);x.closePath();x.fill();x.restore();}
  x.beginPath();x.moveTo(-26,60);x.lineTo(-52,150);x.lineTo(-18,128);x.lineTo(0,160);x.lineTo(18,128);x.lineTo(52,150);x.lineTo(26,60);x.closePath();x.fill();
  x.restore();
  // ornament strip (left)
  x.lineWidth=7;const sw=150;
  for(let k=0;k<7;k++){const y0=40+k*(H-80)/7,hh=(H-80)/7;
    for(const dir of[-1,1]){x.beginPath();const ox=sw/2;let a0=0;for(let a=0;a<Math.PI*3.2;a+=0.12){const r=6+a*5.5;const px=ox+dir*(22+Math.cos(a*dir+dir)*r*0.9),py=y0+hh/2-Math.sin(a)*r*0.75;a?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();}
    x.beginPath();x.arc(sw/2,y0+hh/2,9,0,7);x.fill();}
  x.fillRect(sw+8,0,6,H);x.fillRect(0,0,W,0);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}

export function createFlag(){
  const scene=new THREE.Scene();
  const bgc=document.createElement('canvas');bgc.width=8;bgc.height=256;const bx=bgc.getContext('2d');const gr=bx.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#1b3350');gr.addColorStop(.6,'#2b5a86');gr.addColorStop(1,'#0d1a2a');bx.fillStyle=gr;bx.fillRect(0,0,8,256);
  const bt=new THREE.CanvasTexture(bgc);bt.colorSpace=THREE.SRGBColorSpace;scene.background=bt;
  scene.add(new THREE.AmbientLight(0xffffff,1.0));const key=new THREE.DirectionalLight(0xfff0d8,1.4);key.position.set(-2,3,5);scene.add(key);
  const geo=new THREE.PlaneGeometry(6.4,3.2,90,45);const base=geo.attributes.position.array.slice();
  const flag=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:flagTexture(),side:THREE.DoubleSide}));scene.add(flag);
  function wave(t){const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1];const k=(x+3.2)/6.4;
    p.setZ(i,Math.sin(x*1.6-t*2.6)*0.22*(0.25+k)+Math.sin(y*2.1+x*0.8-t*1.9)*0.08*k);}p.needsUpdate=true;geo.computeVertexNormals();}
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,9,8),M(0x889099));pole.position.set(-3.28,-1.6,0);scene.add(pole);
  return {scene,wave,flag};
}
