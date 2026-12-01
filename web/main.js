import * as THREE from 'three';
import { buildWorld } from './world.js';
import { buildMosque, updateMosque, DIM } from './building.js';
import { buildDetail, updateDetail } from './detail.js';
import { seg, sm, eout, eio, camPath, clamp, lerp, rng } from './util.js';

const FPS = 30, DUR = 78;
const params = new URLSearchParams(location.search);
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(1080, 1440, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
const W = buildWorld(scene, renderer);
const B = buildMosque(scene);
const D = buildDetail(renderer);
const cam = new THREE.PerspectiveCamera(40, 1080 / 1440, 0.1, 20000);
const dcam = new THREE.PerspectiveCamera(40, 1080 / 1440, 0.05, 100);

// ------------------------------- timeline -------------------------------
export const T = {
  site: [3.5, 31.5], plan: [5.0, 8.4], planOff: [11.5, 13], platform: [7.4, 9.4], plinths: [9.0, 12.8],
  columns: [17.5, 21.4], beams: [20.4, 23.6], dougong: [22.4, 24.0],
  roofs: {
    main: { frame: [31.0, 32.9], cover: [32.3, 34.6] }, front: { frame: [31.1, 32.6], cover: [32.4, 34.0] },
    t1: { frame: [33.1, 33.6], cover: [33.4, 34.1] }, t2: { frame: [33.7, 34.1], cover: [34.0, 34.6] }, t3: { frame: [34.2, 34.6], cover: [34.5, 35.2] },
  },
  pav: [32.8, 33.5, 34.1], finial: 35.1, walls: [34.6, 35.8], paint: [35.6, 37.4], gate: [35.2, 36.6],
};
const FOREST = [15.0, 17.4], DETAIL = [24.0, 31.0], DRONE = [53.4, 73.4], GOLD = 73.4;
const fc = W.forest.center;

const SHOTS = [
  { a: 0, b: 4.6, keys: [
    { t: 0, p: [210, 120, 330], l: [-60, 30, -420], fov: 38 },
    { t: 4.6, p: [120, 58, 150], l: [0, 2, 0], fov: 38 }] },
  { a: 4.6, b: 15.0, keys: [
    { t: 4.6, p: [120, 58, 150], l: [0, 2, 0], fov: 38 },
    { t: 9.5, p: [72, 30, 80], l: [2, 1, 0], fov: 38 },
    { t: 15.0, p: [50, 13, 46], l: [6, 2, 0], fov: 40 }] },
  { a: 15.0, b: 17.4, keys: [
    { t: 15.0, p: [fc.x + 60, 2.5, fc.z + 168], l: [fc.x + 42, 9, fc.z + 120], fov: 50 },
    { t: 17.4, p: [fc.x + 55, 5.5, fc.z + 155], l: [fc.x + 40, 30, fc.z + 118], fov: 50 }] },
  { a: 17.4, b: 24.0, keys: [
    { t: 17.4, p: [42, 5, 38], l: [0, 3, 0], fov: 40 },
    { t: 20.4, p: [8, 10, 46], l: [0, 4, 0], fov: 40 },
    { t: 22.9, p: [-17, 9, 30], l: [-12, 5, 8], fov: 40 },
    { t: 24.0, p: [-12.4, 6.0, 16.0], l: [-13.76, 5.7, 13], fov: 40 }] },
  { a: 31.0, b: 35.8, keys: [
    { t: 31.0, p: [58, 20, 60], l: [0, 6, 0], fov: 40 },
    { t: 33.4, p: [36, 34, 62], l: [2, 8, 0], fov: 40 },
    { t: 35.8, p: [10, 40, 68], l: [4, 9, 0], fov: 40 }] },
  { a: 35.8, b: 37.6, keys: [
    { t: 35.8, p: [31.5, 3.0, 20.5], l: [26.5, 6.4, 13.6], fov: 42 },
    { t: 37.6, p: [29.6, 3.3, 21.4], l: [25.0, 6.6, 13.4], fov: 42 }] },
  { a: 37.6, b: 45.6, keys: [
    { t: 37.6, p: [236, 222, 96], l: [2, 6, 0], fov: 21 },
    { t: 45.6, p: [242, 214, 52], l: [2, 6, 0], fov: 21 }] },
  { a: 45.6, b: 49.6, keys: [
    { t: 45.6, p: [242, 214, 52], l: [2, 6, 0], fov: 21 },
    { t: 47.6, p: [96, 34, 82], l: [8, 8, 0], fov: 40 },
    { t: 49.6, p: [46, 1.8, 29], l: [14, 9.5, 0], fov: 60 }] },
  // low dolly at the tower-end gallery (replaces the former photo)
  { a: 49.6, b: 53.4, keys: [
    { t: 49.6, p: [38, 2.0, 15], l: [17, 10, 0], fov: 56 },
    { t: 53.4, p: [34, 2.8, 12], l: [16, 11, 0], fov: 56 }] },
  // ---- drone sequence: the finished mosque from every side ----
  // D1: low pass along the south gallery, rear (gablet) end -> tower end
  { a: 53.4, b: 57.6, keys: [
    { t: 53.4, p: [-46, 9, 34], l: [-24, 7, 10], fov: 46 },
    { t: 55.5, p: [-16, 9.5, 36], l: [0, 7, 10], fov: 46 },
    { t: 57.6, p: [14, 11, 37], l: [20, 10, 6], fov: 46 }] },
  // D2: rise around the tower
  { a: 57.6, b: 61.8, keys: [
    { t: 57.6, p: [40, 13, 22], l: [18, 15, 0], fov: 44 },
    { t: 59.7, p: [42, 22, -6], l: [18, 15.5, 0], fov: 44 },
    { t: 61.8, p: [30, 30, -30], l: [17, 14, 0], fov: 44 }] },
  // D3: top-down, slowly rotating (roof plan)
  { a: 61.8, b: 65.0, keys: [
    { t: 61.8, p: [-24, 124, -9], l: [0, 0, 0], fov: 40 },
    { t: 63.4, p: [-26, 116, 0], l: [0, 0, 0], fov: 40 },
    { t: 65.0, p: [-24, 108, 9], l: [0, 0, 0], fov: 40 }] },
  // D4: 330-degree orbit around the whole complex
  { a: 65.0, b: 73.4, keys: [
    { t: 65.000, p: [-90.09, 46.00, -33.52], l: [2, 6, 0], fov: 40 },
    { t: 65.600, p: [-67.39, 44.22, -66.01], l: [2, 6, 0], fov: 40 },
    { t: 66.200, p: [-34.38, 42.53, -86.31], l: [2, 6, 0], fov: 40 },
    { t: 66.800, p: [3.14, 41.01, -91.76], l: [2, 6, 0], fov: 40 },
    { t: 67.400, p: [39.09, 39.75, -82.20], l: [2, 6, 0], fov: 40 },
    { t: 68.000, p: [67.98, 38.79, -59.71], l: [2, 6, 0], fov: 40 },
    { t: 68.600, p: [85.66, 38.20, -28.11], l: [2, 6, 0], fov: 40 },
    { t: 69.200, p: [89.67, 38.00, 7.67], l: [2, 6, 0], fov: 40 },
    { t: 69.800, p: [79.50, 38.20, 42.21], l: [2, 6, 0], fov: 40 },
    { t: 70.400, p: [56.61, 38.79, 70.26], l: [2, 6, 0], fov: 40 },
    { t: 71.000, p: [24.25, 39.75, 87.39], l: [2, 6, 0], fov: 40 },
    { t: 71.600, p: [-12.81, 41.01, 90.56], l: [2, 6, 0], fov: 40 },
    { t: 72.200, p: [-48.82, 42.53, 78.68], l: [2, 6, 0], fov: 40 },
    { t: 72.800, p: [-77.80, 44.22, 52.96], l: [2, 6, 0], fov: 40 },
    { t: 73.400, p: [-94.51, 46.00, 17.02], l: [2, 6, 0], fov: 40 }] },
  // final: golden light, slow pull-back + title
  { a: 73.4, b: 78.1, keys: [
    { t: 73.4, p: [-60, 4, 84], l: [4, 9, 0], fov: 40 },
    { t: 78.1, p: [-92, 42, 118], l: [4, 8, 0], fov: 40 }] },
];
const DSHOT = [
  { t: 24.0, p: [2.6, 3.6, 3.3], l: [0, 3.3, 0], fov: 42 },
  { t: 25.8, p: [6.6, 4.8, 8.6], l: [0, 4.3, 0], fov: 45 },
  { t: 28.9, p: [6.0, 4.5, 8.0], l: [0, 4.0, 0], fov: 45 },
  { t: 31.0, p: [2.9, 3.7, 3.9], l: [0, 3.5, 0], fov: 42 },
];

// ------------------------------- overlays -------------------------------
const $ = (id) => document.getElementById(id);
const fade = (t, a, b, f = 0.5) => sm(seg(t, a, a + f)) * (1 - sm(seg(t, b - f, b)));
function showOv(id, t, a, b, rise = 40) {
  const k = fade(t, a, b, 0.55); const e = $(id);
  e.style.opacity = k; e.style.transform = `translateY(${(1 - eout(seg(t, a, a + 0.8))) * rise}px)`;
  return k;
}
const fmt = (n) => Math.round(n).toString();
const svg = $('svg');
const labelsEl = $('labels');
function project(v, c) { const p = v.clone().project(c); return [(p.x * 0.5 + 0.5) * 1080, (-p.y * 0.5 + 0.5) * 1440, p.z]; }
function dimLine(id, a, b, label, t, t0, cam, offsetPx = [0, 0]) {
  const k = eout(seg(t, t0, t0 + 1.0)); const fo = 1 - sm(seg(t, 45.0, 45.6));
  const A = project(a, cam), Bp = project(b, cam);
  const x2 = lerp(A[0], Bp[0], k), y2 = lerp(A[1], Bp[1], k);
  const op = (k > 0 ? 1 : 0) * fo;
  const nx = -(Bp[1] - A[1]), ny = Bp[0] - A[0]; const nl = Math.hypot(nx, ny) || 1; const tx = (nx / nl) * 14, ty = (ny / nl) * 14;
  let s = `<g opacity="${op}" stroke="#f3cf73" stroke-width="4" fill="none" style="filter:drop-shadow(0 0 6px rgba(0,0,0,.6))">`;
  s += `<line x1="${A[0]}" y1="${A[1]}" x2="${x2}" y2="${y2}"/>`;
  s += `<line x1="${A[0] - tx}" y1="${A[1] - ty}" x2="${A[0] + tx}" y2="${A[1] + ty}"/>`;
  if (k >= 0.999) s += `<line x1="${Bp[0] - tx}" y1="${Bp[1] - ty}" x2="${Bp[0] + tx}" y2="${Bp[1] + ty}"/>`;
  s += '</g>';
  const lb = document.getElementById(id) || Object.assign(document.createElement('div'), { id, className: 'lbl' });
  if (!lb.parentNode) labelsEl.appendChild(lb);
  lb.innerHTML = label;
  lb.style.left = (A[0] + Bp[0]) / 2 + offsetPx[0] + 'px'; lb.style.top = (A[1] + Bp[1]) / 2 + offsetPx[1] + 'px';
  lb.style.opacity = sm(seg(t, t0 + 0.6, t0 + 1.0)) * fo;
  return s;
}
// part labels in the detail scene
const partLabels = D.parts.filter((p) => p.label).map((p, i) => {
  const e = document.createElement('div'); e.className = 'plbl'; e.textContent = p.label; labelsEl.appendChild(e); return { p, e };
});

// film grain
const gctx = $('grain').getContext('2d');
const gimg = gctx.createImageData(540, 720);
function grain(f) {
  const r = rng(f + 1);
  for (let i = 0; i < gimg.data.length; i += 4) { const v = r() * 255; gimg.data[i] = gimg.data[i + 1] = gimg.data[i + 2] = v; gimg.data[i + 3] = 255; }
  gctx.putImageData(gimg, 0, 0);
}

function shotAt(t) { for (const s of SHOTS) if (t >= s.a && t < s.b) return s; return SHOTS[SHOTS.length - 1]; }

// ------------------------------- frame -------------------------------
let lastSun = '';
function setSun(t) {
  const golden = t >= GOLD;
  const key = golden ? 'g' : 'd';
  if (key !== lastSun) {
    if (golden) { W.setSun(7.5, -62, 1); scene.fog.color.set(0xe9be8a); scene.fog.density = 0.00022; renderer.toneMappingExposure = 1.0; W.hemi.intensity = 0.3; }
    else { W.setSun(38, 37, 0); scene.fog.color.set(0xbfcfdc); scene.fog.density = 0.00014; renderer.toneMappingExposure = 0.95; W.hemi.intensity = 0.55; }
    lastSun = key;
  }
}

function renderAt(t, opts = {}) {
  setSun(t);
  const inDetail = t >= DETAIL[0] && t < DETAIL[1];
  // highlight columns during stats
  const hlAll = fade(t, 41.3, 42.6, 0.3), hlGallery = fade(t, 42.5, 43.8, 0.3);
  updateMosque(B, opts.forceT ?? t, T, { hlAll, hlGallery });
  let svgHTML = '';
  if (inDetail) {
    const lt = t - DETAIL[0];
    updateDetail(D, lt);
    const c = camPath(DSHOT, t);
    dcam.position.set(...c.p); dcam.lookAt(...c.l); dcam.fov = c.fov * 1.34;
    // 3:4 frame: push the exploded column down so the headline above stays clear
    dcam.setViewOffset(1080, 1440, -150, -150, 1080, 1440); dcam.updateProjectionMatrix();
    renderer.render(D.scene, dcam);
    // part labels during the exploded hold
    const lk = fade(t, DETAIL[0] + 1.3, DETAIL[0] + 3.0, 0.35);
    D.root.updateMatrixWorld();
    partLabels.forEach(({ p, e }) => {
      const w = p.center.clone().add(p.m.position); w.applyMatrix4(D.root.matrixWorld);
      const lw = w.clone().add(p.labelOffset.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), D.root.rotation.y));
      const A = project(w, dcam), L = project(lw, dcam);
      e.style.left = L[0] + 'px'; e.style.top = L[1] + 'px'; e.style.opacity = lk;
      svgHTML += `<g opacity="${lk}"><line x1="${A[0]}" y1="${A[1]}" x2="${L[0]}" y2="${L[1]}" stroke="#e6b955" stroke-width="2.5"/><circle cx="${A[0]}" cy="${A[1]}" r="7" fill="#e6b955"/></g>`;
    });
  } else {
    partLabels.forEach(({ e }) => (e.style.opacity = 0));
    const s = opts.shot || shotAt(t);
    const c = s.keys ? camPath(s.keys, t) : s;
    // tiny handheld-free drift
    cam.position.set(...c.p); cam.lookAt(...c.l); cam.fov = c.fov; cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    // dimension lines during stats
    if (t >= 37.6 && t < 45.7) {
      const y0 = 0.5;
      svgHTML += dimLine('d54', new THREE.Vector3(-28, y0, 16.8), new THREE.Vector3(28, y0, 16.8), '<b>54</b> м', t, 38.0, cam, [-70, 0]);
      svgHTML += dimLine('d28', new THREE.Vector3(30.5, y0, -15), new THREE.Vector3(30.5, y0, 15), '<b>28</b> м', t, 39.0, cam, [70, 40]);
      svgHTML += dimLine('d19', new THREE.Vector3(18, 0.5, -9), new THREE.Vector3(18, 19, -9), 'мұнара <b>19</b> м', t, 40.0, cam, [-200, -60]);
    } else ['d54', 'd28', 'd19'].forEach((id) => { const e = document.getElementById(id); if (e) e.style.opacity = 0; });
  }
  svg.innerHTML = svgHTML;

  // ---- text overlays ----
  const tg = Math.max(fade(t, 0.3, 4.5), fade(t, 9.0, 15.0), fade(t, 15.1, 17.5), fade(t, 18.8, 23.8), fade(t, 31.8, 35.9), fade(t, 37.6, 45.6), fade(t, 46.3, 53.4), fade(t, 74.6, 78.5));
  $('topgrad').style.opacity = tg;
  showOv('title', t, 0.5, 4.4);
  showOv('i1887', t, 9.2, 14.9);
  { const k = eout(seg(t, 10.2, 12.4)); $('tlfill').style.width = 62 * k + '%'; $('tk2').style.opacity = $('tl2').style.opacity = sm(seg(t, 11.8, 12.4)); }
  showOv('ispruce', t, 15.3, 17.4);
  if (showOv('i122', t, 19.0, 23.8)) $('n122').textContent = fmt(122 * eout(seg(t, 19.2, 21.6)));
  showOv('inail', t, 25.4, 28.7);
  showOv('idg', t, 28.8, 31.0);
  showOv('iroof', t, 32.0, 35.8);
  if (showOv('istats', t, 41.2, 45.6, 0)) {
    const st = (i, a) => { const e = $('st' + i); e.style.opacity = sm(seg(t, a, a + 0.4)); e.style.transform = `translateX(${(1 - eout(seg(t, a, a + 0.6))) * -40}px)`; };
    st(1, 41.3); st(2, 42.5); st(3, 43.7);
    $('sn1').textContent = fmt(122 * eout(seg(t, 41.3, 42.4)));
    $('sn2').textContent = fmt(52 * eout(seg(t, 42.5, 43.5)));
  }
  showOv('inote', t, 38.8, 45.4, 0);
  showOv('ihist', t, 46.4, 53.3);
  showOv('ifinal', t, 75.0, 79, 30);
  $('badge').style.opacity = Math.max(fade(t, 4.8, 53.3), fade(t, 54.0, 77.6)) * 0.95;

  // flashes at hard transitions
  const fl = (c) => Math.max(0, 1 - Math.abs(t - c) / 0.22);
  $('flash').style.opacity = Math.min(0.9, Math.max(fl(FOREST[0]), fl(FOREST[1]), fl(DETAIL[0]), fl(DETAIL[1]), 0.7 * fl(35.8), 0.7 * fl(37.6), 0.45 * fl(DRONE[1])) * 1.0);
  $('black').style.opacity = Math.max(1 - sm(seg(t, 0, 0.6)), sm(seg(t, DUR - 0.7, DUR)));
  $('vig').style.opacity = 1;
  $('logofinal').style.opacity = sm(seg(t, 75.6, 76.6)) * (1 - sm(seg(t, DUR - 0.7, DUR)));
  $('logo').style.opacity = 0.92 * (1 - sm(seg(t, 75.0, 75.6)));
  $('warm').style.opacity = 0.75 * sm(seg(t, GOLD, GOLD + 1.2));
}

window.renderFrame = (f) => { grain(f); renderAt(f / FPS); return true; };
window.renderTime = (t, o) => { grain(Math.round(t * 30)); renderAt(t, o || {}); return true; };
// Cover: half finished / half timber frame
window.renderCover = () => {
  const plane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1.0); // keep x < -1? (normal points +x => keeps x > -1)
  const clip = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 3.0)]; // keep x < 3
  for (const r of B.roofs) { r.top.material = r.top.material.clone(); r.top.material.clippingPlanes = clip; r.under.material = r.under.material.clone(); r.under.material.clippingPlanes = clip; r.ridge.material = r.ridge.material.clone(); r.ridge.material.clippingPlanes = clip; }
  B.parts.walls.traverse((m) => { if (m.isMesh) m.material = m.material.map((mm) => { const c = mm.clone(); c.clippingPlanes = clip; return c; }); });
  ['pav1', 'pav2', 'pav3'].forEach(() => {});
  return true;
};
window.renderCoverFrame = () => {
  const clip = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0)]; // keep z <= 0 finished; z > 0 shows the timber frame
  const cl = (m) => { const f = (mm) => { const c = mm.clone(); c.clippingPlanes = clip; return c; }; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); };
  for (const r of B.roofs) { cl(r.top); cl(r.under); cl(r.ridge); cl(r.fRaw); cl(r.fPaint); }
  B.parts.walls.traverse((m) => { if (m.isMesh) cl(m); });
  ['pav1', 'pav2', 'pav3'].forEach((n) => B.parts[n].traverse((m) => { if (m.isMesh) cl(m); }));
  B.archBands.forEach(cl);
  grain(5);
  renderAt(44.0, { shot: { p: [92, 40, 96], l: [-4, 13, -3], fov: 36 } });
  B.parts.gate.visible = false; renderer.render(scene, cam);
  document.querySelectorAll('.ov,#badge,#labels,#svg').forEach((e) => (e.style.opacity = 0));
  $('topgrad').style.opacity = 1; $('topgrad').style.height = '760px'; $('logo').style.opacity = 0.92;
  $('cover').style.opacity = 1; $('black').style.opacity = 0; $('flash').style.opacity = 0;
  return true;
};
window.T = T; window.B = B; window.cam = cam; window.renderer = renderer; window.scene = scene; window.THREE = THREE; window.updateMosque = updateMosque;
const KZ = 'ӘҒҚҢӨҰҮІҺәғқңөұүіһ АБВ abc 0123456789–·→';
Promise.all(['400', '600', '800'].map((w) => document.fonts.load(`${w} 40px Montserrat`, KZ))).then(() => document.fonts.ready).then(() => { window.__ready = true; });
