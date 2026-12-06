import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { feature, mesh as topoMesh } from '/node_modules/topojson-client/src/index.js';

const W = 1080, H = 1920;
const TIM = await (await fetch('../timing.json')).json();
const WORDS = TIM.words;
const clean = s => s.toLowerCase().replace(/[«»,.?!—:;]/g, '');
function wt(prefix, after = 0) { const p = prefix.toLowerCase(); for (const w of WORDS) if (w.s >= after && clean(w.w).startsWith(p)) return w.s; console.warn('nf', prefix); return after; }

// ---------- utils ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const eout = t => 1 - Math.pow(1 - t, 3);
const pr = (t, a, b) => clamp((t - a) / (b - a));
const pe = (t, a, b) => eio(pr(t, a, b));
const po = (t, a, b) => eout(pr(t, a, b));
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ');
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.localClippingEnabled = true;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, W / H, 1, 30000);
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x3a3028, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun); scene.add(sun.target);
function setSun(pos, target, size, near = 1, far = 4000) { sun.position.copy(pos); sun.target.position.copy(target); const c = sun.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = near; c.far = far; c.updateProjectionMatrix(); }

// environment for reflections
function gradTex(stops, w = 4, h = 512) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const pmrem = new THREE.PMREMGenerator(renderer);
function makeEnv(top, mid, bot, sunCol = '#ffffff', clouds = 0) {
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(100, 32, 16);
  const tex = gradTex([[0, top], [0.48, mid], [0.52, bot], [1, bot]], 1024, 512);
  if (clouds) { const g = tex.image.getContext('2d'); const R = rng(17); for (let i = 0; i < 160; i++) { const x = R() * 1024, y = 60 + R() * 180, r = 20 + R() * 60; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${clouds * (.5 + R() * .5)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.8, r * .7, 0, 0, Math.PI * 2); g.fill(); } tex.needsUpdate = true; }
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })));
  const sm = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(sunCol).multiplyScalar(6) }));
  sm.position.set(50, 40, 60); s.add(sm);
  return pmrem.fromScene(s, 0.02).texture;
}
const ENV_DAY = makeEnv('#2f6fb8', '#bcd6ec', '#4b4f55', '#ffffff', .9);
const ENV_DARK = makeEnv('#0c1424', '#3a4a60', '#14161a', '#ffd2a0');
const ENV_NIGHT = makeEnv('#02040a', '#18243a', '#07080a', '#ffcf88');
const ENV_WINTER = makeEnv('#8a97a6', '#dfe6ee', '#cfd6de');

// ---------- textures ----------
function facadeTex({ base = ['#1d3550', '#6b93b5'], mull = '#8fa6ba', slab = '#2a3d52', cells = 8, px = 64, seed = 1, fins = false, emissive = false, lit = 0.5, litCols = ['#ffd59a', '#ffe7c0', '#fff2dd', '#cfe6ff'] } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = cells * px; const g = c.getContext('2d'); const R = rng(seed);
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    const x = i * px, y = j * px;
    if (emissive) {
      g.fillStyle = '#000'; g.fillRect(x, y, px, px);
      if (R() < lit) { g.fillStyle = litCols[Math.floor(R() * litCols.length)]; g.globalAlpha = 0.5 + R() * 0.5; g.fillRect(x + 4, y + 4, px - 8, px * 0.78 - 4); g.globalAlpha = 1; }
    } else {
      const gr = g.createLinearGradient(x, y, x + px, y + px); const k = R() * 0.12;
      gr.addColorStop(0, base[1]); gr.addColorStop(0.55 + k * .3, base[0]); gr.addColorStop(1, base[0]);
      g.fillStyle = gr; g.fillRect(x, y, px, px);
      g.fillStyle = 'rgba(255,255,255,' + (0.04 + R() * 0.08) + ')'; g.fillRect(x, y, px, px);
      g.fillStyle = mull; g.fillRect(x, y, 2, px); g.fillRect(x, y, px, 1);
      g.fillStyle = slab; g.fillRect(x, y + px * 0.88, px, px * 0.12);
      if (fins) { g.fillStyle = '#dfe7ee'; g.fillRect(x + px / 2 - 2, y, 4, px); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const TEX = {
  adp: facadeTex({ base: ['#1b4a74', '#8fc3ea'], mull: '#6f8ea8', slab: '#24496b', seed: 3 }),
  adpLit: facadeTex({ emissive: true, lit: 0.55, seed: 7 }),
  burj: facadeTex({ base: ['#2c3f52', '#a9bccb'], mull: '#e6edf2', slab: '#8d99a4', fins: true, seed: 5 }),
  burjLit: facadeTex({ emissive: true, lit: 0.4, seed: 9 }),
  city: facadeTex({ base: ['#3a3f46', '#8b939c'], mull: '#a8b0b8', slab: '#5c636b', seed: 11 }),
  cityLit: facadeTex({ emissive: true, lit: 0.35, seed: 13 }),
};

// ---------- geometry ----------
function superellipse(a, b, n = 4, N = 56) { const p = []; for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); p.push([a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)]); } return p; }
function rect(w, d, cx = 0, cz = 0, rot = 0) { const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]; const c = Math.cos(rot), s = Math.sin(rot); return pts.map(([x, z]) => [cx + x * c - z * s, cz + x * s + z * c]); }
function towerGeo(plan, Ht, { floorH = 3.9, taper = 1, drop = null, flat = false, cell = 1.7, cap = true, y0 = 0 } = {}) {
  const N = plan.length, rings = Math.max(1, Math.ceil(Ht / floorH)), pos = [], uv = [], idx = [];
  const per = [0]; for (let i = 1; i <= N; i++) { const a = plan[i - 1], b = plan[i % N]; per.push(per[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  for (let r = 0; r <= rings; r++) {
    const yy = Math.min(r * floorH, Ht), s = lerp(1, taper, yy / Ht);
    for (let i = 0; i <= N; i++) { const p = plan[i % N]; const d = drop ? drop(p[0], p[1]) : 0; const y = Math.min(yy, Ht - d); pos.push(p[0] * s, y + y0, p[1] * s); uv.push(per[i] / cell / 8, y / floorH / 8); }
  }
  for (let r = 0; r < rings; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  if (cap) {
    const base = pos.length / 3; const s = taper;
    for (let i = 0; i < N; i++) { const p = plan[i]; const d = drop ? drop(p[0], p[1]) : 0; pos.push(p[0] * s, Ht - d + y0, p[1] * s); uv.push(0.01, 0.01); }
    const tris = THREE.ShapeUtils.triangulateShape(plan.map(p => new THREE.Vector2(p[0], p[1])), []);
    tris.forEach(t => idx.push(base + t[0], base + t[1], base + t[2]));
  }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  if (flat) g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
function glassMat(tex, lit, { color = 0xffffff, metal = 0.55, rough = 0.18, env = 1.2 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, color, metalness: metal, roughness: rough, envMapIntensity: env, side: THREE.DoubleSide });
  if (lit) { m.emissiveMap = lit; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0; }
  return m;
}
const MAT = {
  adp: glassMat(TEX.adp, TEX.adpLit),
  burj: glassMat(TEX.burj, TEX.burjLit, { metal: 0.6, rough: 0.15 }),
  city: glassMat(TEX.city, TEX.cityLit, { metal: 0.2, rough: 0.6, env: 0.6 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x9a9b98, roughness: 0.9, metalness: 0 }),
  concreteD: new THREE.MeshStandardMaterial({ color: 0x77797a, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x8e99a3, roughness: 0.4, metalness: 0.8 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xf2b417, roughness: 0.55, metalness: 0.2 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x202428, roughness: 0.7 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xffc43a, emissive: 0xffa800, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.6 }),
  rebar: new THREE.LineBasicMaterial({ color: 0xc0683a }),
};
const SHARED_MATS = [MAT.adp, MAT.burj, MAT.city];

// ---------- buildings ----------
const MAIN_H = 310.8, MAIN_FH = (310.8 - 31) / 75;
const SHAFT_W = 38, SHAFT_D = 32, SHAFT_H = MAIN_H - 22 - 9; // shaft from podium roof to crown base (local y)
const mainPlan = rect(SHAFT_W, SHAFT_D);
function stoneTex(seed = 2, emissive = false) {
  const cells = 8, px = 64, c = document.createElement('canvas'); c.width = c.height = cells * px; const g = c.getContext('2d'); const R = rng(seed);
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) { const x = i * px, y = j * px;
    if (emissive) { g.fillStyle = '#000'; g.fillRect(x, y, px, px); if (R() < .5) { g.fillStyle = ['#ffd59a', '#ffe7c0', '#fff2dd'][Math.floor(R() * 3)]; g.fillRect(x + 14, y + 8, px - 28, px * .62); } }
    else { g.fillStyle = '#b9b2a3'; g.fillRect(x, y, px, px); g.fillStyle = 'rgba(0,0,0,' + (R() * .05) + ')'; g.fillRect(x, y, px, px); const gr = g.createLinearGradient(x, y, x, y + px); gr.addColorStop(0, '#5f86a8'); gr.addColorStop(1, '#1e3448'); g.fillStyle = gr; g.fillRect(x + 14, y + 8, px - 28, px * .62); g.fillStyle = '#d8d1c2'; g.fillRect(x, y + px - 6, px, 6); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
MAT.stone = new THREE.MeshStandardMaterial({ map: stoneTex(2), roughness: .7, metalness: .05, side: THREE.DoubleSide, emissiveMap: stoneTex(4, true), emissive: new THREE.Color(0xffffff), emissiveIntensity: 0 });
MAT.crown = new THREE.MeshStandardMaterial({ color: 0xf1e2c0, emissive: 0xc9a85a, emissiveIntensity: .25, roughness: .35, metalness: .4 });
MAT.band = new THREE.MeshStandardMaterial({ color: 0x2b333b, roughness: .5, metalness: .6 });
MAT.fin = new THREE.MeshStandardMaterial({ color: 0x59616a, roughness: .45, metalness: .7 });
function boxAt(w, h, d, x, y, z, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; return m; }
// main tower: slender rectangular glass shaft (local y=0 at podium roof), white-gold crown frame,
// two dark mechanical bands, corner fins; sits inside a ~20-storey glass base block
function makeMain(mat = MAT.adp) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(towerGeo(mainPlan, SHAFT_H, { flat: true, floorH: MAIN_FH }), mat); m.castShadow = m.receiveShadow = true; g.add(m);
  const extras = new THREE.Group(); g.add(extras);
  const W = SHAFT_W, D = SHAFT_D, Y = SHAFT_H;
  // crown: hollow frame
  extras.add(boxAt(W + 1.4, 9, 2.2, 0, Y, D / 2, MAT.crown), boxAt(W + 1.4, 9, 2.2, 0, Y, -D / 2, MAT.crown), boxAt(2.2, 9, D + 1.4, W / 2, Y, 0, MAT.crown), boxAt(2.2, 9, D + 1.4, -W / 2, Y, 0, MAT.crown));
  extras.add(boxAt(W - 3, 1.2, D - 3, 0, Y - .2, 0, MAT.band));
  // mechanical bands
  for (const by of [SHAFT_H * .52, SHAFT_H - 26]) extras.add(boxAt(W + .6, 7, D + .6, 0, by, 0, MAT.band));
  // corner fins (vertical)
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) extras.add(boxAt(1.4, SHAFT_H, 1.4, sx * (W / 2 + .3), 0, sz * (D / 2 + .3), MAT.fin));
  for (const sx of [-1, 1]) for (const k of [1, 2]) extras.add(boxAt(.7, SHAFT_H, .9, sx * (W / 2 - k * W / 6), 0, D / 2 + .4, MAT.fin));
  // base block (~20 storeys) around shaft
  const base = new THREE.Mesh(towerGeo(rect(64, 54, 0, 6), 66, { flat: true, floorH: MAIN_FH }), mat); base.castShadow = base.receiveShadow = true; g.add(base);
  const baseCap = boxAt(64.8, 3, 54.8, 0, 66, 6, MAT.band); base.add(baseCap);
  for (let k = 0; k < 9; k++) base.add(boxAt(.6, 66, 1, -32 + k * 8, 0, 33.3, MAT.fin));
  return { g, m, extras, base };
}
// layout read from photos (approximate, explanatory): two glass office towers to the east,
// beige stone hotel + 15-storey residential block to the west, low retail podium joining all
const ADP_TOWERS = [
  { key: 'off1', x: 70, z: 25, w: 56, d: 40, h: 100, mat: 'glass', notch: true },
  { key: 'off2', x: 10, z: -40, w: 40, d: 34, h: 80, mat: 'glass' },
  { key: 'hotel', x: -125, z: 25, w: 30, d: 62, h: 52, mat: 'stone' },
  { key: 'res', x: -120, z: -55, w: 52, d: 24, h: 56, mat: 'stone' },
];
function makeADP({ mat = MAT.adp, podium = true } = {}) {
  const root = new THREE.Group();
  const main = makeMain(mat); main.g.position.set(-55, 22, -30); root.add(main.g);
  const towers = { main: main.g };
  ADP_TOWERS.forEach((T, i) => {
    const gg = new THREE.Group(); const mm = T.mat === 'stone' ? MAT.stone : mat;
    const m = new THREE.Mesh(towerGeo(rect(T.w, T.d), T.h, { flat: true, floorH: T.mat === 'stone' ? 3.4 : 3.9, cell: T.mat === 'stone' ? 2.4 : 1.7 }), mm); m.castShadow = m.receiveShadow = true; gg.add(m);
    gg.add(boxAt(T.w + .8, 2.5, T.d + .8, 0, T.h, 0, T.mat === 'stone' ? MAT.crown : MAT.band));
    if (T.notch) { gg.add(boxAt(12, T.h + 8, 12, -T.w / 2 + 4, 0, -T.d / 2 + 4, mat)); for (let k = 0; k < 5; k++) gg.add(boxAt(.6, T.h + 8, .8, -T.w / 2 - 2.3 + k * 2, 0, -T.d / 2 - 2.3, MAT.fin)); }
    else for (let k = 0; k < 6; k++) gg.add(boxAt(.6, T.h, .8, -T.w / 2 + 3 + k * 1.6, 0, T.d / 2 + .4, MAT.fin));
    gg.position.set(T.x, 22, T.z); root.add(gg); towers[T.key] = gg;
  });
  let pod = null;
  if (podium) {
    pod = new THREE.Group();
    const plan = superellipse(140, 82, 7, 64);
    const pm = new THREE.Mesh(towerGeo(plan, 22, { floorH: 5.5, cell: 2.5 }), mat); pm.castShadow = pm.receiveShadow = true; pod.add(pm);
    const roof = new THREE.Mesh(towerGeo(superellipse(137, 79, 7, 64), 1.5, { floorH: 2 }), new THREE.MeshStandardMaterial({ color: 0xd9d6cf, roughness: .8 })); roof.position.y = 22; roof.receiveShadow = true; pod.add(roof);
    const green = new THREE.Mesh(new THREE.BoxGeometry(70, .6, 40), new THREE.MeshStandardMaterial({ color: 0x5f8f3a, roughness: 1 })); green.position.set(20, 23.8, 55); pod.add(green);
    root.add(pod);
  }
  return { root, towers, main, pod };
}
function makeBurj(mat = MAT.burj) {
  const geos = [];
  const tiers = 27, th = 585 / tiers;
  for (let k = 0; k < tiers; k++) {
    for (let j = 0; j < 3; j++) {
      const L = Math.max(6, 40 - 3.6 * Math.floor((k + j) / 3));
      const a = j * Math.PI * 2 / 3 + Math.PI / 2;
      const plan = rect(L, 17, Math.cos(a) * L / 2, Math.sin(a) * L / 2, a);
      const g = towerGeo(plan, th, { flat: true, floorH: 3.6, cell: 3.2, y0: k * th }); geos.push(g);
    }
  }
  geos.push(towerGeo(superellipse(11, 11, 2, 6), 620, { flat: true, floorH: 3.6 }));
  // upper spire segments
  for (let k = 0; k < 12; k++) { const r0 = lerp(9, 1.2, k / 12); const y0 = 600 + k * 19; geos.push(towerGeo(superellipse(r0, r0, 2, 8), 19.5, { flat: true, floorH: 3.6, y0 })); }
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.2, 600 + 12 * 19 - 828 < 0 ? 828 - 828 + 6 : 6, 6), MAT.steel); tip.position.y = 828 - 3; g.add(tip);
  return g;
}
function boxUV(w, h, d, x, z, cell = 3.4, fh = 3.6) {
  const g = new THREE.BoxGeometry(w, h, d); const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); const px = p.getX(i), py = p.getY(i) + h / 2, pz = p.getZ(i); if (ny > .5) uv.setXY(i, 0.01, 0.01); else uv.setXY(i, (nx > .5 ? pz : px) / cell / 8, py / fh / 8); }
  g.translate(x, h / 2, z); return g;
}
function makeCity({ seed = 1, size = 2600, n = 700, avoid = () => false, mat = MAT.city, hmax = 70 } = {}) {
  const R = rng(seed), geos = [];
  for (let i = 0; i < n; i++) {
    const x = (R() - .5) * size, z = (R() - .5) * size; if (avoid(x, z)) continue;
    const w = 14 + R() * 30, d = 14 + R() * 30, h = 8 + Math.pow(R(), 2.2) * hmax;
    geos.push(boxUV(w, h, d, x, z));
  }
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.receiveShadow = true; m.castShadow = true; return m;
}
function groundPlane(color, size = 20000, rough = 0.85) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; }

// ---------- overlay ----------
const OVL = document.getElementById('ovl'); const ovCache = {}; let ovUsed = new Set();
function ov(key, html, css = '') { let d = ovCache[key]; if (!d) { d = document.createElement('div'); d.className = 'ov'; d.style.cssText = css; OVL.appendChild(d); ovCache[key] = d; d._h = null; } if (d._h !== html) { d.innerHTML = html; d._h = html; } return d; }
function show(key, html, css, op = 1, tf = '') { const d = ov(key, html, css); d.style.display = op > 0.001 ? 'block' : 'none'; d.style.opacity = op; d.style.transform = tf; ovUsed.add(key); return d; }
const appear = (t, a, b = 1e9, dur = 0.35) => Math.min(po(t, a, a + dur), 1 - pr(t, b - dur, b));
const slideY = (t, a, px = 30) => `translateY(${(1 - po(t, a, a + .45)) * px}px)`;
function proj(v) { const p = v.clone().project(camera); return { x: (p.x * .5 + .5) * W, y: (-p.y * .5 + .5) * H, z: p.z }; }
function anchor(key, html, v, op, dx = 0, dy = 0, align = 'left') {
  const p = proj(v); const tx = align === 'left' ? '0' : align === 'right' ? '-100%' : '-50%';
  let x = p.x + dx; const d = ov(key, html, ''); d._anc = true; d.style.display = op > 0.001 && p.z < 1 ? 'block' : 'none';
  d.style.left = '0px'; d.style.top = '0px'; d.style.opacity = op; d.style.transform = `translate(${x}px,${p.y + dy}px) translate(${tx},-50%)`; ovUsed.add(key); return d;
}
const SUB = document.getElementById('sub');
function subtitles(t) {
  const ch = TIM.chunks.find(c => t >= c.s - 0.02 && t < c.e);
  if (!ch) { SUB.innerHTML = ''; SUB._k = -1; return; }
  let cur = -1; WORDS.forEach((w, i) => { if (t >= w.s - 0.03) cur = i; });
  const key = ch.first + ':' + cur; if (SUB._k === key) return; SUB._k = key;
  SUB.innerHTML = ch.lines.map(l => '<div class="ln">' + l.map(([w, i]) => `<span class="w${i === cur ? ' cur' : ''}">${w}</span>`).join(' ') + '</div>').join('');
}

// ---------- scene timing ----------
const S = TIM.S;
const CLIPS = TIM.clips;
const DUR = TIM.DUR;
const groups = {}; function grp(k) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[k] = g; return g; }

// ===== S1 HOOK =====
const g1 = grp('hook');
g1.add(groundPlane(0x0d1118, 20000, 0.5));
const gridH = new THREE.GridHelper(4000, 80, 0x2a3a50, 0x1a2433); gridH.position.y = 0.2; g1.add(gridH);
const burj1 = makeBurj(); burj1.position.set(190, 0, 0); g1.add(burj1);
const adp1 = makeADP(); adp1.root.position.set(-150, 0, 0); adp1.root.scale.setScalar(1); g1.add(adp1.root);
function ruler(h, color) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 2.2), new THREE.MeshBasicMaterial({ color })); m.position.y = 0.5; g.add(m); for (let y = 0; y <= h; y += 100) { const t = new THREE.Mesh(new THREE.BoxGeometry(14, 1.6, 1.6), new THREE.MeshBasicMaterial({ color })); t.position.y = y; g.add(t); } g.userData.bar = m; g.userData.h = h; return g; }
const rB = ruler(828, 0xcfe3f2); rB.position.set(260, 0, 0); g1.add(rB);
const rA = ruler(311, 0xffcf4a); rA.position.set(-245, 0, 30); g1.add(rA);
function setRuler(r, f) { const h = r.userData.h * f; r.userData.bar.scale.y = Math.max(0.01, h); r.userData.bar.position.y = h / 2; r.children.forEach((c, i) => { if (i > 0) c.visible = c.position.y <= h + 0.1; }); }

function upHook(t) {
  scene.environment = ENV_DAY; scene.background = BG.dark; scene.fog = null;
  hemi.intensity = 1.0; sun.intensity = 3.0; setSun(V3(900, 1400, 900), V3(0, 0, 0), 700, 10, 4000);
  const rb = pe(t, 0.2, 3.4), ra = pe(t, 0.5, 3.0);
  burj1.scale.y = Math.max(0.001, rb); adp1.root.scale.y = Math.max(0.001, ra);
  setRuler(rB, rb); setRuler(rA, ra);
  const ang = lerp(-0.18, 0.12, t / 8.6);
  const dist = lerp(1900, 1700, pe(t, 0, 8.6));
  camera.fov = 35; camera.position.set(Math.sin(ang) * dist, 200 + 40 * Math.sin(t * .2), Math.cos(ang) * dist); camera.lookAt(0, 330, 0);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  // labels at tops
  const a1 = appear(t, 0.8);
  anchor('h_bt', `<div class="lbl" style="border-color:#cfe3f2"><span class="silver">${fmt(828 * rb)} м</span><small>${Math.round(163 * rb)} қабат</small></div>`, V3(260, 828 * rb, 0), a1, -22, 30, 'right');
  anchor('h_at', `<div class="lbl"><span class="gold">${(310.8 * ra).toFixed(1).replace('.', ',')} м</span><small>${Math.round(75 * ra)} қабат</small></div>`, V3(-245, 311 * ra + 20, 30), a1, 0, -40, 'center');
  // cost cards bottom
  const c1 = appear(t, 1.6), cv = pe(t, 1.6, 4.2);
  show('h_ca', `<div class="card" style="width:400px;text-align:center"><div class="kick gold">Abu Dhabi Plaza</div><div class="mid">$${fmt(1.6e9 * cv)}</div><div class="sm" style="opacity:.75">Астана · 5 ғимарат</div></div>`, 'left:70px;top:350px', c1, slideY(t, 1.6));
  show('h_cb', `<div class="card" style="width:400px;text-align:center"><div class="kick silver">Бурдж-Халифа</div><div class="mid">$${fmt(1.5e9 * cv)}</div><div class="sm" style="opacity:.75">Дубай · 1 мұнара</div></div>`, 'left:560px;top:350px', c1, slideY(t, 1.6));
  const d1 = appear(t, wt('жүз') - 0.2);
  const pulse = 1 + 0.04 * Math.sin(t * 6) * d1;
  show('h_diff', `<div class="card" style="text-align:center;border-color:#ffcf4a;padding:22px 34px"><div class="kick gold">Айырмашылығы</div><div class="big gold" style="white-space:nowrap">$100 000 000</div></div>`, 'left:44%;top:560px', d1, `translateX(-50%) scale(${(0.85 + 0.15 * po(t, wt('жүз') - .2, wt('жүз') + .3)) * pulse})`);
  const q = appear(t, wt('неліктен') - .1);
  show('h_q', `<div class="big" style="font-size:92px;text-shadow:0 6px 30px #000">НЕЛІКТЕН?</div>`, 'left:44%;top:790px', q, `translateX(-50%) scale(${0.7 + 0.3 * po(t, wt('неліктен') - .1, wt('неліктен') + .3)})`);
}

// ===== S2 GEO =====
const g2 = grp('geo');
const globe = new THREE.Group(); g2.add(globe);
const g2b = grp('city');
let GLOBE_READY = (async () => {
  const topo = await (await fetch('/node_modules/world-atlas/countries-50m.json')).json();
  const land = feature(topo, topo.objects.countries);
  const c = document.createElement('canvas'); c.width = 4096; c.height = 2048; const g = c.getContext('2d');
  g.fillStyle = '#06142a'; g.fillRect(0, 0, 4096, 2048);
  const P = ([lo, la]) => [(lo + 180) / 360 * 4096, (90 - la) / 180 * 2048];
  function path(geom) { g.beginPath(); const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates; polys.forEach(poly => poly.forEach(ring => { ring.forEach((pt, i) => { const [x, y] = P(pt); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); })); }
  land.features.forEach(f => { path(f.geometry); g.fillStyle = f.id === '398' ? '#b8891c' : (f.id === '784' ? '#3d5a7a' : '#1d3049'); g.fill('evenodd'); });
  g.strokeStyle = '#4c79a3'; g.lineWidth = 1.6; land.features.forEach(f => { path(f.geometry); g.stroke(); });
  const kz = land.features.find(f => f.id === '398'); path(kz.geometry); g.strokeStyle = '#ffd25a'; g.lineWidth = 4; g.stroke();
  // graticule
  g.strokeStyle = 'rgba(120,170,220,.12)'; g.lineWidth = 1; for (let lo = -180; lo <= 180; lo += 15) { const [x] = P([lo, 0]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 2048); g.stroke(); } for (let la = -75; la <= 75; la += 15) { const [, y] = P([0, la]); g.beginPath(); g.moveTo(0, y); g.lineTo(4096, y); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const sph = new THREE.Mesh(new THREE.SphereGeometry(100, 128, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }));
  globe.add(sph);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(104, 64, 32), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 vN;void main(){float i=pow(0.75-dot(vN,vec3(0,0,1.)),3.);gl_FragColor=vec4(0.3,0.6,1.,1.)*i;}' }));
  globe.add(atm);
})();
function ll(lon, lat, r = 100) { const phi = (lon + 180) * Math.PI / 180, th = (90 - lat) * Math.PI / 180; return V3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th)); }
const DXB = [55.27, 25.2], AST = [71.43, 51.13];
const arcPts = []; for (let i = 0; i <= 100; i++) { const f = i / 100; const lo = lerp(DXB[0], AST[0], f), la = lerp(DXB[1], AST[1], f); arcPts.push(ll(lo, la, 100.5 + 9 * Math.sin(Math.PI * f))); }
const arcGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 200, 0.45, 8);
const arc = new THREE.Mesh(arcGeo, new THREE.MeshBasicMaterial({ color: 0xffd25a })); globe.add(arc);
function dot(lonlat, col) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 8), new THREE.MeshBasicMaterial({ color: col })); m.position.copy(ll(...lonlat, 100.6)); globe.add(m); return m; }
const dDXB = dot(DXB, 0xcfe3f2), dAST = dot(AST, 0xffd25a);
const starGeo = new THREE.BufferGeometry(); { const R = rng(4), a = []; for (let i = 0; i < 2500; i++) { const v = V3(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(3000 + R() * 2000); a.push(v.x, v.y, v.z); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false })); g2.add(stars);

// city map (schematic)
g2b.add(groundPlane(0x1a2029, 20000, 0.9));
const riverPts = [V3(-1600, 0, -700), V3(-800, 0, -420), V3(-200, 0, -300), V3(300, 0, -350), V3(650, 0, -120), V3(800, 0, 350), V3(1100, 0, 900), V3(1500, 0, 1300)];
const riverCurve = new THREE.CatmullRomCurve3(riverPts);
function ribbon(curve, w, y, mat) { const pos = [], idx = []; const N = 300; for (let i = 0; i <= N; i++) { const p = curve.getPoint(i / N), t = curve.getTangent(i / N); const n = V3(-t.z, 0, t.x).normalize().multiplyScalar(w / 2); pos.push(p.x + n.x, y, p.z + n.z, p.x - n.x, y, p.z - n.z); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; }
g2b.add(ribbon(riverCurve, 140, 0.6, new THREE.MeshStandardMaterial({ color: 0x1d5f95, roughness: 0.15, metalness: 0.4, emissive: 0x0b2a48, side: THREE.DoubleSide })));
const rSamples = riverCurve.getSpacedPoints(200);
const nearRiver = (x, z, d) => rSamples.some(p => Math.hypot(p.x - x, p.z - z) < d);
// Nurzhol boulevard axis: x from -900 to 300 along z=150
const LM = { baiterek: V3(-250, 0, 120), akorda: V3(330, 0, -150), khan: V3(-900, 0, 160), adp: V3(160, 0, 300) };
const boul = new THREE.Mesh(new THREE.PlaneGeometry(1150, 70), new THREE.MeshStandardMaterial({ color: 0x2d4a33, roughness: .9 })); boul.rotation.x = -Math.PI / 2; boul.position.set(-330, 0.4, 135); g2b.add(boul);
const city2 = makeCity({ seed: 21, size: 3400, n: 1400, hmax: 60, avoid: (x, z) => nearRiver(x, z, 110) || (Math.abs(z - 135) < 60 && x > -950 && x < 300) || Object.values(LM).some(p => Math.hypot(p.x - x, p.z - z) < 110) }); g2b.add(city2);
function makeBaiterek() { const g = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .4 }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 86, 6), w); c.position.set(Math.cos(a) * 5, 43, Math.sin(a) * 5); g.add(c); } const s = new THREE.Mesh(new THREE.SphereGeometry(11, 32, 16), MAT.gold); s.position.y = 92; g.add(s); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const c = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.2, 30, 5), w); c.position.set(Math.cos(a) * 9, 84, Math.sin(a) * 9); c.rotation.z = Math.cos(a) * .3; c.rotation.x = -Math.sin(a) * .3; g.add(c); } g.traverse(o => o.castShadow = true); return g; }
function makeAkorda() { const g = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ color: 0xece9e0, roughness: .6 }); const b = new THREE.Mesh(new THREE.BoxGeometry(110, 30, 60), w); b.position.y = 15; g.add(b); const d = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f7fd0, metalness: .6, roughness: .25 })); d.position.y = 38; g.add(d); const dr = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 8, 32), w); dr.position.y = 34; g.add(dr); const sp = new THREE.Mesh(new THREE.CylinderGeometry(.4, 1, 26, 6), MAT.gold); sp.position.y = 66; g.add(sp); g.traverse(o => o.castShadow = true); return g; }
function makeKhan() { const m = new THREE.Mesh(new THREE.ConeGeometry(95, 150, 3, 1), new THREE.MeshStandardMaterial({ color: 0xcfd6dc, roughness: .3, metalness: .3, transparent: true, opacity: .9 })); m.position.y = 75; m.castShadow = true; const g = new THREE.Group(); g.add(m); return g; }
const bai = makeBaiterek(); bai.position.copy(LM.baiterek); g2b.add(bai);
const ako = makeAkorda(); ako.position.copy(LM.akorda); ako.rotation.y = 0.5; g2b.add(ako);
const khan = makeKhan(); khan.position.copy(LM.khan); g2b.add(khan);
const adp2 = makeADP(); adp2.root.position.copy(LM.adp); adp2.root.rotation.y = 0.3; adp2.root.scale.setScalar(0.85); g2b.add(adp2.root);
const ring2 = new THREE.Mesh(new THREE.RingGeometry(150, 162, 96), new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, side: THREE.DoubleSide })); ring2.rotation.x = -Math.PI / 2; ring2.position.copy(LM.adp).setY(1.5); g2b.add(ring2);
const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); g2b.add(beam2);

function upGeo(t) {
  const split = 2.5;
  const crumbs = ['Қазақстан', 'Астана', 'Есілдің сол жағалауы', 'Сығанақ к., 60/5'];
  const step = t < 1.2 ? 0 : t < split ? 1 : t < 4.8 ? 2 : 3;
  show('g_crumb', `<div style="display:flex;flex-wrap:wrap;gap:12px 14px;justify-content:center;width:860px">${crumbs.map((c, i) => `<span class="chip ${i === step ? 'on' : i < step ? 'done' : ''}">${c}</span>`).join('')}</div>`, 'left:50%;top:345px', appear(t, 0.2), 'translateX(-50%)');
  if (t < split) {
    groups.geo.visible = true; groups.city.visible = false;
    scene.background = BG.space; scene.environment = ENV_DARK; scene.fog = null;
    hemi.intensity = 0.35; sun.intensity = 2.2; setSun(V3(300, 200, 400), V3(0, 0, 0), 150);
    const f = pe(t, 0.0, split);
    const look = ll(lerp(58, 70, f), lerp(30, 49, f), 100);
    const dist = lerp(330, 190, f);
    const dir = look.clone().normalize();
    camera.fov = 35; camera.position.copy(dir.clone().multiplyScalar(dist)).add(V3(0, -40 + 30 * f, 0)); camera.lookAt(look.clone().multiplyScalar(lerp(0.4, 0.85, f)));
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const af = pe(t, 0.3, 2.2); arc.geometry.setDrawRange(0, Math.floor(af * arcGeo.index.count / 6) * 6);
    const pul = 1 + 0.5 * Math.abs(Math.sin(t * 4)); dAST.scale.setScalar(pul); dDXB.scale.setScalar(1);
    anchor('g_dxb', `<div class="lbl" style="border-color:#cfe3f2">Дубай</div>`, ll(...DXB, 101), appear(t, 0.2, split), 24);
    anchor('g_ast', `<div class="lbl">Астана</div>`, ll(...AST, 101), appear(t, 1.6, split), 24);
  } else {
    groups.geo.visible = false; groups.city.visible = true;
    const lt = t - split, D = 6.08 - split;
    scene.background = BG.dusk; scene.environment = ENV_DAY; scene.fog = new THREE.Fog(0x8aa6c2, 1800, 5200);
    hemi.intensity = 0.8; sun.intensity = 2.6; setSun(V3(LM.adp.x + 700, 900, LM.adp.z + 500), LM.adp, 900, 10, 3000);
    const f = pe(lt, 0, D);
    const tgt = V3(lerp(-150, LM.adp.x, f), 0, lerp(0, LM.adp.z, f));
    camera.fov = 40; camera.position.set(tgt.x + lerp(200, 520, f), lerp(2600, 620, f), tgt.z + lerp(900, 980, f)); camera.lookAt(tgt);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const rp = (lt * 0.7) % 1; ring2.scale.setScalar(0.6 + rp * 0.6); ring2.material.opacity = 1 - rp;
    beam2.scale.set(1, 900, 1); beam2.position.copy(LM.adp).setY(450); beam2.material.opacity = 0.35 * appear(lt, 0.6);
    anchor('c_bai', `<div class="lbl" style="border-color:#fff">Бәйтерек</div>`, V3(LM.baiterek.x, 110, LM.baiterek.z), appear(lt, 0.3), 16);
    anchor('c_ako', `<div class="lbl" style="border-color:#2f7fd0">Ақорда</div>`, V3(LM.akorda.x, 70, LM.akorda.z), appear(lt, 0.5), 16);
    anchor('c_es', `<div class="lbl" style="border-color:#3fa0ff">Есіл өзені</div>`, riverCurve.getPoint(0.52), appear(lt, 0.7), 20);
    anchor('c_adp', `<div class="lbl" style="font-size:36px">Abu Dhabi Plaza<small>Aldar Properties · БАӘ</small></div>`, V3(LM.adp.x, 320, LM.adp.z), appear(lt, 1.0), 30, -30);
    show('c_note', `<span class="tag">Схема · масштаб шартты</span>`, 'left:90px;top:1270px', appear(lt, 0.4));
  }
}

// ===== S3 FOUNDATION =====
const g3 = grp('found');
const PW = 210, PD = 140, PDEP = 20;
{ const sh = new THREE.Shape([V3(-6000, -6000), V3(6000, -6000), V3(6000, 6000), V3(-6000, 6000)].map(v => new THREE.Vector2(v.x, v.y))); sh.holes.push(new THREE.Path([[-165, -125], [165, -125], [165, 125], [-165, 125]].map(([x, y]) => new THREE.Vector2(x, y)))); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: 0x8a8470, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; g3.add(m); }
const soilMats = [0x4b3a2a, 0x6d5136, 0x7d6648, 0x93805f].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
const SOIL_W = 330, SOIL_D = 250;
const soil = new THREE.Group(); g3.add(soil);
function sbox(w, h, d, x, y, z, m) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); soil.add(b); return b; }
// upper ring around pit (two layers), lower full block (two layers)
[[0, -3, soilMats[0]], [-3, -PDEP, soilMats[1]]].forEach(([y1, y2, m]) => { const h = y1 - y2, yc = (y1 + y2) / 2; sbox((SOIL_W - PW) / 2, h, SOIL_D, -(PW / 2 + (SOIL_W - PW) / 4), yc, 0, m); sbox((SOIL_W - PW) / 2, h, SOIL_D, (PW / 2 + (SOIL_W - PW) / 4), yc, 0, m); sbox(PW, h, (SOIL_D - PD) / 2, 0, yc, -(PD / 2 + (SOIL_D - PD) / 4), m); sbox(PW, h, (SOIL_D - PD) / 2, 0, yc, (PD / 2 + (SOIL_D - PD) / 4), m); });
sbox(SOIL_W, 18, SOIL_D, 0, -PDEP - 9, 0, soilMats[2]); sbox(SOIL_W, 22, SOIL_D, 0, -PDEP - 18 - 11, 0, soilMats[3]);
const soilEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(SOIL_W, 60, SOIL_D)), new THREE.LineBasicMaterial({ color: 0xd9c7a0, transparent: true, opacity: .5 })); soilEdges.position.y = -30; g3.add(soilEdges);
const fill = new THREE.Mesh(new THREE.BoxGeometry(PW, 1, PD), new THREE.MeshStandardMaterial({ color: 0x6d5136, roughness: 1 })); g3.add(fill);
const pitFloor = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 })); pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.y = -PDEP + 0.05; pitFloor.receiveShadow = true; g3.add(pitFloor);
const walls = new THREE.Group(); g3.add(walls);
[[PW, PD / 2, 0], [PW, -PD / 2, 0], [PD, PW / 2, 1], [PD, -PW / 2, 1]].forEach(([L, o, r]) => { const w = new THREE.Mesh(new THREE.BoxGeometry(L, 26, 1.2), MAT.concreteD); if (r) { w.rotation.y = Math.PI / 2; w.position.set(o, -13 + 0.5, 0); } else w.position.set(0, -13 + .5, o); w.castShadow = w.receiveShadow = true; walls.add(w); });
const water = new THREE.Mesh(new THREE.BoxGeometry(SOIL_W - 2, 0.6, SOIL_D - 2), new THREE.MeshStandardMaterial({ color: 0x2a8fff, transparent: true, opacity: .45, emissive: 0x0a3a80, depthWrite: false })); g3.add(water);
const wells = new THREE.Group(); g3.add(wells);
for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const w = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 52, 8), new THREE.MeshStandardMaterial({ color: 0x3fa9ff, emissive: 0x1060c0, emissiveIntensity: .6 })); w.position.set(Math.cos(a) * (PW / 2 + 14), -26, Math.sin(a) * (PD / 2 + 14)); wells.add(w); }
const NPX = 39, NPZ = 22, NP = NPX * NPZ; // 858
const piles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.75, 0.75, 26, 10), new THREE.MeshStandardMaterial({ color: 0xb7b9b6, roughness: .7 }), NP); piles.castShadow = true; g3.add(piles);
const pileXZ = []; for (let i = 0; i < NPX; i++) for (let j = 0; j < NPZ; j++) pileXZ.push([-PW / 2 + 5 + i * (PW - 10) / (NPX - 1), -PD / 2 + 5 + j * (PD - 10) / (NPZ - 1)]);
pileXZ.sort((a, b) => (b[1] - a[1]) * 1000 + (a[0] - b[0]) * 0 || a[0] - b[0]);
const rig = new THREE.Group(); { const mast = new THREE.Mesh(new THREE.BoxGeometry(1.6, 30, 1.6), MAT.yellow); mast.position.y = 15; rig.add(mast); const body = new THREE.Mesh(new THREE.BoxGeometry(8, 3.5, 5), MAT.yellow); body.position.set(-3, 1.8, 0); rig.add(body); const tr = new THREE.Mesh(new THREE.BoxGeometry(9, 1.6, 6.5), MAT.dark); tr.position.set(-3, .8, 0); rig.add(tr); rig.traverse(o => o.castShadow = true); } g3.add(rig);
function makeExcavator() { const g = new THREE.Group(); const tr = new THREE.Mesh(new THREE.BoxGeometry(7, 1.6, 5.5), MAT.dark); tr.position.y = .8; g.add(tr); const up = new THREE.Group(); up.position.y = 1.6; g.add(up); const body = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 4.6), MAT.yellow); body.position.set(-.5, 1.3, 0); up.add(body); const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.2), new THREE.MeshStandardMaterial({ color: 0x223040, metalness: .5, roughness: .2 })); cab.position.set(1.5, 3.4, 1.1); up.add(cab); const boom = new THREE.Group(); boom.position.set(2.4, 2.4, -.8); up.add(boom); const b1 = new THREE.Mesh(new THREE.BoxGeometry(7, .9, .9), MAT.yellow); b1.position.x = 3.5; boom.add(b1); const arm = new THREE.Group(); arm.position.x = 7; boom.add(arm); const b2 = new THREE.Mesh(new THREE.BoxGeometry(.8, 5, .8), MAT.yellow); b2.position.y = -2.5; arm.add(b2); const bk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.8), MAT.dark); bk.position.y = -5; arm.add(bk); g.userData = { up, boom, arm }; g.traverse(o => o.castShadow = true); return g; }
const excs = [makeExcavator(), makeExcavator(), makeExcavator()]; excs.forEach(e => { e.scale.setScalar(1.6); g3.add(e); });
const rebarGeo = (() => { const a = []; for (let x = -PW / 2; x <= PW / 2; x += 2.5) a.push(x, 0, -PD / 2, x, 0, PD / 2); for (let z = -PD / 2; z <= PD / 2; z += 2.5) a.push(-PW / 2, 0, z, PW / 2, 0, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g; })();
const rebar = new THREE.LineSegments(rebarGeo, MAT.rebar); rebar.position.y = -PDEP + 1.2; g3.add(rebar);
const rebar2 = rebar.clone(); rebar2.position.y = -PDEP + 2.6; g3.add(rebar2);
const slab = new THREE.Mesh(new THREE.BoxGeometry(PW, 3.2, PD), new THREE.MeshStandardMaterial({ color: 0xa5a7a6, roughness: .85, transparent: true })); slab.receiveShadow = true; g3.add(slab);
const pump = new THREE.Group(); { const tr = new THREE.Mesh(new THREE.BoxGeometry(12, 3.4, 3.4), new THREE.MeshStandardMaterial({ color: 0xe8e8e8 })); tr.position.y = 1.7; pump.add(tr); const boom = new THREE.Mesh(new THREE.BoxGeometry(46, .9, .9), MAT.yellow); boom.position.set(20, 16, 0); boom.rotation.z = -.32; pump.add(boom); const hose = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 12, 6), MAT.dark); hose.position.set(41, 4, 0); pump.add(hose); pump.traverse(o => o.castShadow = true); } pump.position.set(-PW / 2 - 16, 0, 30); g3.add(pump);
const STEPS3 = ['Геологиялық зерттеу', 'Жер қазу', 'Қабырғаны бекіту', 'Суды төмендету', 'Қада орнату', 'Арматура', 'Бетон құю'];
function upFound(t) {
  scene.background = BG.day; scene.environment = ENV_DAY; scene.fog = new THREE.Fog(0xb9cbe0, 700, 2600);
  hemi.intensity = .85; sun.intensity = 2.8; setSun(V3(260, 380, 220), V3(0, -20, 0), 260, 10, 1200);
  const dig = pe(t, 0.9, 3.6);
  const fh = PDEP * (1 - dig); fill.visible = fh > 0.05; fill.scale.y = Math.max(.01, fh); fill.position.y = -PDEP + fh / 2;
  walls.visible = t > 1.5; walls.children.forEach(w => { w.scale.y = po(t, 1.5, 2.6); });
  const wl = lerp(-4, -46, pe(t, 2.1, 3.8)); water.position.y = wl; wells.visible = t > 2.0; wells.children.forEach((w, i) => w.scale.y = po(t, 2.0 + i * .03, 2.6 + i * .03));
  // excavators on moving fill top
  excs.forEach((e, i) => { const y = Math.max(-PDEP, -PDEP + fh); e.visible = t > 0.6 && t < 4.4; e.position.set(-60 + i * 55, y, -25 + i * 22); e.rotation.y = i * 1.3 + .4; const { up, boom, arm } = e.userData; up.rotation.y = Math.sin(t * 1.6 + i) * .8; boom.rotation.z = -.25 + Math.sin(t * 2.2 + i) * .2; arm.rotation.z = -.4 + Math.sin(t * 2.2 + i + 1) * .5; });
  // piles
  const pf = pr(t, 3.9, 7.0); const n = Math.floor(pf * NP); const M = new THREE.Matrix4();
  for (let i = 0; i < NP; i++) { const [x, z] = pileXZ[i]; let y = -PDEP - 13; if (i >= n) y = 9999; else if (i > n - 25) y += (n - i) / 25 * 0 + (1 - (n - i) / 25) * 24; M.makeTranslation(x, y, z); piles.setMatrixAt(i, M); }
  piles.instanceMatrix.needsUpdate = true; piles.visible = t > 3.8;
  const last = pileXZ[Math.min(NP - 1, Math.max(0, n))]; rig.visible = t > 3.7 && t < 7.4; rig.position.set(last[0] + 2, -PDEP, last[1]);
  // survey rig in step 0
  if (t < 1.0) { rig.visible = true; rig.position.set(-40 + t * 30, 0, 10); }
  // rebar & slab
  const rb = pe(t, 7.0, 8.0); rebar.visible = rebar2.visible = rb > 0; rebar.geometry.setDrawRange(0, Math.floor(rb * rebarGeo.attributes.position.count / 2) * 2);
  const sl = pe(t, 8.0, 9.6); slab.visible = sl > 0; slab.material.opacity = 0.35 + .65 * sl; slab.scale.y = Math.max(.02, sl); slab.position.y = -PDEP + 1.6 * sl;
  pump.visible = t > 7.7;
  const ang = lerp(0.55, 0.85, t / 9.8);
  camera.fov = 42; const R = lerp(470, 380, pe(t, 0, 9.8)); camera.position.set(Math.sin(ang) * R, lerp(260, 170, pe(t, 0, 9.8)), Math.cos(ang) * R); camera.lookAt(0, -10, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const step = t < 0.95 ? 0 : t < 1.5 ? 1 : t < 2.1 ? 2 : t < 3.8 ? 3 : t < 7.0 ? 4 : t < 8.0 ? 5 : 6;
  show('f_step', `<div class="card" style="padding:14px 28px;text-align:center"><div class="kick" style="font-size:22px">Кезең ${step + 1} / 7</div><div class="mid gold">${STEPS3[step]}</div></div>`, 'left:50%;top:350px', appear(t, 0.1), 'translateX(-50%)');
  show('f_2011', `<div class="card" style="text-align:center"><div class="big gold">2011</div><div class="sm">құрылыс басталды</div></div>`, 'left:70px;top:540px', appear(t, 0.1, 3.9), slideY(t, 0.1));
  const pc = Math.round(NP * pf);
  show('f_piles', `<div class="card" style="text-align:center"><div class="big gold">${pc} қада</div><div class="sm">2014 жылғы есеп бойынша</div></div>`, 'left:70px;top:540px', appear(t, 4.0), slideY(t, 4.0));
  show('f_note', `<span class="tag">Түсіндірмелік 3D реконструкция · өлшемдер шартты</span>`, 'left:90px;top:1270px', appear(t, 0.3));
  anchor('f_w', `<div class="lbl" style="border-color:#3fa9ff;font-size:24px">Жерасты суы төмендетілді</div>`, V3(SOIL_W / 2, wl, SOIL_D / 2), appear(t, 2.3, 4.0), 14);
}

// ===== S4 UNDERGROUND =====
const g4 = grp('under');
const LVL = [-20, -15.2, -10.4, -5.6]; const LVLN = ['B4', 'B3', 'B2', 'B1'];
const UW = 200, UD = 130;
const ug = new THREE.Group(); g4.add(ug);
const soil4 = new THREE.Mesh(new THREE.BoxGeometry(UW + 40, 24, UD + 40), new THREE.MeshStandardMaterial({ color: 0x5d4631, transparent: true, opacity: .25, depthWrite: false, side: THREE.BackSide })); soil4.position.y = -12; g4.add(soil4);
const base4 = new THREE.Mesh(new THREE.BoxGeometry(UW, 3, UD), MAT.concreteD); base4.position.y = -21.5; base4.receiveShadow = true; g4.add(base4);
const slabs4 = [], cols4 = [], cars4 = [], ducts4 = [];
const colGeo = new THREE.BoxGeometry(1.1, 4.2, 1.1);
const slabMat4 = new THREE.MeshStandardMaterial({ color: 0xb4b6b4, roughness: .85 });
const floorMat4 = new THREE.MeshStandardMaterial({ color: 0x55595d, roughness: .8 });
const lineMat4 = new THREE.MeshBasicMaterial({ color: 0xf5f5f0 });
const carCols = [0xd9dde2, 0x1d1f22, 0x8a1c1c, 0x2f4f7a, 0x9da4ab, 0xe7e2d4, 0x3b3f44];
LVL.forEach((y, k) => {
  const g = new THREE.Group(); g.position.y = y; ug.add(g);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(UW, .5, UD), floorMat4); fl.position.y = .25; fl.receiveShadow = true; g.add(fl);
  for (let i = -9; i <= 9; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.25, 5), lineMat4); l.rotation.x = -Math.PI / 2; l.position.set(i * 2.8 * 3.5, .52, -20); g.add(l); const l2 = l.clone(); l2.position.z = 20; g.add(l2); }
  const cg = new THREE.InstancedMesh(colGeo, MAT.concrete, 9 * 6); let ci = 0; const M = new THREE.Matrix4(); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { M.makeTranslation(-UW / 2 + 12 + i * (UW - 24) / 8, 2.6, -UD / 2 + 10 + j * (UD - 20) / 5); cg.setMatrixAt(ci++, M); } cg.castShadow = true; g.add(cg);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(UW, .6, UD), slabMat4); ceil.position.y = 4.5; ceil.castShadow = ceil.receiveShadow = true; g.add(ceil);
  const duct = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, UW - 10, 10), MAT.steel); duct.rotation.z = Math.PI / 2; duct.position.set(0, 3.7, 6); g.add(duct); const duct2 = duct.clone(); duct2.position.z = -30; g.add(duct2);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(30, .5, 8), slabMat4); ramp.position.set(UW / 2 - 20, 2.4, UD / 2 - 8); ramp.rotation.z = Math.atan2(4.8, 30); g.add(ramp);
  // parked cars
  const R = rng(30 + k), cars = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1.5, 4.5), new THREE.MeshStandardMaterial({ roughness: .35, metalness: .6 }), 120); let n = 0;
  for (const zr of [-26, -14, 14, 26]) for (let i = 0; i < 30 && n < 120; i++) { if (R() < .2) continue; M.makeTranslation(-UW / 2 + 8 + i * 6.2, 1.25, zr); cars.setMatrixAt(n, M); cars.setColorAt(n, new THREE.Color(carCols[Math.floor(R() * carCols.length)])); n++; }
  cars.count = n; cars.castShadow = true; g.add(cars);
  const mv = new THREE.Group(); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.5, 2), new THREE.MeshStandardMaterial({ color: carCols[(i + k) % 7], metalness: .6, roughness: .3 })); c.position.y = 1.25; const lt = new THREE.Mesh(new THREE.BoxGeometry(.2, .4, 1.6), new THREE.MeshBasicMaterial({ color: 0xfff6d0 })); lt.position.set(2.3, .1, 0); c.add(lt); mv.add(c); } g.add(mv);
  slabs4.push({ g, ceil, cg, cars, mv });
});
function upUnder(t) {
  scene.background = BG.dark; scene.environment = ENV_DARK; scene.fog = null;
  scene.environment = ENV_DAY; hemi.intensity = 1.6; sun.intensity = 2.0; setSun(V3(160, 60, 200), V3(0, -12, 0), 160, 10, 700);
  slabs4.forEach((s, k) => { const a = 0.15 + k * 0.85; const f = po(t, a, a + .7); s.g.visible = f > 0; s.g.position.y = LVL[k] - (1 - f) * 18; s.g.scale.setScalar(lerp(.92, 1, f)); s.mv.children.forEach((c, i) => { const ph = (t * 0.18 + i / 3 + k * .1) % 1; c.position.set(-UW / 2 + ph * UW, 1.25, (i % 2 ? 1 : -1) * 4 + 0); c.visible = f > .9; }); });
  const f = pe(t, 0, 5.9);
  camera.fov = 50; camera.position.set(lerp(78, 52, f), lerp(-5, -11, f), lerp(128, 106, f)); camera.lookAt(lerp(0, -15, f), -12, lerp(10, 0, f)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  LVL.forEach((y, k) => { const a = 0.15 + k * 0.85; anchor('u_' + k, `<div class="lbl" style="font-size:34px;padding:6px 16px">${LVLN[k]}</div>`, V3(UW / 2, y + 2.3, UD / 2), appear(t, a + .4), 16); });
  show('u_s1', `<div class="card" style="text-align:center;width:420px"><div class="big gold">4</div><div class="sm">жерасты деңгейі</div></div>`, 'left:70px;top:350px', appear(t, 0.3), slideY(t, .3));
  show('u_s2', `<div class="card" style="text-align:center;width:420px"><div class="big gold">4 000+</div><div class="sm">автотұрақ орны</div></div>`, 'left:540px;top:350px', appear(t, wt('төрт', S.under[0] + 2) - S.under[0] - .2), slideY(t, wt('төрт', S.under[0] + 2) - S.under[0] - .2));
  show('u_note', `<span class="tag">Түсіндірмелік 3D реконструкция</span>`, 'left:90px;top:1270px', appear(t, 0.3));
}

// ===== S5 RISE =====
const g5 = grp('rise');
g5.add(groundPlane(0x77756c, 20000, 1));
const site5 = new THREE.Group(); g5.add(site5);
const adp5 = makeADP(); site5.add(adp5.root);
const M5 = adp5.main; // main group (pos -55,22,-30)
const clipGlass = new THREE.Plane(V3(0, -1, 0), 0); const clipCore = new THREE.Plane(V3(0, -1, 0), 0);
const mat5 = MAT.adp.clone(); mat5.clippingPlanes = [clipGlass]; M5.m.material = mat5;
const coreMat = MAT.concrete.clone(); coreMat.clippingPlanes = [clipCore];
const core5 = new THREE.Mesh(towerGeo(rect(16, 12), SHAFT_H - 4, { flat: true }), coreMat); core5.castShadow = true; M5.g.add(core5);
const slabGeo5 = []; const slabs5 = new THREE.Group(); M5.g.add(slabs5);
const slabMat5 = new THREE.MeshStandardMaterial({ color: 0xc7c8c6, roughness: .8 });
for (let k = 0; k < 75; k++) { const y = k * MAIN_FH; const g = new THREE.Mesh(towerGeo(rect(SHAFT_W + .4, SHAFT_D + .4), .45, { floorH: 1, flat: true }), slabMat5); g.position.y = y + MAIN_FH - .45; g.castShadow = true; slabs5.add(g); }
const colPos5 = [[-17.5, -14.5], [-6, -14.5], [6, -14.5], [17.5, -14.5], [-17.5, 14.5], [-6, 14.5], [6, 14.5], [17.5, 14.5], [-17.5, -5], [-17.5, 5], [17.5, -5], [17.5, 5], [-11, 0], [11, 0]];
const cols5 = new THREE.InstancedMesh(new THREE.BoxGeometry(.9, MAIN_FH, .9), MAT.concrete, 75 * 14); { const M = new THREE.Matrix4(); let i = 0; for (let k = 0; k < 75; k++) { const s = 1; colPos5.forEach(p => { M.makeTranslation(p[0] * s, k * MAIN_FH + MAIN_FH / 2, p[1] * s); cols5.setMatrixAt(i++, M); }); } } cols5.castShadow = true; M5.g.add(cols5);
function makeCrane() { const g = new THREE.Group(); const mast = new THREE.Mesh(new THREE.BoxGeometry(2, 40, 2), MAT.yellow); mast.position.y = 20; g.add(mast); const top = new THREE.Group(); top.position.y = 40; g.add(top); const jib = new THREE.Mesh(new THREE.BoxGeometry(60, 1.6, 1.6), MAT.yellow); jib.position.x = 22; top.add(jib); const cj = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 3), MAT.concreteD); cj.position.x = -10; top.add(cj); const cab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 2.5), new THREE.MeshStandardMaterial({ color: 0x223040 })); cab.position.set(2, -1.5, 1.8); top.add(cab); const pk = new THREE.Mesh(new THREE.ConeGeometry(1.2, 8, 4), MAT.yellow); pk.position.y = 4; top.add(pk); const hook = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 20, 4), MAT.dark); hook.position.set(40, -10, 0); top.add(hook); const load = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 1), MAT.steel); load.position.set(40, -20, 0); top.add(load); g.userData.top = top; g.traverse(o => o.castShadow = true); return g; }
const crane5 = makeCrane(); M5.g.add(crane5);
const crane5b = makeCrane(); crane5b.scale.setScalar(.8); site5.add(crane5b);
const ruler5 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 1.6), new THREE.MeshBasicMaterial({ color: 0xffcf4a })); g5.add(ruler5);
function upRise(t) {
  scene.background = BG.day; scene.environment = ENV_DAY; scene.fog = new THREE.Fog(0xb9cbe0, 900, 4000);
  hemi.intensity = .85; sun.intensity = 2.8; setSun(V3(-55 + 300, 600, -30 + 260), V3(-55, 150, -30), 380, 10, 1600);
  const fp = pr(t, 0.4, 8.2); const fl = fp * 75; const nf = Math.floor(fl);
  const topY = Math.min(MAIN_H, fl * MAIN_FH + (nf >= 75 ? MAIN_H - 75 * MAIN_FH : 0));
  slabs5.children.forEach((s, k) => s.visible = k < nf); cols5.count = Math.min(75, nf) * 14;
  clipCore.constant = 22 + Math.min(MAIN_H - 20, fl * MAIN_FH + 10);
  const gl = Math.max(0, fl * MAIN_FH - 22); clipGlass.constant = 22 + (fp >= 1 ? MAIN_H + 50 : gl) * (1);
  M5.extras.visible = fp >= 1; M5.base.scale.y = Math.max(.001, pe(t, 7.4, 9.4));
  crane5.position.set(10, Math.min(fl * MAIN_FH, SHAFT_H - 4), 6); crane5.userData.top.rotation.y = t * .5; crane5.visible = fp < 1 || t < 9;
  crane5b.position.set(40, 22, 40); crane5b.userData.top.rotation.y = -t * .4 + 1;
  // other towers rise after
  const ot = pe(t, 7.6, 10.0);
  ['off1', 'off2', 'hotel', 'res'].forEach((k, i) => { const f = pe(t, 7.6 + i * .25, 9.8 + i * .2); adp5.towers[k].scale.y = Math.max(.001, f); adp5.towers[k].visible = f > .002; });
  adp5.pod.scale.y = Math.max(.001, pe(t, 0, .6));
  ruler5.scale.y = Math.max(.1, topY); ruler5.position.set(-55 + 36, 22 + topY / 2, -30 + 10);
  const camT = pe(t, 0, 8.4), camO = pe(t, 8.2, 11.4);
  const ty = lerp(40, MAIN_H * .55, camT) ;
  const ang = lerp(0.9, 1.6, t / 11.4);
  const R = lerp(200, 380, camT) + 380 * camO;
  camera.fov = 45; camera.position.set(-55 + Math.cos(ang) * R, lerp(30, 140, camT) + 60 * camO + Math.max(0, topY - 60) * .8 * (1 - camO), -30 + Math.sin(ang) * R);
  camera.lookAt(-55 + 40 * camO, 22 + Math.min(ty, topY * .7 + 20) * (1 - camO) + 160 * camO, -30 + 30 * camO); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  show('r_fl', `<div class="card" style="text-align:center;width:360px"><div class="kick">Қабат</div><div class="big gold">${Math.max(1, Math.min(75, Math.ceil(fl)))}</div></div>`, 'left:70px;top:350px', appear(t, 0.3), slideY(t, .3));
  show('r_h', `<div class="card" style="text-align:center;width:420px"><div class="kick">Биіктігі</div><div class="big gold">${(310.8 * Math.min(1, fl / 75)).toFixed(1).replace('.', ',')} м</div></div>`, 'left:470px;top:350px', appear(t, 0.3), slideY(t, .3));
  show('r_mat', `<span class="tag">Темірбетон өзек · болат-бетон бағандар</span>`, 'left:90px;top:1270px', appear(t, 0.6, 8.4));
  show('r_4', `<div class="card" style="text-align:center"><div class="mid">+ тағы <span class="gold">4 ғимарат</span></div></div>`, 'left:50%;top:560px', appear(t, wt('тағы', S.rise[0] + 6) - S.rise[0] - .2), 'translateX(-50%) ' + slideY(t, wt('тағы', S.rise[0] + 6) - S.rise[0] - .2));
}

// ===== S6 WIND =====
const g6 = grp('wind');
const ground6 = groundPlane(0x6f7a5a, 20000, 1); g6.add(ground6);
const adp6 = makeADP(); g6.add(adp6.root);
const mat6 = MAT.adp.clone(); mat6.transparent = true; const clip6 = new THREE.Plane(V3(0, 1, 0), 0); const mat6b = MAT.adp.clone(); mat6b.clippingPlanes = [new THREE.Plane(V3(0, -1, 0), 0)];
adp6.main.m.material = mat6;
const glassUp = new THREE.Mesh(adp6.main.m.geometry, mat6b); adp6.main.g.add(glassUp);
const core6 = new THREE.Mesh(core5.geometry, MAT.concrete); adp6.main.g.add(core6);
const slabs6 = slabs5.clone(); adp6.main.g.add(slabs6); const cols6 = new THREE.InstancedMesh(cols5.geometry, MAT.concrete, cols5.count); for (let i = 0; i < 75 * 14; i++) { const m = new THREE.Matrix4(); cols5.getMatrixAt(i, m); cols6.setMatrixAt(i, m); } cols6.count = 75 * 14; adp6.main.g.add(cols6);
const NW = 2600; const windGeo = new THREE.BufferGeometry(); const windBase = new Float32Array(NW * 3); { const R = rng(8); for (let i = 0; i < NW; i++) { windBase[i * 3] = R(); windBase[i * 3 + 1] = 30 + R() * 300; windBase[i * 3 + 2] = (R() - .5) * 240; } }
windGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NW * 3), 3));
const wind = new THREE.Points(windGeo, new THREE.PointsMaterial({ color: 0x5fd0ff, size: 5, sizeAttenuation: false, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); g6.add(wind);
const NS = 3000; const snowGeo = new THREE.BufferGeometry(); const snowBase = new Float32Array(NS * 3); { const R = rng(9); for (let i = 0; i < NS; i++) { snowBase[i * 3] = (R() - .5) * 700; snowBase[i * 3 + 1] = R() * 500; snowBase[i * 3 + 2] = (R() - .5) * 700; } }
snowGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3), 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 4, sizeAttenuation: false, transparent: true, opacity: .9, depthWrite: false })); g6.add(snow);
const arrows6 = new THREE.Group(); g6.add(arrows6);
function arrow(len, col, w = 2.2) { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: col, transparent: true }); const sh = new THREE.Mesh(new THREE.CylinderGeometry(w, w, len, 10), m); sh.position.y = len / 2; g.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(w * 2.6, w * 6, 12), m); hd.position.y = len + w * 3; g.add(hd); g.userData.m = m; return g; }
const windArrows = [80, 160, 240].map(y => { const a = arrow(55, 0xff4b3a); a.rotation.z = -Math.PI / 2; a.position.set(-55 - 110, 22 + y, -30); arrows6.add(a); return a; });
const loadArrows = [0, 1, 2, 3].map(i => { const a = arrow(50, 0xffd23a, 2); a.rotation.z = Math.PI; a.position.set(-55 + (i % 2 ? 6 : -6), 0, -30 + (i < 2 ? 4 : -4)); arrows6.add(a); return a; });
const snowGround = groundPlane(0xe9eef3, 20000, .9); snowGround.position.y = .3; g6.add(snowGround);
const MATW = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: .9 });
function upWind(t) {
  const winter = pe(t, 2.6, 3.6);
  scene.background = winter > .5 ? BG.winter : BG.day; scene.environment = winter > .5 ? ENV_WINTER : ENV_DAY;
  scene.fog = new THREE.Fog(winter > .5 ? 0xc7d0da : 0xb9cbe0, winter > .5 ? 300 : 900, winter > .5 ? 1800 : 4000);
  hemi.intensity = lerp(.85, 1.1, winter); sun.intensity = lerp(2.8, 1.0, winter); setSun(V3(-55 + 300, 600, -30 + 260), V3(-55, 150, -30), 380, 10, 1600);
  snowGround.visible = winter > 0; snowGround.material.transparent = true; snowGround.material.opacity = winter;
  // glass: transparent x-ray until panels re-installed from bottom
  const xr = appear(t, 0.0, 9) ; const inst = pe(t, 4.3, 7.2);
  mat6.opacity = 0.16; mat6.depthWrite = false;
  const cut = 22 + inst * (MAIN_H + 10); mat6b.clippingPlanes[0].constant = cut; // glass solid below cut
  glassUp.visible = inst > 0;
  // wind particles
  const p = windGeo.attributes.position.array; const cx = -55, cz = -30, Rr = 34;
  for (let i = 0; i < NW; i++) { const u = (windBase[i * 3] + t * 0.22) % 1; const x = lerp(-420, 320, u); const y = windBase[i * 3 + 1]; let z = windBase[i * 3 + 2]; const dx = x - cx, dz = z - cz; const r2 = dx * dx + dz * dz; const k = Rr * Rr * 1.6 / (r2 + 80); z = z + Math.sign(dz || 1) * k * 14 * Math.exp(-Math.max(0, -dx) / 260); p[i * 3] = x; p[i * 3 + 1] = y + Math.sin(u * 20 + i) * 2; p[i * 3 + 2] = z; }
  windGeo.attributes.position.needsUpdate = true; wind.material.opacity = .85 * appear(t, 0.2, 7.4);
  const s = snowGeo.attributes.position.array; for (let i = 0; i < NS; i++) { s[i * 3] = snowBase[i * 3] - 55 + ((t * 40 + snowBase[i * 3 + 1]) % 80) * .8; s[i * 3 + 1] = (snowBase[i * 3 + 1] - t * 60 % 500 + 500) % 500; s[i * 3 + 2] = snowBase[i * 3 + 2] - 30; }
  snowGeo.attributes.position.needsUpdate = true; snow.visible = winter > .3; snow.material.opacity = .9 * winter;
  windArrows.forEach((a, i) => { const f = po(t, 0.6 + i * .2, 1.2 + i * .2); a.scale.setScalar(Math.max(.01, f)); a.position.x = -55 - 120 + Math.sin(t * 5 + i) * 3; a.userData.m.opacity = appear(t, .6, 4.6); });
  loadArrows.forEach((a, i) => { const ph = ((t - 1.6) * .6 + i * .25) % 1; a.position.y = 22 + 300 * (1 - ph); a.visible = t > 1.6 && t < 4.6; a.userData.m.opacity = Math.sin(ph * Math.PI); });
  const f = pe(t, 0, 7.4); const ang = lerp(1.25, 1.95, f), R = lerp(520, 600, f);
  camera.fov = 45; camera.position.set(-55 + Math.cos(ang) * R, lerp(150, 210, f), -30 + Math.sin(ang) * R); camera.lookAt(-55, 165, -30); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  anchor('w_l1', `<div class="lbl" style="border-color:#ff4b3a">Жел жүктемесі</div>`, V3(-55 - 170, 22 + 240, -30), appear(t, 0.8, 4.4), 0, -50, 'center');
  anchor('w_l2', `<div class="lbl" style="border-color:#ffd23a">Күш іргетасқа беріледі</div>`, V3(-55, 40, -30), appear(t, 1.8, 4.4), 40, 40);
  show('w_season', `<div class="card" style="text-align:center"><div class="mid">${winter > .5 ? '❄ Қыс · боран · аяз' : '☀ Жаз · күн · жел'}</div></div>`, 'left:50%;top:350px', appear(t, 0.2), 'translateX(-50%)');
  show('w_bim', `<div class="card" style="text-align:center;border-color:#6fd0ff"><div class="mid blue">BIM</div><div class="sm">цифрлық 3D модель</div></div>`, 'left:70px;top:520px', appear(t, wt('күрделі', S.wind[0]) - S.wind[0] - .2), slideY(t, wt('күрделі', S.wind[0]) - S.wind[0] - .2));
  show('w_glass', `<span class="tag">Шыны қасбет панельдері орнатылуда</span>`, 'left:90px;top:1270px', appear(t, 4.4));
}

// ===== S7 INSIDE =====
const g7 = grp('inside');
g7.add(groundPlane(0x0e131b, 20000, .6));
const grid7 = new THREE.GridHelper(3000, 60, 0x2a3a50, 0x1a2433); grid7.position.y = .2; g7.add(grid7);
const adp7 = makeADP(); g7.add(adp7.root);
const mat7 = MAT.adp.clone(); mat7.transparent = true; mat7.opacity = 1;
const stone7 = MAT.stone.clone(); stone7.transparent = true; adp7.root.traverse(o => { if (o.isMesh && o.material === MAT.adp) o.material = mat7; if (o.isMesh && o.material === MAT.stone) o.material = stone7; });
const FUNCS = {
  main: { col: 0x4fd18b, label: 'Тұрғын апартаменттер', sub: 'Негізгі мұнара · 75 қабат', word: 'тұрғын' },
  off1: { col: 0x4fa3ff, label: 'А санатты кеңсе', sub: '1-кеңсе мұнарасы', word: 'кеңселер' },
  off2: { col: 0x4fa3ff, label: 'А санатты кеңсе', sub: '2-кеңсе мұнарасы', word: 'кеңселер' },
  hotel: { col: 0xffcf4a, label: 'Sheraton қонақүйі', sub: '190 бөлме + 100 сервистік апартамент', word: 'шератон' },
  res: { col: 0x9be27a, label: '15 қабатты тұрғын үй', sub: '568 апартамент (жоба бойынша)', word: 'апартамент' },
};
const inner7 = {};
Object.entries(FUNCS).forEach(([k, F]) => { const tw = adp7.towers[k]; const src = tw.children[0]; const m = new THREE.Mesh(src.geometry, new THREE.MeshStandardMaterial({ color: F.col, emissive: F.col, emissiveIntensity: .55, transparent: true, opacity: .0, roughness: .5 })); m.scale.set(.86, .99, .86); tw.add(m); inner7[k] = m; });
const podIn = new THREE.Mesh(adp7.pod.children[0].geometry, new THREE.MeshStandardMaterial({ color: 0xff8a3d, emissive: 0xff7a20, emissiveIntensity: .5, transparent: true, opacity: 0 })); podIn.scale.set(.97, .95, .97); adp7.pod.add(podIn);
const under7 = new THREE.Group(); g7.add(under7);
for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(towerGeo(superellipse(120, 74, 5, 48), 3.6, { floorH: 4 }), new THREE.MeshStandardMaterial({ color: 0x8c96a3, emissive: 0x4a5a70, emissiveIntensity: .4, transparent: true, opacity: .85 })); s.position.y = -5 - k * 5; under7.add(s); }
function upInside(t) {
  scene.background = BG.dark; scene.environment = ENV_DAY; scene.fog = null;
  hemi.intensity = .9; sun.intensity = 2.6; setSun(V3(400, 600, 400), V3(0, 80, 0), 420, 10, 1800);
  const ex = pe(t, 0.2, 2.0);
  const base = { main: V3(-55, 22, -30) }; ADP_TOWERS.forEach(T => base[T.key] = V3(T.x, 22, T.z));
  Object.entries(base).forEach(([k, p]) => { const d = V3(p.x, 0, p.z).normalize(); adp7.towers[k].position.set(p.x + d.x * 70 * ex, p.y + 40 * ex, p.z + d.z * 70 * ex); });
  adp7.pod.position.y = 12 * ex; under7.position.y = -24 * ex; under7.visible = true;
  mat7.opacity = lerp(1, .22, pe(t, 1.0, 2.2)); mat7.depthWrite = mat7.opacity > .9; stone7.opacity = mat7.opacity; stone7.depthWrite = mat7.depthWrite;
  Object.entries(FUNCS).forEach(([k, F]) => { const ws = wt(F.word, S.inside[0]) - .3 - S.inside[0]; inner7[k].material.opacity = .85 * po(t, ws, ws + .5); });
  podIn.material.opacity = .85 * po(t, wt('сауда', S.inside[0]) - S.inside[0] - .3, wt('сауда', S.inside[0]) - S.inside[0] + .2);
  const f = pe(t, 0, 11.1); const ang = lerp(.6, 1.35, f); const R = lerp(1150, 1040, f);
  camera.fov = 40; camera.position.set(Math.cos(ang) * R, lerp(300, 220, f), Math.sin(ang) * R); camera.lookAt(-10, 150, 0); camera.setViewOffset(W, H, -190, 0, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  show('i_big', `<div class="card" style="text-align:center;padding:20px 36px"><div class="big gold">500 000 м²</div><div class="sm">жалпы құрылыс ауданы</div></div>`, 'left:50%;top:345px', appear(t, 0.1), 'translateX(-50%) ' + slideY(t, .1));
  const items = [['main', '#4fd18b', 'Тұрғын апартаменттер', 'негізгі мұнара · 75 қабат', wt('тұрғын', S.inside[0])], ['off1', '#4fa3ff', 'А санатты 2 кеңсе мұнарасы', '', wt('кеңселер', S.inside[0])], ['pod', '#ff8a3d', 'Сауда орталығы · 26 600 м²', 'мейрамханалар, дәмханалар', wt('сауда', S.inside[0])], ['hotel', '#ffcf4a', 'Sheraton қонақүйі', '190 бөлме + 100 сервистік апартамент', wt('шератон', S.inside[0])], ['res', '#9be27a', '15 қабатты тұрғын үй', 'жоба бойынша 568 апартамент', wt('апартамент', S.inside[0])], ['und', '#8c96a3', '4 деңгейлі жерасты тұрағы', '4 000+ орын', wt('апартамент', S.inside[0]) + .5]];
  items.forEach(([k, c, l, sub, ws], i) => { const a = ws - S.inside[0] - .25; show('i_' + k, `<div class="lbl" style="border-color:${c};font-size:28px"><span style="color:${c}">●</span> ${l}${sub ? `<small>${sub}</small>` : ''}</div>`, `left:70px;top:${530 + i * 98}px`, appear(t, a), `translateX(${(1 - po(t, a, a + .4)) * -40}px)`); });
  const cc = appear(t, wt('қала', S.inside[0] + 8) - S.inside[0] - .2);
  show('i_city', `<div class="card" style="text-align:center;border-color:#ffcf4a"><div class="mid gold">«Қала ішіндегі қала»</div></div>`, 'left:50%;top:1140px', cc, 'translateX(-50%) ' + slideY(t, wt('қала', S.inside[0] + 8) - S.inside[0] - .2));
  show('i_note', `<span class="tag">Түсіндірмелік 3D реконструкция · функциялар схемалық</span>`, 'left:90px;top:1270px', appear(t, 0.5));
}

// ===== S8 COMPARE =====
const g8 = grp('comp');
g8.add(groundPlane(0x0d1118, 20000, .5));
const grid8 = new THREE.GridHelper(4000, 80, 0x2a3a50, 0x1a2433); grid8.position.y = .2; g8.add(grid8);
const burj8 = makeBurj(); burj8.position.set(190, 0, 0); g8.add(burj8);
const adp8 = makeADP(); adp8.root.position.set(-150, 0, 0); g8.add(adp8.root);
const glow8 = new THREE.MeshStandardMaterial({ color: 0xffcf4a, emissive: 0xffb000, emissiveIntensity: .9, transparent: true, opacity: .0, depthWrite: false });
const hl8 = {}; Object.entries(adp8.towers).forEach(([k, tw]) => { const m = new THREE.Mesh(tw.children[0].geometry, glow8.clone()); m.scale.set(1.03, 1.005, 1.03); tw.add(m); hl8[k] = m; });
const podHL = new THREE.Mesh(adp8.pod.children[0].geometry, glow8.clone()); podHL.scale.set(1.01, 1.04, 1.01); adp8.pod.add(podHL);
const und8 = new THREE.Group(); adp8.root.add(und8); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(towerGeo(superellipse(120, 74, 5, 48), 3.6, { floorH: 4 }), glow8.clone()); s.position.y = -6 - k * 6; und8.add(s); }
const cut8 = new THREE.Mesh(new THREE.BoxGeometry(300, 34, 200), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .55 })); cut8.position.set(-150, -17.2, 0); g8.add(cut8);
function upComp(t) {
  const T0 = S.comp[0];
  scene.background = BG.dark; scene.environment = ENV_DAY; scene.fog = null;
  hemi.intensity = 1.0; sun.intensity = 3.0; setSun(V3(900, 1400, 900), V3(0, 0, 0), 700, 10, 4000);
  const f = pe(t, 0, 10);
  const ang = lerp(.1, -.12, f), dist = lerp(1800, 1650, f);
  camera.fov = 35; camera.position.set(Math.sin(ang) * dist, 120 + 40 * f, Math.cos(ang) * dist); camera.lookAt(0, 330, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  // highlights after "бес ғимараттан"
  const tb = wt('бес', T0 + 3) - T0;
  const order = ['main', 'off1', 'off2', 'hotel', 'res'];
  order.forEach((k, i) => { hl8[k].material.opacity = .55 * po(t, tb + i * .18, tb + i * .18 + .3); });
  podHL.material.opacity = .55 * po(t, tb + 1.0, tb + 1.3); und8.children.forEach((s, i) => s.material.opacity = .7 * po(t, tb + 1.4 + i * .12, tb + 1.7 + i * .12));
  cut8.visible = t > tb + 1.2;
  burj8.children[0].material.emissiveIntensity = 0;
  const tbj = wt('бурдж', T0) - T0;
  show('c_bj', `<div class="card" style="width:400px;text-align:center"><div class="kick silver">Бурдж-Халифа</div><div class="mid">$1,5 млрд</div><div class="sm" style="opacity:.8">1 жеке мұнара</div></div>`, 'left:560px;top:350px', appear(t, tbj), slideY(t, tbj));
  const ta = wt('ал', T0 + 2) + .2 - T0;
  show('c_ad', `<div class="card" style="width:400px;text-align:center;border-color:#ffcf4a"><div class="kick gold">Abu Dhabi Plaza</div><div class="mid gold">$1,6 млрд</div><div class="sm" style="opacity:.85">5 ғимарат + стилобат<br>+ 4 жерасты деңгейі</div></div>`, 'left:70px;top:560px', appear(t, ta), slideY(t, ta));
  show('c_y1', `<div class="chip">2019 — сауда орталығы ашылды</div>`, 'left:70px;top:1130px', appear(t, 1.2), slideY(t, 1.2));
  show('c_y2', `<div class="chip on">2022 — негізгі мұнара аяқталды</div>`, 'left:70px;top:1200px', appear(t, 2.2), slideY(t, 2.2));
  show('c_disc', `<span class="tag" style="font-size:19px">Жарияланған жобалық құн · әртүрлі жылдар · инфляцияға түзетілмеген</span>`, 'left:70px;top:1290px', appear(t, 0.6));
}

// ===== S9 FINALE =====
const g9 = grp('fin');
g9.add(groundPlane(0x07090d, 20000, .7));
const adp9 = makeADP(); g9.add(adp9.root);
const mat9 = MAT.adp.clone(); mat9.emissiveIntensity = 1.3; mat9.color = new THREE.Color(0x8899aa);
const stone9 = MAT.stone.clone(); stone9.color = new THREE.Color(0x8a8478); adp9.root.traverse(o => { if (o.isMesh && o.material === MAT.adp) o.material = mat9; if (o.isMesh && o.material === MAT.stone) o.material = stone9; });
const mat9c = MAT.city.clone(); mat9c.emissiveIntensity = 1.0; mat9c.color = new THREE.Color(0x667080);
const city9 = makeCity({ seed: 77, size: 2600, n: 900, hmax: 90, avoid: (x, z) => Math.hypot(x, z * 1.4) < 180 }); city9.material = mat9c; g9.add(city9);
const roof9 = new THREE.PointLight(0xffcf88, 3, 400, 1.5); roof9.position.set(-55, 360, -30); g9.add(roof9);
const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3020 })); beacon.position.set(-55 + 19, 22 + SHAFT_H + 10, -30 + 16); g9.add(beacon);
const stars9 = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 2.2, sizeAttenuation: false })); g9.add(stars9);
function upFin(t) {
  scene.background = BG.night; scene.environment = ENV_NIGHT; scene.fog = new THREE.Fog(0x0b1222, 900, 3600);
  hemi.intensity = .18; sun.intensity = .35; setSun(V3(-400, 500, 300), V3(0, 0, 0), 500, 10, 2000);
  const on = 0.35 + 0.65 * pe(t, 0.0, 1.6); mat9.emissiveIntensity = 1.6 * on; stone9.emissiveIntensity = 1.3 * on; mat9c.emissiveIntensity = 1.1 * (0.3 + 0.7 * pe(t, 0.3, 2.4));
  beacon.visible = Math.floor(t * 1.5) % 2 === 0;
  const f = pe(t, 0, 6.3);
  camera.fov = 45; camera.position.set(-55 + lerp(180, 640, f), lerp(400, 300, f), -30 + lerp(260, 1000, f)); camera.lookAt(-55 + lerp(0, 60, f), lerp(330, 170, f), -30 + lerp(0, 40, f)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  show('n_t1', `<div style="text-align:center"><div class="big gold" style="font-size:96px;letter-spacing:2px;text-shadow:0 6px 30px rgba(0,0,0,.9)">ABU DHABI<br>PLAZA</div><div class="mid" style="margin-top:14px;text-shadow:0 4px 20px #000">Қазақстанның ең биік ғимараты</div></div>`, 'left:50%;top:360px;width:1000px', appear(t, 0.4), 'translateX(-50%) ' + slideY(t, .4));
  show('n_nick', `<div class="chip" style="font-size:40px;padding:12px 30px;border-color:#ffcf4a">@qanagat_nurbol</div>`, 'left:50%;top:760px', appear(t, 1.2), 'translateX(-50%) ' + slideY(t, 1.2));
  const icons = [['M12 21s-7-4.5-9.5-9C.8 8.6 3 5 6.5 5c2 0 3.5 1.2 4.5 2.6C12 6.2 13.5 5 15.5 5 19 5 21.2 8.6 19.5 12 17 16.5 12 21 12 21z', 'Лайк'], ['M4 4h16v12H8l-4 4z', 'Пікір'], ['M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zm-2 15a2 2 0 0 0 4 0', 'Жазылу']];
  show('n_cta', `<div style="display:flex;gap:26px;justify-content:center">${icons.map(([d, l], i) => `<div class="card" style="text-align:center;padding:14px 22px;transform:scale(${1 + .08 * Math.max(0, Math.sin((t - 2 - i * .3) * 5)) * (t > 2 ? 1 : 0)})"><svg width="64" height="64" viewBox="0 0 24 24" fill="${i === 0 ? '#ff4b5c' : 'none'}" stroke="${i === 0 ? '#ff4b5c' : '#fff'}" stroke-width="2" stroke-linejoin="round"><path d="${d}"/></svg><div class="sm" style="font-weight:800">${l}</div></div>`).join('')}</div>`, 'left:50%;top:1040px', appear(t, 0.8), 'translateX(-50%) ' + slideY(t, .8));
}

// ---------- backgrounds ----------
function cloudBG() { const t = gradTex([[0, '#2a64ad'], [0.6, '#8fb8e0'], [1, '#d6e4f0']], 540, 960); const g = t.image.getContext('2d'); const R = rng(23); for (let i = 0; i < 90; i++) { const x = R() * 540, y = R() * 640, r = 25 + R() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${.35 + R() * .45})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 2, r * .8, 0, 0, Math.PI * 2); g.fill(); } t.needsUpdate = true; return t; }
var BG = {
  dark: gradTex([[0, '#05080e'], [0.55, '#111a28'], [1, '#1a2230']]),
  space: gradTex([[0, '#000208'], [1, '#050c1a']]),
  day: cloudBG(),
  dusk: gradTex([[0, '#2b4f7e'], [0.6, '#8aa6c2'], [1, '#c9d6e2']]),
  winter: gradTex([[0, '#7f8c9a'], [0.6, '#c2ccd6'], [1, '#dde3ea']]),
  night: gradTex([[0, '#01030a'], [0.6, '#0b1428'], [1, '#1b2740']]),
};

const SCN = [['hook', upHook, ['hook']], ['geo', upGeo, ['geo', 'city']], ['found', upFound, ['found']], ['under', upUnder, ['under']], ['rise', upRise, ['rise']], ['wind', upWind, ['wind']], ['inside', upInside, ['inside']], ['comp', upComp, ['comp']], ['fin', upFin, ['fin']]];

const CLIPIMG = document.getElementById('clip');
const ANCH = new Set();
window.renderAt = async function (t) {
  camera.clearViewOffset();
  ovUsed = new Set();
  let cur = SCN.find(([k]) => t >= S[k][0] && t < S[k][1]) || SCN[SCN.length - 1];
  const [k, fn, gs] = cur;
  const clip = CLIPS.find(c => t >= c.start && t < c.end);
  Object.values(groups).forEach(g => g.visible = false); gs.forEach(g => groups[g].visible = true);
  let lt = t - S[k][0];
  if (k === 'found') lt = lt * 9.8 / (S.found[1] - S.found[0]);
  if (k === 'under') lt = lt * 5.9 / (S.under[1] - S.under[0]);
  if (k === 'wind') lt = lt * 7.4 / (S.wind[1] - S.wind[0]);
  fn(lt);
  if (clip) {
    ovUsed.forEach(kk => { if (ovCache[kk]._anc || kk.endsWith('_note')) ovUsed.delete(kk); });
    show('clip_lbl', `<span class="tag" style="color:#fff;background:rgba(0,0,0,.6)">${clip.label}</span>`, 'left:90px;top:1222px', 1);
    const n = Math.min(clip.nf - 1, Math.floor((t - clip.start) * 30));
    const src = `../fal/frames/${clip.id}/f${String(n + 1).padStart(4, '0')}.jpg`;
    if (CLIPIMG.getAttribute('src') !== src) { CLIPIMG.src = src; await CLIPIMG.decode(); }
    const z = 1 + 0.05 * (t - clip.start) / (clip.end - clip.start);
    CLIPIMG.style.display = 'block'; CLIPIMG.style.transform = `scale(${z})`;
  } else CLIPIMG.style.display = 'none';
  Object.entries(ovCache).forEach(([kk, d]) => { if (!ovUsed.has(kk)) d.style.display = 'none'; });
  let fd = 0; const bounds = Object.values(S).map(s => s[0]).slice(1).concat(CLIPS.flatMap(c => [c.start, c.end]));
  bounds.forEach(b => { const d = Math.abs(t - b); if (d < .22) fd = Math.max(fd, 1 - d / .22); });
  fd = Math.max(fd, pr(t, DUR - .5, DUR));
  document.getElementById('fade').style.opacity = fd * .92;
  let fl = 0; bounds.forEach(b => { const d = t - b; if (d > 0 && d < .25) fl = Math.max(fl, .18 * (1 - d / .25)); });
  document.getElementById('flash').style.opacity = fl;
  subtitles(t);
  if (!clip) renderer.render(scene, camera);
  return true;
};
window.DUR = DUR;
await GLOBE_READY;
await document.fonts.ready;
for (const k of ['hook', 'geo', 'city', 'found', 'under', 'rise', 'wind', 'inside', 'comp', 'fin']) { groups[k].visible = true; }
renderer.compile(scene, camera);
window.READY = true;
