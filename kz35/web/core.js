import * as THREE from 'three';
import {Line2} from 'three/addons/lines/Line2.js';
import {LineGeometry} from 'three/addons/lines/LineGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
export {THREE};
export const W=1080,H=1920;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const P=(t,a,b)=>clamp((t-a)/(b-a));
export const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
export const eo=x=>1-Math.pow(1-x,3);
export const EP=(t,a,b)=>ease(P(t,a,b));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const lerpV=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
export const D2R=Math.PI/180;

export const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.setSize(W,H);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

// camera with vertical principal-point shift so content centres at y≈SHIFTY px
export const CENTER_Y=740;
export function makeCam(fov=40,near=.5,far=20000){const c=new THREE.PerspectiveCamera(fov,W/H,near,far);c.userData.shift=(960-CENTER_Y)*2/H;return c}
export function setCam(cam,target,dist,yaw,pitch,roll=0){
 const t=new THREE.Vector3(...target);
 const cp=Math.cos(pitch*D2R);
 cam.position.set(t.x+dist*cp*Math.sin(yaw*D2R),t.y+dist*Math.sin(pitch*D2R),t.z+dist*cp*Math.cos(yaw*D2R));
 cam.up.set(0,1,0);cam.lookAt(t);if(roll)cam.rotateZ(roll*D2R);
 cam.updateProjectionMatrix();cam.projectionMatrix.elements[9]=-cam.userData.shift;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 cam.updateMatrixWorld();
}
export function lookCam(cam,pos,target){cam.position.set(...pos);cam.up.set(0,1,0);cam.lookAt(new THREE.Vector3(...target));
 cam.updateProjectionMatrix();cam.projectionMatrix.elements[9]=-cam.userData.shift;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld()}
// interpolate camera keyframes [{t,target,dist,yaw,pitch}]
export function camKeys(cam,keys,t){
 let i=0;while(i<keys.length-1&&t>keys[i+1].t)i++;
 const a=keys[i],b=keys[Math.min(i+1,keys.length-1)];
 const k=b===a?0:ease(P(t,a.t,b.t));
 // log-interpolate distance for smooth zoom
 const d=Math.exp(lerp(Math.log(a.dist),Math.log(b.dist),k));
 setCam(cam,lerpV(a.target,b.target,k),d,lerp(a.yaw,b.yaw,k),lerp(a.pitch,b.pitch,k));
}

export function lights(scene,{sky=0xbcd6f0,ground=0x6b5a45,sun=0xfff0d8,sunI=2.6,hemiI=1.15,sunPos=[300,500,200],shadow=0,shadowBox=200}={}){
 scene.add(new THREE.HemisphereLight(sky,ground,hemiI));
 const s=new THREE.DirectionalLight(sun,sunI);s.position.set(...sunPos);scene.add(s);scene.add(s.target);
 if(shadow){s.castShadow=true;s.shadow.mapSize.set(shadow,shadow);Object.assign(s.shadow.camera,{left:-shadowBox,right:shadowBox,top:shadowBox,bottom:-shadowBox,near:1,far:3000});s.shadow.bias=-0.0005}
 return s;
}
export function skyBG(scene,top='#5d8fc9',bot='#dfe9f2'){
 const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,top);gr.addColorStop(1,bot);g.fillStyle=gr;g.fillRect(0,0,4,256);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;scene.background=t;
}
const _mc={};
export function mat(color,o={}){const k=color+JSON.stringify(o);if(!_mc[k])_mc[k]=new THREE.MeshStandardMaterial({color,roughness:.85,metalness:0,...o});return _mc[k]}
export const M={
 concrete:()=>mat(0xb9b6ae,{roughness:.9}),concreteD:()=>mat(0x8f8c86,{roughness:.9}),steel:()=>mat(0x8c96a2,{roughness:.4,metalness:.7}),
 rail:()=>mat(0xd0d4d8,{roughness:.3,metalness:.9}),asphalt:()=>mat(0x34373b,{roughness:.95}),soil:()=>mat(0x8a6a48),soil2:()=>mat(0x6e5238),
 gravel:()=>mat(0x8d877d,{roughness:1}),sand:()=>mat(0xc9b07a),grass:()=>mat(0x6f8f4a),water:()=>mat(0x2f6fa3,{roughness:.15,metalness:.1,transparent:true,opacity:.88}),
 glass:()=>mat(0x7fb3d9,{roughness:.08,metalness:.6,transparent:true,opacity:.85}),white:()=>mat(0xf2efe8,{roughness:.6}),
 blue:()=>mat(0x2c79c9,{roughness:.35,metalness:.2}),yellow:()=>mat(0xf2b705,{roughness:.6}),red:()=>mat(0xd8382c,{roughness:.6}),
 wood:()=>mat(0x6b4a2f),rock:()=>mat(0x7d7468,{roughness:1,flatShading:true}),ice:()=>mat(0xdceaf5,{roughness:.35}),snow:()=>mat(0xf4f7fa,{roughness:.9}),
 dark:()=>mat(0x22262b),train:()=>mat(0xe9edf2,{roughness:.35,metalness:.3}),glow:()=>new THREE.MeshBasicMaterial({color:0xffe27a}),
};
export function box(w,h,d,m,x=0,y=0,z=0,parent){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent&&parent.add(o);return o}
export function cyl(rt,rb,h,m,x=0,y=0,z=0,parent,seg=24){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent&&parent.add(o);return o}
export function grp(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent&&parent.add(g);return g}
// trapezoid prism along X: bottom width wb, top width wt, height h, length L
export function trap(L,wb,wt,h,m,parent){const s=new THREE.Shape();s.moveTo(-wb/2,0);s.lineTo(wb/2,0);s.lineTo(wt/2,h);s.lineTo(-wt/2,h);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:L,bevelEnabled:false});g.translate(0,0,-L/2);g.rotateY(Math.PI/2);const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent&&parent.add(o);return o}
// show/grow helpers
export function grow(o,k,axis='y'){o.visible=k>0.001;o.scale[axis]=Math.max(0.001,k)}
export function rise(o,k,from,to){o.visible=k>0.001;o.position.y=lerp(from,to,k)}

// fat line
export function fatLine(pts,color,width,{dashed=false,opacity=1,depthTest=true}={}){
 const g=new LineGeometry();g.setPositions(pts.flat());
 const m=new LineMaterial({color,linewidth:width,transparent:true,opacity,dashed,dashSize:3,gapSize:2,depthTest,worldUnits:false});
 m.resolution.set(W,H);const l=new Line2(g,m);l.computeLineDistances();l.userData.n=pts.length-1;l.renderOrder=5;return l}
export function drawPart(l,k){const n=l.userData.n;l.geometry.instanceCount=Math.max(0,Math.round(n*clamp(k)));l.visible=k>0.0005}

// screen projection
const _v=new THREE.Vector3();
export function proj(cam,p){_v.set(p[0],p[1],p[2]).project(cam);return{x:(_v.x+1)/2*W,y:(1-_v.y)/2*H,vis:_v.z<1&&_v.z>-1}}

// arrows/particles moving along polyline
export function polyLen(pts){let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]);return L}
export function polyAt(pts,u){const L=polyLen(pts);let d=clamp(u)*L;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const s=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(d<=s||i==pts.length-1){const k=s?d/s:0;return[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)]}d-=s}return pts.at(-1)}
export function flowDots(parent,pts,n,color=0x9fe3ff,r=1){const g=grp(parent);const m=new THREE.MeshBasicMaterial({color});
 for(let i=0;i<n;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),m);g.add(s)}
 g.userData.upd=(t,vis=1)=>{g.visible=vis>0;g.children.forEach((s,i)=>{const u=((t*0.35+i/n)%1);s.position.set(...polyAt(pts,u));s.scale.setScalar(vis)})};return g}

// train model (length L along +X), returns group
export function train(L=60,cars=3,{color=0xe9edf2,stripe=0x1e88e5,h=3.6,w=2.9}={}){
 const g=new THREE.Group();const cl=L/cars;
 for(let i=0;i<cars;i++){const c=grp(g,-i*cl,0,0);
  box(cl-0.8,h,w,mat(color,{roughness:.35,metalness:.3}),0,h/2+0.5,0,c);
  box(cl-0.9,0.5,w+0.02,mat(stripe),0,h*0.42,0,c);
  const wm=mat(0x1b2733,{roughness:.1,metalness:.5});
  for(let k=0;k<5;k++)box(cl/7,1.1,w+0.04,wm,-cl/2+cl*(k+0.7)/5.6,h*0.68+0.5,0,c);
  box(cl-1,0.5,w-0.6,mat(0x333),0,0.35,0,c);}
 // nose
 const n=new THREE.Mesh(new THREE.SphereGeometry(w/2,16,12,0,Math.PI*2,0,Math.PI/2),mat(color,{roughness:.35,metalness:.3}));n.rotation.z=-Math.PI/2;n.scale.set(1.1,0.9,1);n.position.set(cl/2-0.4,h/2+0.5,0);g.add(n);
 box(0.3,1.0,w*0.8,mat(0x10171f,{roughness:.1}),cl/2+0.2,h*0.7+0.5,0,g);
 const hl=new THREE.MeshBasicMaterial({color:0xfff6d0});box(0.2,0.25,0.5,hl,cl/2+0.5,1.4,0.9,g);box(0.2,0.25,0.5,hl,cl/2+0.5,1.4,-0.9,g);
 return g}
export function truck(color=0xd8382c){const g=new THREE.Group();box(3,3,2.5,mat(color),3.2,2,0,g);box(7,3.2,2.5,mat(0xdfe3e8),-2.2,2.1,0,g);
 for(const x of[3,-0.5,-4])for(const z of[-1.2,1.2]){const w=cyl(.6,.6,.4,M.dark(),x,.6,z,g,12);w.rotation.x=Math.PI/2}return g}
export function car(color=0x3b6fb6){const g=new THREE.Group();box(4.2,1,1.9,mat(color,{roughness:.4,metalness:.4}),0,0.8,0,g);box(2.2,0.8,1.7,mat(0x1b2733,{roughness:.1}),-.2,1.6,0,g);return g}
