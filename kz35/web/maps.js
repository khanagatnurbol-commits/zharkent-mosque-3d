import {THREE,fatLine,mat} from './core.js';
const cache={};
const EX={kz:16,almaty:1.15,koksaray:10,moinak:1.1,rail:25,semey:8,bukh:1.4,astana:10};
export async function loadMap(name){
 if(cache[name])return cache[name];
 const meta=await (await fetch(`/assets/maps/${name}.json`)).json();
 const buf=await (await fetch(`/assets/maps/${name}.h.bin`)).arrayBuffer();
 const h=new Float32Array(buf);
 const tex=await new THREE.TextureLoader().loadAsync(`/assets/maps/${name}.jpg`);
 tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
 const WW=1000,HH=WW*meta.H/meta.W;
 let hmin=1e9;for(const v of h)hmin=Math.min(hmin,v);
 const base=name==='kz'||name==='rail'?-28:hmin;
 const upm=WW/(meta.mpp*meta.W);
 const ex=EX[name]||1;
 const gw=meta.gw,gh=meta.gh;
 const geo=new THREE.PlaneGeometry(WW,HH,gw-1,gh-1);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position;
 for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=j*gw+i;pos.setY(k,Math.max(0,(h[k]-base))*upm*ex)}
 geo.computeVertexNormals();
 const toMerc=(lon,lat)=>{const x=(lon+180)/360;const y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2;return[x,y]};
 const mtl=new THREE.MeshStandardMaterial({map:tex,roughness:1,metalness:0});
 // soft vignette at the plane edges so the map never reads as a cropped rectangle
 let maskTex=null;
 if(name==='kz'){const g=await (await fetch('/data/geo.json')).json();const cw=1536,ch=Math.round(cw*meta.H/meta.W);
  const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const x=cv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,cw,ch);
  x.filter='blur(5px)';x.fillStyle='#fff';x.beginPath();
  for(const [i,[lon,lat]] of g.kz[0].entries()){const [mx,my]=toMerc(lon,lat);const px=(mx-meta.merc[0])/(meta.merc[2]-meta.merc[0])*cw,py=(my-meta.merc[1])/(meta.merc[3]-meta.merc[1])*ch;i?x.lineTo(px,py):x.moveTo(px,py)}
  x.closePath();x.fill();maskTex=new THREE.CanvasTexture(cv)}
 // soft rounded vignette at the plane edges (no hard rectangle); on the KZ map neighbours are dimmed
 const asp=(meta.W/meta.H).toFixed(3),EW=name==='kz'?0.2:0.22;
 mtl.onBeforeCompile=sh=>{sh.uniforms.uBG={value:new THREE.Vector3(13/255,21/255,32/255)};sh.uniforms.uMask={value:maskTex};
  sh.fragmentShader='uniform vec3 uBG;'+(maskTex?'uniform sampler2D uMask;':'')+'\n'+sh.fragmentShader.replace('#include <fog_fragment>',
  `#include <fog_fragment>
  {vec2 q=min(vMapUv,1.0-vMapUv)*vec2(1.0,1.0/${asp});float w=${EW.toFixed(3)};vec2 d=max(vec2(w)-q,0.0);float r=length(d)/w;float e=1.0-smoothstep(0.0,1.0,r);
   ${maskTex?'float k=texture2D(uMask,vMapUv).r;gl_FragColor.rgb=mix(gl_FragColor.rgb*0.42+uBG*0.25,gl_FragColor.rgb,k);':''}
   gl_FragColor.rgb=mix(uBG,gl_FragColor.rgb,e);}`)};
 const m=new THREE.Mesh(geo,mtl);m.receiveShadow=true;
 const [mx0,my0,mx1,my1]=meta.merc;
 const hAt=(X,Z)=>{const u=(X/WW+.5)*(gw-1),v=(Z/HH+.5)*(gh-1);const i=Math.max(0,Math.min(gw-2,Math.floor(u))),j=Math.max(0,Math.min(gh-2,Math.floor(v)));const fu=Math.min(1,Math.max(0,u-i)),fv=Math.min(1,Math.max(0,v-j));
  const g=(a,b)=>Math.max(0,h[b*gw+a]-base)*upm*ex;return (g(i,j)*(1-fu)+g(i+1,j)*fu)*(1-fv)+(g(i,j+1)*(1-fu)+g(i+1,j+1)*fu)*fv};
 const W3=(lon,lat,dy=0)=>{const[x,y]=toMerc(lon,lat);const X=((x-mx0)/(mx1-mx0)-.5)*WW,Z=((y-my0)/(my1-my0)-.5)*HH;return[X,hAt(X,Z)+dy,Z]};
 const r={name,meta,mesh:m,W3,hAt,WW,HH,upm,ex,
  // draped polyline, densified
  drape(ll,dy=1,step=4){const out=[];for(let i=0;i<ll.length;i++){const a=W3(...ll[i]);if(i>0){const b=out.at(-1);const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/step);for(let k=1;k<n;k++){const X=b[0]+(a[0]-b[0])*k/n,Z=b[2]+(a[2]-b[2])*k/n;out.push([X,hAt(X,Z)+dy,Z])}}out.push([a[0],a[1]+dy,a[2]])}return out}};
 cache[name]=r;return r;
}
export function mapScene(map,bg='#0d1520'){
 const s=new THREE.Scene();s.background=new THREE.Color(bg);
 s.add(new THREE.HemisphereLight(0xffffff,0x333333,1.6));
 const d=new THREE.DirectionalLight(0xfff4e0,1.7);d.position.set(-300,600,-200);s.add(d);
 s.add(map.mesh.clone());
 s.fog=new THREE.Fog(bg,4000,9000);
 return s;
}
export function marker(map,ll,color=0xe1251b,size=6){
 const g=new THREE.Group();const p=map.W3(...ll);g.position.set(...p);
 const pin=new THREE.Mesh(new THREE.CylinderGeometry(size*.18,size*.02,size*2.2,12),new THREE.MeshBasicMaterial({color}));pin.position.y=size*1.1;g.add(pin);
 const head=new THREE.Mesh(new THREE.SphereGeometry(size*.45,16,12),new THREE.MeshBasicMaterial({color}));head.position.y=size*2.3;g.add(head);
 const ring=new THREE.Mesh(new THREE.RingGeometry(size*.8,size*1.05,40),new THREE.MeshBasicMaterial({color,transparent:true,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.4;g.add(ring);
 g.userData.head=[p[0],p[1]+size*2.3,p[2]];
 g.userData.upd=(t,k=1)=>{g.visible=k>0;g.scale.setScalar(Math.max(.001,k));const q=(t*0.8)%1;ring.scale.setScalar(1+q*2.2);ring.material.opacity=(1-q)*0.9};
 return g;
}
export function dotsAt(map,lls,color=0xffffff,r=2.2,dy=1.5){const g=new THREE.Group();const m=new THREE.MeshBasicMaterial({color,depthTest:false});const mb=new THREE.MeshBasicMaterial({color:0x111111,depthTest:false});
 for(const ll of lls){const p=map.W3(...ll,dy);const o=new THREE.Mesh(new THREE.SphereGeometry(r*1.35,14,10),mb);o.position.set(...p);o.renderOrder=6;g.add(o);const i=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),m);i.position.set(...p);i.renderOrder=6;g.add(i)}return g}
