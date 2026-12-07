import {THREE,rng,M,clamp,smooth,dotTexture} from './common.js';

// ---------- GLOBE ----------
export async function createGlobe(){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x02040a);
  const land=await (await fetch('assets/land.geojson')).json();
  const countries=await (await fetch('assets/countries.geojson')).json();
  const W=4096,H=2048,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const grd=x.createLinearGradient(0,0,0,H);grd.addColorStop(0,'#0a1f3a');grd.addColorStop(.5,'#0c2c52');grd.addColorStop(1,'#0a1f3a');x.fillStyle=grd;x.fillRect(0,0,W,H);
  const P=(lon,lat)=>[(lon+180)/360*W,(90-lat)/180*H];
  const path=(rings)=>{for(const r of rings){r.forEach(([lo,la],i)=>{const [px,py]=P(lo,la);i?x.lineTo(px,py):x.moveTo(px,py);});x.closePath();}};
  const polys=(g)=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
  x.fillStyle='#4b5e3d';
  for(const f of land.features)for(const poly of polys(f.geometry)){x.beginPath();path(poly);x.fill();}
  // latitude tint: snow in north, dry south
  const lg=x.createLinearGradient(0,0,0,H);lg.addColorStop(0,'rgba(235,240,245,.85)');lg.addColorStop(.2,'rgba(235,240,245,.15)');lg.addColorStop(.5,'rgba(140,120,70,.25)');lg.addColorStop(.8,'rgba(70,100,50,.1)');lg.addColorStop(1,'rgba(235,240,245,.8)');
  x.globalCompositeOperation='source-atop';x.fillStyle=lg;x.fillRect(0,0,W,H);x.globalCompositeOperation='source-over';
  x.strokeStyle='rgba(20,30,20,.55)';x.lineWidth=1.5;
  for(const f of countries.features)for(const poly of polys(f.geometry)){x.beginPath();path(poly);x.stroke();}
  x.strokeStyle='rgba(170,200,235,.7)';x.lineWidth=2.5;for(const f of land.features)for(const poly of polys(f.geometry)){x.beginPath();path(poly);x.stroke();}
  x.strokeStyle='rgba(255,255,255,.06)';x.lineWidth=1;for(let la=-80;la<=80;la+=10){const [,py]=P(0,la);x.beginPath();x.moveTo(0,py);x.lineTo(W,py);x.stroke();}
  for(let lo=-180;lo<=180;lo+=10){const [px]=P(lo,0);x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke();}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const earth=new THREE.Mesh(new THREE.SphereGeometry(1,128,96),new THREE.MeshLambertMaterial({map:tex}));scene.add(earth);
  // atmosphere
  const atm=new THREE.Mesh(new THREE.SphereGeometry(1.06,64,48),new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying vec3 n;varying vec3 v;void main(){float i=pow(0.72-dot(n,v),3.0);gl_FragColor=vec4(0.35,0.62,1.0,1.0)*i*1.3;}'}));scene.add(atm);
  const inner=new THREE.Mesh(new THREE.SphereGeometry(1.012,64,48),new THREE.ShaderMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying vec3 n;varying vec3 v;void main(){float i=pow(1.0-dot(n,v),2.5);gl_FragColor=vec4(0.3,0.55,1.0,1.0)*i*0.55;}'}));scene.add(inner);
  const sun=new THREE.DirectionalLight(0xfff3e0,2.4);sun.position.set(5,2.5,4);scene.add(sun);scene.add(new THREE.AmbientLight(0x6a7a98,1.5));
  // stars
  const R=rng(4),sa=[];for(let i=0;i<1800;i++){const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u),d=60;sa.push(r*Math.cos(a)*d,u*d,r*Math.sin(a)*d);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sa,3));
  scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:0.22,sizeAttenuation:true,map:dotTexture(),transparent:true,depthWrite:false})));
  // Moscow marker
  const dir=(lat,lon)=>{const la=lat*Math.PI/180,lo=lon*Math.PI/180;
    // texture u=(lon+180)/360 maps; three sphere: x=-cos(phi)sin(theta) ... use empirical mapping
    return new THREE.Vector3(-Math.cos(la)*Math.cos(lo+Math.PI),Math.sin(la),Math.cos(la)*Math.sin(lo+Math.PI)).normalize();};
  // sphere UV: u=0 at -x?? calibrate: three.js SphereGeometry vertex = (-r cos(phi) sin(theta), r cos(theta), r sin(phi) sin(theta)), phi=u*2π, theta=v*π
  const dir2=(lat,lon)=>{const phi=(lon+180)/360*Math.PI*2,theta=(90-lat)/180*Math.PI;return new THREE.Vector3(-Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta));};
  const mos=dir2(55.75,37.62);sun.position.copy(mos.clone().multiplyScalar(6).add(new THREE.Vector3(2,2,2)));
  const pin=new THREE.Mesh(new THREE.SphereGeometry(0.008,12,8),new THREE.MeshBasicMaterial({color:0xffd24a}));pin.position.copy(mos).multiplyScalar(1.004);scene.add(pin);
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.014,0.017,48),new THREE.MeshBasicMaterial({color:0xffd24a,side:THREE.DoubleSide,transparent:true}));ring.position.copy(mos).multiplyScalar(1.004);ring.lookAt(mos.clone().multiplyScalar(3));scene.add(ring);
  return {scene,dir2,mos,pin,ring,earth,sun};
}

// ---------- MAP / TERRAIN ----------
export const MAPB={lon0:35.15625,lat1:56.36525,w:2304,h:1280,z:10};
const X=(lon)=>(lon+180)/360*1024, Y=(lat)=>(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*1024;
export function ll2px(lat,lon){return [(X(lon)-X(MAPB.lon0))*256,(Y(lat)-Y(MAPB.lat1))*256];}
export const WS=0.01; // world units per px
export function ll2w(lat,lon){const [px,py]=ll2px(lat,lon);return [(px-MAPB.w/2)*WS,(py-MAPB.h/2)*WS];} // x, z

export async function createMap(){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b121b);scene.fog=new THREE.Fog(0x0b121b,26,60);
  const load=(u)=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=u;});
  const [osm,dem]=await Promise.all([load('assets/map_osm10.png'),load('assets/map_dem10.png')]);
  const w=MAPB.w,h=MAPB.h;
  // elevation
  const dc=document.createElement('canvas');dc.width=w;dc.height=h;const dx=dc.getContext('2d',{willReadFrequently:true});dx.drawImage(dem,0,0);
  const dd=dx.getImageData(0,0,w,h).data;const el=new Float32Array(w*h);let emin=1e9,emax=-1e9;
  for(let i=0;i<w*h;i++){const e=dd[i*4]*256+dd[i*4+1]+dd[i*4+2]/256-32768;el[i]=e;emin=Math.min(emin,e);emax=Math.max(emax,e);}
  // smoothed
  const sm=new Float32Array(w*h);for(let y=1;y<h-1;y++)for(let xx=1;xx<w-1;xx++){const i=y*w+xx;sm[i]=(el[i]*4+el[i-1]+el[i+1]+el[i-w]+el[i+w])/8;}
  // osm canvases (modern + historical-sepia)
  const oc=document.createElement('canvas');oc.width=w;oc.height=h;const ox=oc.getContext('2d',{willReadFrequently:true});ox.drawImage(osm,0,0);
  const od=ox.getImageData(0,0,w,h);
  const hc=document.createElement('canvas');hc.width=w;hc.height=h;const hx=hc.getContext('2d');const hd=hx.createImageData(w,h);
  for(let i=0;i<w*h;i++){const r=od.data[i*4],g=od.data[i*4+1],b=od.data[i*4+2];const l=0.3*r+0.59*g+0.11*b;
    let rr=l*1.0+10,gg=l*0.93+8,bb=l*0.78+2; // sepia
    // paper tone
    rr=rr*0.93+8;gg=gg*0.92+6;bb=bb*0.86+4;
    hd.data[i*4]=Math.min(255,rr);hd.data[i*4+1]=Math.min(255,gg);hd.data[i*4+2]=Math.max(0,bb);hd.data[i*4+3]=255;}
  hx.putImageData(hd,0,0);
  const texM=new THREE.CanvasTexture(oc),texH=new THREE.CanvasTexture(hc);for(const t of[texM,texH]){t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;}
  const SX=250,SZ=140; // grid
  const geo=new THREE.PlaneGeometry(w*WS,h*WS,SX,SZ);geo.rotateX(-Math.PI/2);
  const pa=geo.attributes.position;const base=new Float32Array(pa.count);
  const emean=130;
  for(let i=0;i<pa.count;i++){const u=(pa.getX(i)/(w*WS)+0.5),v=(pa.getZ(i)/(h*WS)+0.5);const px=Math.max(0,Math.min(w-1,Math.floor(u*w))),py=Math.max(0,Math.min(h-1,Math.floor(v*h)));base[i]=(sm[py*w+px]-emean);}
  const uni={uMix:{value:0},uTexM:{value:texM},uTexH:{value:texH},uDark:{value:0}};
  const mat=new THREE.ShaderMaterial({uniforms:uni,fog:false,
    vertexShader:'varying vec2 vUv;varying float vH;uniform float uMix;void main(){vUv=uv;vH=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;varying float vH;uniform sampler2D uTexM;uniform sampler2D uTexH;uniform float uMix;uniform float uDark;
      void main(){vec3 a=texture2D(uTexM,vUv).rgb;vec3 b=texture2D(uTexH,vUv).rgb;vec3 c=mix(a,b,uMix);
        c*=1.0+clamp(vH*0.35,-0.25,0.35);c=mix(c,c*vec3(0.55,0.62,0.75),uDark);gl_FragColor=vec4(c,1.);}`});
  const terrain=new THREE.Mesh(geo,mat);scene.add(terrain);
  // base slab skirt
  const slab=new THREE.Mesh(new THREE.BoxGeometry(w*WS,0.6,h*WS),new THREE.MeshBasicMaterial({color:0x151c25}));slab.position.y=-2.4;scene.add(slab);
  const hscale={v:0};
  function setHeight(s){hscale.v=s;for(let i=0;i<pa.count;i++)pa.setY(i,base[i]*0.016*s*1.0);pa.needsUpdate=true;}
  setHeight(0);
  // trees from forest-green pixels + houses from residential grey
  const Rr=rng(8);const treeP=[],bldP=[];
  for(let y=4;y<h-4;y+=7)for(let xx=4;xx<w-4;xx+=7){const i=(y*w+xx)*4;const r=od.data[i],g=od.data[i+1],b=od.data[i+2];
    if(g>r+18&&g>b+28&&r<200&&r>120&&Rr()<0.5)treeP.push([xx+Rr()*4,y+Rr()*4,0.7+Rr()*0.9]);
    else if(Math.abs(r-g)<6&&r>198&&r<226&&Math.abs(g-b)<8&&Rr()<0.12)bldP.push([xx,y]);}
  const tc=new THREE.ConeGeometry(0.045,0.2,5);tc.translate(0,0.1,0);
  const trees=new THREE.InstancedMesh(tc,M(0x3f7a47),treeP.length);
  const tm=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),sc=new THREE.Vector3();
  const treeBase=[];treeP.forEach(([px,py,s],i)=>{const wx=(px-w/2)*WS,wz=(py-h/2)*WS;treeBase.push([wx,wz,s,sm[Math.min(h-1,Math.floor(py))*w+Math.min(w-1,Math.floor(px))]-emean]);});
  const blds=new THREE.InstancedMesh(new THREE.BoxGeometry(0.06,0.04,0.08),M(0xe0d2b2),bldP.length);
  const bldBase=bldP.map(([px,py])=>[(px-w/2)*WS,(py-h/2)*WS,sm[Math.floor(py)*w+Math.floor(px)]-emean]);
  function setObjects(s,grow){trees.visible=blds.visible=grow>0.03;grow=Math.max(grow,0.03);treeBase.forEach(([wx,wz,sz,e],i)=>{p.set(wx,e*0.016*s,wz);sc.set(sz,sz*grow,sz);tm.compose(p,q,sc);trees.setMatrixAt(i,tm);});trees.instanceMatrix.needsUpdate=true;
    bldBase.forEach(([wx,wz,e],i)=>{p.set(wx,e*0.016*s+0.03*grow,wz);sc.set(1,Math.max(0.001,grow),1);tm.compose(p,q,sc);blds.setMatrixAt(i,tm);});blds.instanceMatrix.needsUpdate=true;}
  scene.add(trees,blds);setObjects(0,0);
  // snow tint for 1941 mood: overlay light
  scene.add(new THREE.HemisphereLight(0xffffff,0x888888,1.0));
  // route arrows group (modern geography schematic overlays) built in main
  const g=new THREE.Group();scene.add(g);
  return {scene,uni,terrain,setHeight,setObjects,group:g,elevAt:(lat,lon)=>{const [px,py]=ll2px(lat,lon);return (sm[Math.floor(py)*w+Math.floor(px)]-emean);},ntrees:treeP.length};
}
