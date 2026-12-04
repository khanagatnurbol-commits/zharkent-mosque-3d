// Фотореалистік процедуралық ауыл сахналары (three.js). Күн орны — нақты есептелген az/alt.
// Координаттар: y — жоғары, солтүстік = -z, шығыс = +x. Бірлік — метр.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const Q = new URLSearchParams(location.search);
const W = +Q.get('w') || 1080, H = +Q.get('h') || 1920;
const PRESET = Q.get('p') || 'saykyn';

// ---------- детерминистік кездейсоқ және шу ----------
let seed = 12345;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };
const ridged = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(2 * vnoise(x * f, y * f) - 1)) ** 2; f *= 2.1; a *= 0.5; } return s; };

// ---------- пресеттер ----------
const P = {
  arshaty: { // Алтай: қарлы тау аңғары, Күн жотаның артына кетеді
    sunAz: 233.5, sunAlt0: 1.1, sunAlt1: -0.5, size: 9000, seg: 320,
    height: (x, z) => {
      // аңғар осі оңтүстік-батысқа қарай (камера сол жаққа қарайды)
      const ax = Math.sin(THREE.MathUtils.degToRad(233.5)), az = -Math.cos(THREE.MathUtils.degToRad(233.5));
      const along = x * ax + z * az, across = -x * az + z * ax;
      const d = Math.abs(across + 180 * Math.sin(along / 900));
      let h = Math.max(0, d - 240) ** 1.12 * 0.42;
      h += ridged(x / 1300, z / 1300, 6) * 1300 * THREE.MathUtils.smoothstep(d, 260, 1500);
      h += (fbm(x / 220, z / 220, 5) - 0.5) * 220 * THREE.MathUtils.smoothstep(d, 250, 700);
      h += ridged(x / 90, z / 90, 3) * 30 * THREE.MathUtils.smoothstep(d, 300, 600);
      h += Math.max(0, along - 2600) * 0.38 * (0.6 + 0.4 * ridged(x / 900, z / 900, 3)); // алдағы жота
      h += fbm(x / 120, z / 120, 3) * 6;
      return h;
    },
    snow: 1, village: { n: 34, r: 420, spread: 'valley' }, trees: 'larch',
    valleyCam: [-420, 2200, 28, 420], cam: { fov: 50, dolly: [-40, 4, 30] },
    exposure: 0.6, fog: 0.00012, turb: 4, ray: 2.5, mie: 0.005, mieG: 0.75,
  },
  arshaty_dusk: null,
  saykyn: { // Батыс Қазақстан: ашық дала, 15:17-де Күн ≈15° биіктікте
    sunAz: 200.3, sunAlt0: 15.6, sunAlt1: 15.1, size: 12000, seg: 260,
    height: (x, z) => fbm(x / 1800, z / 1800, 4) * 14 + fbm(x / 160, z / 160, 3) * 1.2,
    snow: 0.22, road: true, tufts: 22000, village: { n: 30, r: 300, spread: 'grid' }, trees: 'elm',
    cam: { pos: [250, 14, -250], lookAz: 226, pitch: -1.5, fov: 44, dolly: [-22, 0, 20] },
    exposure: 0.25, fog: 0.00009, turb: 2, ray: 1.4, mie: 0.0035, mieG: 0.8, sunI: 11, hemiI: 0.55, envI: 0.55,
  },
  vino: { // Солтүстік Қазақстан: қайың шоқтары, қалың қар, Күн көкжиекке жақын
    sunAz: 224.3, sunAlt0: 2.2, sunAlt1: 1.6, size: 10000, seg: 240,
    height: (x, z) => fbm(x / 2000, z / 2000, 4) * 18 + fbm(x / 150, z / 150, 3) * 1.2,
    snow: 1, village: { n: 28, r: 300, spread: 'grid' }, trees: 'birch', nTrees: 520,
    groves: [[150, -120], [-60, 200], [-260, -40], [90, -330], [320, 60], [-420, 300], [-200, -380]],
    cam: { pos: [210, 5, -150], lookAz: 224, pitch: 3, fov: 52, dolly: [-16, 0, 16] }, sunI: 9, hemiI: 0.8, envI: 0.7,
    exposure: 0.4, fog: 0.00011, turb: 3, ray: 2, mie: 0.005, mieG: 0.8,
  },
  zhenis: { // Мақтаарал: қарсыз, мақта алқаптары, арық, терек қатарлары
    sunAz: 222.9, sunAlt0: 13.2, sunAlt1: 12.6, size: 10000, seg: 240,
    height: (x, z) => fbm(x / 2500, z / 2500, 3) * 6 + fbm(x / 140, z / 140, 2) * 0.4,
    snow: 0, fields: true, village: { n: 30, r: 260, spread: 'grid' }, trees: 'poplar', nTrees: 900,
    cam: { pos: [170, 7, -150], lookAz: 232, pitch: 2, fov: 52, dolly: [-14, 0, 12] },
    exposure: 0.25, fog: 0.00014, turb: 3.5, ray: 1.5, mie: 0.004, mieG: 0.8, sunI: 11, hemiI: 0.6, envI: 0.6,
  },
};
P.arshaty_dusk = { ...P.arshaty, sunAlt0: -1.6, sunAlt1: -3.2, exposure: 0.62,
  valleyCam: [-1300, 1600, 160, 380], cam: { fov: 48, dolly: [-90, 30, 70] } };
P.saykyn_dusk = { ...P.saykyn, sunAz: 236.4, sunAlt0: 0.9, sunAlt1: -2.6, exposure: 0.55, haze: 1.1,
  cam: { pos: [-40, 6, -110], look: [-640, 22, 440], fov: 50, dolly: [10, 0, -6] } };
P.saykyn_wide = { ...P.saykyn, cam: { pos: [140, 22, -260], look: [-320, 20, 500], fov: 50, dolly: [-20, 2, 12] } };
const dirXZ = az => [Math.sin(THREE.MathUtils.degToRad(az)), -Math.cos(THREE.MathUtils.degToRad(az))];
P.astana = { // Астана, 16:09 (UTC+5) маңы: күн бату, қала көкжиегі, қарлы жағалау
  sunAz: 231.1, sunAlt0: 0.55, sunAlt1: 0.45, size: 12000, seg: 200,
  height: (x, z) => fbm(x / 900, z / 900, 3) * 3 + (fbm(x / 120, z / 120, 2) - 0.5) * 0.6,
  snow: 1, city: true, village: { n: 0, r: 0, spread: 'grid' }, trees: 'birch', nTrees: 160, groves: [[260, 60], [120, 260], [380, -120]],
  cam: { pos: [78, 7, -63], lookAz: 229, pitch: 4, fov: 50, dolly: [-12, 0, 10] },
  exposure: 0.42, fog: 0.00016, turb: 4, ray: 2.2, mie: 0.006, mieG: 0.82, sunI: 9, hemiI: 0.7, envI: 0.7,
};
P.aktau = { // Ақтау жағалауы, 18:01 маңы: Каспий толқындары
  sunAz: 236.4, sunAlt0: 1.4, sunAlt1: 0.4, size: 14000, seg: 260,
  height: (x, z) => { const [dx, dz] = dirXZ(236.4); const al = x * dx + z * dz + 30 * Math.sin((x * dz - z * dx) / 90);
    if (al > 0) return -4 - al * 0.01; return Math.min(14, -al * 0.9) + ridged(x / 40, z / 40, 3) * 4 * THREE.MathUtils.smoothstep(-al, 2, 30) + fbm(x / 300, z / 300, 3) * 6; },
  snow: 0, rocky: true, sea: true, village: { n: 0 }, trees: 'none', nTrees: 1,
  cam: { pos: [0, 0, 0], lookAz: 236.4, pitch: 0.5, fov: 48, dolly: [0, 0, 0] }, seaCam: true,
  exposure: 0.4, fog: 0.00008, turb: 3.5, ray: 2.2, mie: 0.006, mieG: 0.85, sunI: 9, hemiI: 0.6, envI: 0.8,
};
const C = { ...P[PRESET] };
if (C.seaCam) { const [dx, dz] = dirXZ(C.sunAz); C.cam.pos = [-dx * 22 + dz * 25, 9, -dz * 22 - dx * 25]; C.cam.dolly = [dz * 14, 0, -dx * 14]; }
for (const k of ['exposure', 'turb', 'ray', 'mie', 'mieG', 'sunAlt0', 'sunAlt1', 'fog', 'sunI', 'hemiI', 'envI', 'cloudCover']) if (Q.has(k)) C[k] = +Q.get(k);
// аңғар нүктесі: берілген 'along' бойынша көлденең қимадағы ең төмен жер
function valleyPoint(along, azDeg) {
  const a = THREE.MathUtils.degToRad(azDeg), dx = Math.sin(a), dz = -Math.cos(a), px = -dz, pz = dx;
  let best = null;
  for (let c = -1200; c <= 1200; c += 10) { const x = dx * along + px * c, z = dz * along + pz * c, h = C.height(x, z); if (!best || h < best[1]) best = [[x, z], h]; }
  return new THREE.Vector3(best[0][0], best[1], best[0][1]);
}
if (C.cam.lookAz != null) {
  const a = THREE.MathUtils.degToRad(C.cam.lookAz), p = C.cam.pos, D = 2000;
  C.cam = { ...C.cam, look: [p[0] + Math.sin(a) * D, p[1] + Math.tan(THREE.MathUtils.degToRad(C.cam.pitch ?? 0)) * D, p[2] - Math.cos(a) * D] };
}
if (C.valleyCam) {
  const v0 = valleyPoint(C.valleyCam[0], C.sunAz), v1 = valleyPoint(C.valleyCam[1], C.sunAz);
  C.cam = { ...C.cam, pos: [v0.x, v0.y + C.valleyCam[2], v0.z], look: [v1.x, v1.y + C.valleyCam[3], v1.z] };
}

// ---------- рендер ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = C.exposure;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(C.cam.fov, W / H, 1, 60000);

const sky = new Sky(); sky.scale.setScalar(50000); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = C.turb ?? 2.5; su.rayleigh.value = C.ray ?? 1.2; su.mieCoefficient.value = C.mie ?? 0.003; su.mieDirectionalG.value = C.mieG ?? 0.8;

const sunDir = new THREE.Vector3();
function setSunDir(az, alt) {
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(alt);
  sunDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

// ---------- жер бедері ----------
const tg = new THREE.PlaneGeometry(C.size, C.size, C.seg, C.seg); tg.rotateX(-Math.PI / 2);
const pos = tg.attributes.position;
const heightAt = (x, z) => C.height(x, z) + (C.snow === 1 ? (fbm(x / 25, z / 25, 3) - 0.5) * 0.9 : 0);
for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
tg.computeVertexNormals();
// түстер: қар / тас / шөп / егістік
const col = new Float32Array(pos.count * 3), nrm = tg.attributes.normal;
const cSnow = new THREE.Color(0.86, 0.89, 0.95), cRock = new THREE.Color(0.24, 0.22, 0.21), cGrass = new THREE.Color(0.62, 0.48, 0.25),
  cDirt = new THREE.Color(0.30, 0.25, 0.19), cForest = new THREE.Color(0.10, 0.13, 0.09), c = new THREE.Color();
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), slope = 1 - nrm.getY(i);
  const n = fbm(x / 60, z / 60, 4), n2 = fbm(x / 400 + 9, z / 400, 3);
  c.copy(cGrass).lerp(cDirt, n2 * 0.7);
  if (C.fields) { const row = Math.sin(x * 0.9 + z * 0.9) * 0.5 + 0.5; c.lerp(new THREE.Color(0.34, 0.27, 0.19), 0.5 + 0.2 * row * (n2 > 0.45)); }
  let s = C.snow;
  if (C.snow < 1) s = 0;
  const rock = THREE.MathUtils.smoothstep(slope + (n - 0.5) * 0.2, 0.22, 0.42);
  c.lerp(cRock, rock);
  const snowK = s * (1 - THREE.MathUtils.smoothstep(slope + (n - 0.5) * 0.25, 0.3, 0.55) * 0.75);
  c.lerp(cSnow, snowK);
  if (C.trees === 'larch' && y > 60 && y < 1100 && slope < 0.5 && fbm(x / 300, z / 300, 3) > 0.47) c.lerp(cForest, 0.55 * (1 - snowK * 0.4));
  if (C.rocky) { c.setRGB(0.55, 0.48, 0.38).lerp(new THREE.Color(0.75, 0.68, 0.55), n2); if (y < 1) c.setRGB(0.35, 0.3, 0.24); }
  if (C.road) { const rd = Math.abs(x * 0.6 + z * 0.8 - 40 + Math.sin(z / 140) * 12); if (rd < 4.5) c.lerp(new THREE.Color(0.36, 0.30, 0.24), 0.8 * (1 - rd / 4.5)); }
  c.multiplyScalar(0.88 + 0.24 * n);
  col.set([c.r, c.g, c.b], i * 3);
}
tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
// детальды текстура (жақын жердегі бедер)
function detailTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'); const id = g.createImageData(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const v = 0.55 * fbm(x / 9, y / 9, 3) + 0.45 * vnoise(x / 1.3, y / 1.3);
    const k = Math.floor(170 + 85 * v); const o = (y * 512 + x) * 4; id.data[o] = id.data[o + 1] = id.data[o + 2] = k; id.data[o + 3] = 255;
  }
  g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(C.size / 6, C.size / 6);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const tmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, map: detailTex() });
tmat.onBeforeCompile = (sh) => {
  sh.uniforms.uSnow = { value: C.snow }; sh.uniforms.uFields = { value: C.fields ? 1 : 0 }; sh.uniforms.uPatch = { value: C.snow > 0 && C.snow < 1 ? 1 : 0 };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed,1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; uniform float uSnow; uniform float uPatch; uniform float uFields;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x),u.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}`)
  .replace('#include <map_fragment>', `#include <map_fragment>
  { vec2 p=vW.xz; float g=fb(p/7.)*0.6+fb(p/1.3)*0.4;
    diffuseColor.rgb *= 0.78+0.44*g;
    if(uFields>0.5){ vec2 c=floor(p/180.); float ang=h2(c)>0.5?0.785:2.356; vec2 d=vec2(cos(ang),sin(ang));
      float row=0.5+0.5*sin(dot(p,d)*6.2832/1.1); float fld=h2(c+7.);
      vec3 soil=mix(vec3(0.36,0.28,0.2),vec3(0.27,0.21,0.16),fld);
      diffuseColor.rgb=mix(soil,soil*1.25,row)*(0.85+0.3*g);
      float edge=min(fract(p.x/180.),fract(p.y/180.)); diffuseColor.rgb*=0.85+0.15*smoothstep(0.0,0.02,edge); }
    if(uPatch>0.5){ float sp=fb(p/38.+3.)+0.35*fb(p/6.)-0.18; float k=smoothstep(0.74-uSnow*0.5,0.78-uSnow*0.5,sp);
      diffuseColor.rgb=mix(diffuseColor.rgb, vec3(0.84,0.87,0.92)*(0.92+0.1*g), k*0.95); } }`);
};
const terrain = new THREE.Mesh(tg, tmat); terrain.receiveShadow = true; terrain.castShadow = true; scene.add(terrain);

// ---------- арық (Мақтаарал) ----------
if (C.fields) {
  const wg = new THREE.PlaneGeometry(9, 4000); wg.rotateX(-Math.PI / 2); wg.rotateY(0.785);
  const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x2a3a40, roughness: 0.08, metalness: 0.2 }));
  water.position.set(-60, heightAt(-60, -200) + 0.15, -200); scene.add(water);
}

// ---------- үйлер ----------
function houseGeo(w, d, hw, roofH) {
  const body = new THREE.BoxGeometry(w, hw, d); body.translate(0, hw / 2, 0);
  const shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.4, 0); shape.lineTo(0, roofH); shape.lineTo(w / 2 + 0.4, 0); shape.lineTo(-w / 2 - 0.4, 0);
  const roof = new THREE.ExtrudeGeometry(shape, { depth: d + 0.8, bevelEnabled: false }); roof.translate(0, hw, -d / 2 - 0.4);
  return { body, roof };
}
const wallMats = [0x8a6a4a, 0xb9ae9a, 0x9c8f7a, 0x6e5640, 0xd8d2c4].map(cl => new THREE.MeshStandardMaterial({ color: cl, roughness: 0.9 }));
const roofMat = new THREE.MeshStandardMaterial({ color: C.snow > 0.5 ? 0xe9eef6 : 0x5d5a58, roughness: C.snow > 0.5 ? 0.85 : 0.6, metalness: C.snow > 0.5 ? 0 : 0.35 });
const winMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffb36b, emissiveIntensity: 0 });
const smokeMat = new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, depthWrite: false, opacity: 0.32, color: 0xc8ccd4, toneMapped: false });
const chimneys = [];
function smokeTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv);
}
seed = 777;
const houses = [];
for (let i = 0; i < C.village.n; i++) {
  let x, z;
  if (C.village.spread === 'valley') { const t = (rnd() - 0.5) * 2; x = t * C.village.r + (rnd() - 0.5) * 120; z = -t * C.village.r * 0.35 + (rnd() - 0.5) * 140; }
  else { const gx = (i % 6) - 2.5, gz = Math.floor(i / 6) - 2.5; x = gx * 58 + (rnd() - 0.5) * 16; z = gz * 62 + (rnd() - 0.5) * 16; }
  const y = heightAt(x, z); if (y > 120) continue;
  const w = 7 + rnd() * 4, d = 9 + rnd() * 5, hw = 2.8 + rnd() * 0.6, rh = 2 + rnd() * 1.4, rot = (rnd() - 0.5) * 0.3 + (rnd() > 0.5 ? Math.PI / 2 : 0);
  const { body, roof } = houseGeo(w, d, hw, rh);
  const g = new THREE.Group(); g.position.set(x, y - 0.3, z); g.rotation.y = rot;
  const b = new THREE.Mesh(body, wallMats[Math.floor(rnd() * wallMats.length)]); b.castShadow = b.receiveShadow = true;
  const r = new THREE.Mesh(roof, roofMat); r.castShadow = r.receiveShadow = true;
  g.add(b, r);
  for (const sx of [-1, 1]) { const wdw = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2), winMat); wdw.position.set(sx * w * 0.25, hw * 0.55, d / 2 + 0.02); g.add(wdw); }
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), wallMats[3]); ch.position.set(w * 0.22, hw + rh * 0.7, 0); ch.castShadow = true; g.add(ch);
  // қоршау
  const fence = new THREE.Mesh(new THREE.BoxGeometry(w + 14, 1.3, 0.08), wallMats[3]); fence.position.set(0, 0.65, d / 2 + 7); fence.castShadow = true; g.add(fence);
  g.remove(fence); scene.add(g); houses.push(g);
  if (rnd() < 0.7) chimneys.push(new THREE.Vector3(x, y + hw + rh + 1.2, z).add(new THREE.Vector3(w * 0.22, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot)));
}
const smoke = [];
chimneys.forEach((p, k) => { for (let j = 0; j < 9; j++) { const s = new THREE.Sprite(smokeMat); s.userData = { p, k, j }; scene.add(s); smoke.push(s); } });

// ---------- ағаштар ----------
function treeGeo(type) {
  const parts = [];
  if (type === 'larch') {
    const tr = new THREE.CylinderGeometry(0.25, 0.4, 4, 5); tr.translate(0, 2, 0); parts.push([tr, 0]);
    for (let k = 0; k < 6; k++) { const cn = new THREE.ConeGeometry(3.2 - k * 0.45, 3.6, 7); cn.translate(0, 3 + k * 2.1, 0); parts.push([cn, 1]); }
  } else if (type === 'poplar') {
    const tr = new THREE.CylinderGeometry(0.2, 0.45, 18, 5); tr.translate(0, 9, 0); parts.push([tr, 0]);
    for (let k = 0; k < 26; k++) { const bl = 3 + rnd() * 3; const b = new THREE.CylinderGeometry(0.03, 0.09, bl, 3); b.translate(0, bl / 2, 0); b.rotateZ(0.18 + rnd() * 0.2); b.rotateY(rnd() * 6.28); b.translate(0, 4 + k * 0.5, 0); parts.push([b, 0]); }
  } else { // elm / birch: тармақты жалаңаш ағаш
    const trH = type === 'birch' ? 9 : 6;
    const tr = new THREE.CylinderGeometry(0.16, 0.32, trH, 5); tr.translate(0, trH / 2, 0); parts.push([tr, 0]);
    const grow = (base, dir, len, rad, lvl) => {
      if (lvl > 3) return;
      const n = 3 + (lvl < 2 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const d = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 2.3 + lvl).applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.5 + 0.25 * rnd()).normalize();
        const b = new THREE.CylinderGeometry(rad * 0.6, rad, len, 3); b.translate(0, len / 2, 0);
        b.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); b.translate(base.x, base.y, base.z);
        parts.push([b, 0]); grow(base.clone().addScaledVector(d, len), d, len * 0.68, rad * 0.6, lvl + 1);
      }
    };
    grow(new THREE.Vector3(0, trH * 0.7, 0), new THREE.Vector3(0, 1, 0), trH * 0.45, 0.13, 0);
  }
  const g0 = mergeGeometries(parts.filter(p => p[1] === 0).map(p => p[0].toNonIndexed()));
  const g1 = parts.some(p => p[1] === 1) ? mergeGeometries(parts.filter(p => p[1] === 1).map(p => p[0].toNonIndexed())) : null;
  return [g0, g1];
}
if (C.trees === 'none') C.trees = 'elm';
const trunkCol = { larch: 0x3a2c22, poplar: 0x5d554c, elm: 0x3e3630, birch: 0xd8d4cc }[C.trees];
const [tg0, tg1] = treeGeo(C.trees);
const nTrees = C.sea ? 0 : C.nTrees || (C.trees === 'larch' ? 1400 : C.trees === 'poplar' ? 420 : 380);
const im0 = new THREE.InstancedMesh(tg0, new THREE.MeshStandardMaterial({ color: trunkCol, roughness: 0.95 }), nTrees);
const im1 = tg1 ? new THREE.InstancedMesh(tg1, new THREE.MeshStandardMaterial({ color: 0x24321f, roughness: 0.95 }), nTrees) : null;
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), tp = new THREE.Vector3();
seed = 4242; let placed = 0;
for (let tries = 0; placed < nTrees && tries < nTrees * 30; tries++) {
  let x, z;
  if (C.trees === 'poplar') { // арық бойындағы қатарлар
    const lane = Math.floor(rnd() * 6), u = (rnd() - 0.5) * 1600;
    if (lane < 3) { z = [-300, -40, 180][lane] + (rnd() - 0.5) * 3; x = -200 + u; } else { x = [-260, 20, 260][lane - 3] + (rnd() - 0.5) * 3; z = -100 + u; }
  } else if (C.trees === 'larch') { x = (rnd() - 0.5) * C.size * 0.7; z = (rnd() - 0.5) * C.size * 0.7; }
  else { // шоқтар
    const cx = Math.floor(rnd() * (C.groves ? C.groves.length : 7)), a = rnd() * 6.28, r = Math.sqrt(rnd()) * 70;
    const centers = C.groves || [[-380, -320], [-700, 80], [260, -600], [-120, 340], [520, 120], [-900, -700], [100, -1200]];
    x = centers[cx][0] + Math.cos(a) * r; z = centers[cx][1] + Math.sin(a) * r;
    if (C.trees === 'elm' && rnd() < 0.5) { const hh = houses[Math.floor(rnd() * houses.length)]; if (hh) { x = hh.position.x + (rnd() - 0.5) * 30; z = hh.position.z + (rnd() - 0.5) * 30; } }
  }
  const cp0 = C.cam.pos; if (Math.hypot(x - cp0[0], z - cp0[2]) < 45) continue;
  const y = heightAt(x, z);
  if (C.trees === 'larch') { if (y < 40 || y > 1150) continue; if (fbm(x / 300, z / 300, 3) < 0.47) continue; }
  const s = (C.trees === 'larch' ? 1.4 : 1) * (0.75 + rnd() * 0.6);
  q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28); sc.set(s, s * (0.9 + rnd() * 0.3), s); tp.set(x, y - 0.3, z);
  m4.compose(tp, q, sc); im0.setMatrixAt(placed, m4); if (im1) im1.setMatrixAt(placed, m4); placed++;
}
im0.count = placed; if (im1) im1.count = placed;
im0.castShadow = true; im0.receiveShadow = true; scene.add(im0);
if (im1) { im1.castShadow = true; im1.receiveShadow = true; scene.add(im1); }

// ---------- бұлттар (жұқа циррус) ----------
function cloudTex() {
  const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); const id = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, F = (a, b) => fbm(a * 8 + fbm(a * 4, b * 4, 3) * 1.6, b * 20.8, 6);
    let f = F(u, v) * (1 - u) * (1 - v) + F(u + 1, v) * u * (1 - v) + F(u, v + 1) * (1 - u) * v + F(u + 1, v + 1) * u * v;
    f = 0.5 + (f - 0.5) * 1.5;
    const a = Math.max(0, (f - (C.cloudCover ?? 0.52)) * 2.6); const o = (y * N + x) * 4;
    id.data[o] = id.data[o + 1] = id.data[o + 2] = 255; id.data[o + 3] = Math.min(255, a * 255);
  }
  g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTex(), transparent: true, depthWrite: false, fog: false, toneMapped: true });
const clouds = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), cloudMat); clouds.rotation.x = Math.PI / 2; clouds.position.y = 4500;
cloudMat.map.repeat.set(3, 3); scene.add(clouds);

// ---------- Каспий ----------
let seaNorm = null;
if (C.sea) {
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g2 = cv.getContext('2d'); const id = g2.createImageData(N, N);
  const hf = (x, y) => { let v = 0; for (let k = 0; k < 4; k++) { const f = [3, 7, 13, 23][k], a = [1, 0.5, 0.3, 0.15][k]; v += a * Math.sin(2 * Math.PI * (x * f + y * (k % 2 ? f * 0.6 : -f * 0.4)) / N + k * 1.7); }
    return v + 0.6 * (fbm(x / 18, y / 18, 3) + fbm((N - x) / 18 + 4, y / 18, 3)); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = hf(x + 1, y) - hf(x - 1, y), dy = hf(x, y + 1) - hf(x, y - 1); const nx = -dx * 0.8, ny = -dy * 0.8, l = Math.hypot(nx, ny, 1);
    const o = (y * N + x) * 4; id.data[o] = (nx / l * 0.5 + 0.5) * 255; id.data[o + 1] = (ny / l * 0.5 + 0.5) * 255; id.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; id.data[o + 3] = 255; }
  g2.putImageData(id, 0, 0); seaNorm = new THREE.CanvasTexture(cv); seaNorm.wrapS = seaNorm.wrapT = THREE.RepeatWrapping; seaNorm.repeat.set(260, 260);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshStandardMaterial({ color: 0x0d2530, roughness: 0.16, metalness: 0.1, normalMap: seaNorm, normalScale: new THREE.Vector2(0.55, 0.55) }));
  sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  // жағадағы тұрғын үй блоктары (оң жақта)
  const [dx, dz] = dirXZ(C.sunAz);
  for (let i = 0; i < 26; i++) { const along = -180 - (i % 3) * 60, side = -260 - Math.floor(i / 3) * 70 + (i % 2) * 20;
    const x = dx * along + dz * side, z = dz * along - dx * side, hgt = 15 + (i * 37 % 5) * 6;
    const b = new THREE.Mesh(new THREE.BoxGeometry(14, hgt, 60), new THREE.MeshStandardMaterial({ color: [0xd9d2c3, 0xc9c0ae, 0xe3ddd0][i % 3], roughness: 0.85 }));
    b.position.set(x, heightAt(x, z) + hgt / 2 - 1, z); b.rotation.y = -THREE.MathUtils.degToRad(C.sunAz); b.castShadow = b.receiveShadow = true; scene.add(b); }
  // жағалау тастары
  seed = 31; const rg = new THREE.DodecahedronGeometry(1, 1); const rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(rp, i); v.multiplyScalar(0.75 + 0.5 * vnoise(v.x * 3 + 5, v.y * 3 + v.z * 2)); rp.setXYZ(i, v.x, v.y * 0.6, v.z); }
  rg.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0x8a7a62, roughness: 0.95 }), 700);
  for (let i = 0; i < 700; i++) { const al = -2 + (rnd() - 0.3) * 40, sd = (rnd() - 0.5) * 900; const x = dx * al + dz * sd, z = dz * al - dx * sd;
    const sz = 0.6 + Math.pow(rnd(), 2) * 5; q.setFromEuler(new THREE.Euler(rnd(), rnd() * 6, rnd())); sc.set(sz, sz * (0.6 + rnd() * 0.6), sz);
    tp.set(x, Math.max(heightAt(x, z), -1.2) - sz * 0.2, z); m4.compose(tp, q, sc); rocks.setMatrixAt(i, m4); }
  rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);
}
// ---------- қала (Астана) ----------
const cityWin = [];
if (C.city) {
  const [dx, dz] = dirXZ(C.sunAz);
  // өзен (Есіл) — мұзды жолақ
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(90, 6000), new THREE.MeshStandardMaterial({ color: 0xaeb9c6, roughness: 0.35 }));
  ice.rotation.x = -Math.PI / 2; ice.rotation.z = THREE.MathUtils.degToRad(C.sunAz - 90 + 70); ice.position.set(dx * 200, 0.4, dz * 200); scene.add(ice);
  seed = 2024; const bm = [0x3b4250, 0x4b5160, 0x5a5f6a, 0x2f3542, 0x6a6e76].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.55 }));
  const wtex = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g2 = cv.getContext('2d'); g2.fillStyle = '#000'; g2.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 8) for (let x = 0; x < 64; x += 8) if (rnd() < 0.13) { g2.fillStyle = `rgb(255,${170 + rnd() * 60 | 0},${90 + rnd() * 60 | 0})`; g2.fillRect(x + 2, y + 2, 4, 4); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  for (let i = 0; i < 260; i++) {
    const along = 1100 + rnd() * 2600, side = (rnd() - 0.5) * 3200 * (0.4 + along / 3300);
    if (Math.abs(side / along) < 0.07) continue;
    const x = dx * along + dz * side, z = dz * along - dx * side;
    const h = 18 + Math.pow(rnd(), 2.2) * (Math.abs(side) < 700 ? 190 : 80), w = 25 + rnd() * 40, d = 25 + rnd() * 40;
    const mat = bm[Math.floor(rnd() * bm.length)].clone(); mat.emissiveMap = wtex; mat.emissive = new THREE.Color(1, 1, 1); mat.emissiveIntensity = 0;
    mat.emissiveMap = wtex.clone(); mat.emissiveMap.repeat.set(w / 20, h / 40); mat.emissiveMap.needsUpdate = true; cityWin.push(mat);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, h / 2, z); b.rotation.y = rnd() * 0.4; b.castShadow = b.receiveShadow = true; scene.add(b);
  }
  // Бәйтерек тәрізді мұнара (97 м)
  const tw = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: 0.4, metalness: 0.3 });
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const pts = []; for (let j = 0; j <= 20; j++) { const y = j / 20 * 80; const r = 2 + 9 * Math.pow(y / 80, 3) + 5 * Math.pow(1 - y / 80, 4); pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
    tw.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.9, 6), wm)); }
  const sph = new THREE.Mesh(new THREE.SphereGeometry(11, 48, 32), new THREE.MeshStandardMaterial({ color: 0xffc66b, roughness: 0.12, metalness: 1 })); sph.position.y = 89; tw.add(sph);
  tw.traverse(o => { o.castShadow = true; }); tw.position.set(dx * 700 + dz * 90, 0, dz * 700 - dx * 90); scene.add(tw);
}

// ---------- құрғақ шөп шоқтары (алдыңғы жоспар) ----------
if (C.tufts) {
  const bl = []; for (let k = 0; k < 9; k++) { const a = k * 0.7, lean = 0.25 + (k % 3) * 0.12, h = 0.38 + (k % 4) * 0.08;
    const b = new THREE.BufferGeometry(); const tx = Math.sin(a) * lean * h, tz = Math.cos(a) * lean * h, px = Math.cos(a) * 0.018, pz = -Math.sin(a) * 0.018;
    b.setAttribute('position', new THREE.Float32BufferAttribute([-px, 0, -pz, px, 0, pz, tx, h, tz], 3)); b.computeVertexNormals(); bl.push(b); }
  const tuft = mergeGeometries(bl);
  const n = C.tufts, imt = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({ color: C.tuftCol ?? 0xb08a4e, roughness: 1, side: THREE.DoubleSide }), n);
  const cp = C.cam.pos, la = C.cam.look; const fx = la[0] - cp[0], fz = la[2] - cp[2], fl = Math.hypot(fx, fz);
  seed = 99; const cl = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const d = 3 + Math.pow(rnd(), 1.5) * 220, a = (rnd() - 0.5) * 1.4;
    const x = cp[0] + (fx / fl * Math.cos(a) - fz / fl * Math.sin(a)) * d, z = cp[2] + (fz / fl * Math.cos(a) + fx / fl * Math.sin(a)) * d;
    const s = (0.6 + rnd() * 1.1) * (1 - THREE.MathUtils.smoothstep(d, 120, 220) * 0.85); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28); sc.set(s, s * (0.7 + rnd() * 0.8), s);
    tp.set(x, heightAt(x, z) - 0.05, z); m4.compose(tp, q, sc); imt.setMatrixAt(i, m4);
    cl.setHSL(0.1 + rnd() * 0.03, 0.4 + rnd() * 0.2, 0.45 + rnd() * 0.25); imt.setColorAt(i, cl);
  }
  imt.castShadow = true; imt.receiveShadow = true; scene.add(imt);
}

// ---------- жарық ----------
const sunL = new THREE.DirectionalLight(0xffffff, 3);
sunL.castShadow = true; sunL.shadow.mapSize.set(4096, 4096);
const sh = sunL.shadow.camera; sh.left = -700; sh.right = 700; sh.top = 700; sh.bottom = -700; sh.near = 10; sh.far = 12000;
sunL.shadow.bias = -0.0004; sunL.shadow.normalBias = 0.6;
scene.add(sunL, sunL.target);
const hemi = new THREE.HemisphereLight(0x9fb4d8, 0x2b2620, 0.6); scene.add(hemi);
const pmrem = new THREE.PMREMGenerator(renderer);
const skyScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(1000); skyScene.add(sky2);
let envRT = null;
scene.fog = new THREE.FogExp2(0x9aa7b8, C.fog);

// Күн биіктігі бойынша жарық түсі (атмосфера арқылы)
function sunColor(alt) {
  const t = THREE.MathUtils.clamp((alt + 1) / 18, 0, 1);
  return new THREE.Color().setRGB(1, 0.42 + 0.53 * Math.pow(t, 0.6), 0.2 + 0.72 * Math.pow(t, 0.8));
}

function update(t, dur) {
  const k = THREE.MathUtils.clamp(t / dur, 0, 1);
  const alt = C.sunAlt0 + (C.sunAlt1 - C.sunAlt0) * k;
  setSunDir(C.sunAz, alt);
  su.sunPosition.value.copy(sunDir);
  Object.assign(sky2.material.uniforms.sunPosition.value, sunDir);
  for (const key of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) sky2.material.uniforms[key].value = su[key].value;
  if (envRT) envRT.dispose(); envRT = pmrem.fromScene(skyScene); scene.environment = envRT.texture;
  scene.environmentIntensity = C.envI ?? 0.9;
  // тікелей сәуле: көкжиек астына түскенде бәсеңдейді
  const vis = THREE.MathUtils.smoothstep(alt, -0.9, 1.2);
  sunL.intensity = (C.sunI ?? 7) * vis * THREE.MathUtils.clamp(0.35 + alt / 12, 0.35, 1);
  sunL.color.copy(sunColor(alt));
  // камера
  const e = k * k * (3 - 2 * k);
  camera.position.set(...C.cam.pos).addScaledVector(new THREE.Vector3(...C.cam.dolly), e);
  camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + 2.5);
  camera.lookAt(...C.cam.look);
  // көлеңке камерасы камераның алдында
  const fwd = new THREE.Vector3(...C.cam.look).sub(camera.position).setY(0).normalize();
  const ctr = camera.position.clone().addScaledVector(fwd, 520); ctr.y = heightAt(ctr.x, ctr.z);
  sunL.target.position.copy(ctr); sunL.position.copy(ctr).addScaledVector(sunDir, 5000);
  // аспан мен тұман түсі
  const dusk = THREE.MathUtils.clamp(1 - (alt + 4) / 10, 0, 1);
  scene.fog.color.setRGB(0.62 - 0.3 * dusk, 0.66 - 0.36 * dusk, 0.74 - 0.34 * dusk);
  hemi.intensity = (C.hemiI ?? 1.1) * (1 - 0.6 * dusk);
  const cc = sunColor(alt).multiplyScalar(THREE.MathUtils.lerp(0.35, 2.2, THREE.MathUtils.smoothstep(alt, -5, 3)));
  cloudMat.color.copy(cc); cloudMat.map.offset.set(t * 0.0006, t * 0.0002);
  if (seaNorm) seaNorm.offset.set(t * 0.012, t * 0.007);
  for (const m of cityWin) m.emissiveIntensity = 0.55;
  winMat.emissiveIntensity = 2.2 * THREE.MathUtils.smoothstep(dusk, 0.25, 0.75);
  // түтін
  for (const s of smoke) {
    const { p, k: ck, j } = s.userData; const ph = ((t * 0.12 + j / 9 + ck * 0.13) % 1);
    s.position.set(p.x + ph * 9 + Math.sin(ph * 6 + ck) * 1.2, p.y + ph * 22, p.z - ph * 4);
    const sz = 1.5 + ph * 9; s.scale.set(sz, sz, 1); 
  }
  renderer.render(scene, camera);
}
window.__ready = true;
window.renderAt = (t, dur) => { update(t, dur); return true; };
