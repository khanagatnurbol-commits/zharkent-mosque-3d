import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roofSurface, roofFrame, roofTrim, boxBetween } from './roof.js';
import { woodTex, roofTex, rafterTex, bandTex, rawBandTex, wallTex, stoneTex, latticeTex, yellowBrickTex } from './textures.js';
import { seg, eout, eback, sm, rng, lerp, clamp } from './util.js';

// ---------------------------------------------------------------------------------------
// Dimensions (m). Plan ~54 x 28 m incl. gallery (sources: 54 x 28; e-history: 54.5 x 29).
// 122 columns: 52 outer gallery + 70 interior. Tower (minaret) apex ~19 m.
// ---------------------------------------------------------------------------------------
export const DIM = { L: 54, W: 28, colX: 26, colZ: 13, wallX: 23.6, wallZ: 10.6, base: 0.9, galH: 4.4, eave: 6.2, ridge: 14.5, tower: 19 };

export function buildMosque(scene) {
  const B = { parts: {}, mats: {} };
  const root = new THREE.Group(); scene.add(root); B.root = root;
  // mirrored along x: the entrance gablet faces the gate (+x), the tower stands at the rear (-x), as in the drone footage
  root.scale.x = -1;
  const cast = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

  // ---------- materials ----------
  const woodMap = woodTex([206, 170, 122], 1, 2, 3);
  const M = B.mats;
  M.wood = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.78 });
  M.column = new THREE.MeshStandardMaterial({ map: woodTex([210, 176, 130], 1, 3, 4), roughness: 0.7 });
  M.stone = new THREE.MeshStandardMaterial({ map: stoneTex(), roughness: 0.9 });
  M.plinth = new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.85 });
  const rt = roofTex(); rt.map.repeat.set(1, 1);
  M.roof = new THREE.MeshStandardMaterial({ map: rt.map, bumpMap: rt.bump, bumpScale: 1.2, roughness: 0.5, metalness: 0.2, side: THREE.FrontSide });
  M.under = new THREE.MeshStandardMaterial({ map: rafterTex(), color: 0x9a7458, roughness: 0.85, side: THREE.BackSide });
  M.under.name = 'RoofUnderside'; M.roof.name = 'RoofMetalGreen';
  M.trim = new THREE.MeshStandardMaterial({ color: 0x4e9a84, roughness: 0.5, metalness: 0.3 });
  const bt = bandTex(), rbt = rawBandTex();
  M.fasciaRaw = new THREE.MeshStandardMaterial({ map: rbt, roughness: 0.8, side: THREE.DoubleSide });
  M.fasciaPaint = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0 });
  M.lattice = new THREE.MeshStandardMaterial({ map: latticeTex(), roughness: 0.6, side: THREE.DoubleSide });
  M.gold = new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 1, roughness: 0.25 });
  M.glow = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  M.dgRaw = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.78 });
  M.dgPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, transparent: true, opacity: 0 });

  // ---------- plan lines ----------
  {
    const g = new THREE.Group(); const L = [];
    const line = (a, b, w = 0.16) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), M.glow.clone());
      m.rotation.x = -Math.PI / 2; const d = new THREE.Vector3().subVectors(b, a);
      m.rotation.z = -Math.atan2(d.z, d.x);
      m.userData = { a, b, w, len: d.length() }; m.position.set(0, 0.06, 0); g.add(m); L.push(m);
    };
    const R = (x0, z0, x1, z1) => { const p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => new THREE.Vector3(x, 0, z)); for (let i = 0; i < 4; i++) line(p[i], p[(i + 1) % 4], 0.22); };
    R(-28, -15, 28, 15); R(-DIM.wallX, -DIM.wallZ, DIM.wallX, DIM.wallZ); R(13.5, -5.5, 22.5, 5.5);
    for (let i = 0; i < 18; i++) { const x = -26 + i * 52 / 17; line(new THREE.Vector3(x, 0, -15), new THREE.Vector3(x, 0, 15), 0.07); }
    for (let j = 0; j < 10; j++) { const z = -13 + j * 26 / 9; line(new THREE.Vector3(-28, 0, z), new THREE.Vector3(28, 0, z), 0.07); }
    root.add(g); B.parts.plan = { group: g, lines: L };
  }

  // ---------- platform (foundation) ----------
  {
    const g = new THREE.Group();
    const st = stoneTex(); st.repeat.set(14, 8);
    const pm = new THREE.MeshStandardMaterial({ map: st, roughness: 0.9 });
    const p = new THREE.Mesh(new THREE.BoxGeometry(57, 0.5, 31), pm); p.position.y = 0.25; g.add(p);
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5 - k * 0.16, 8), M.stone); s.position.set(28.5 + k * 0.6 + 0.5, (0.5 - k * 0.16) / 2, 0); g.add(s); }
    cast(g); root.add(g); B.parts.platform = g;
  }

  // ---------- columns (122) + plinths ----------
  const cols = [];
  for (let i = 0; i < 18; i++) { const x = -DIM.colX + i * 52 / 17; cols.push({ x, z: -DIM.colZ, g: 1 }, { x, z: DIM.colZ, g: 1 }); }
  for (let j = 1; j < 9; j++) { const z = -DIM.colZ + j * 26 / 9; cols.push({ x: -DIM.colX, z, g: 1 }, { x: DIM.colX, z, g: 1 }); }
  for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) cols.push({ x: -21 + i * 42 / 9, z: -9 + j * 3, g: 0 });
  // order of erection: gallery front-to-back, then interior
  cols.forEach((c) => { c.h = c.g ? DIM.galH : 6.4; c.r = c.g ? 0.19 : 0.22; });
  const order = cols.map((c, i) => i).sort((a, b) => (cols[b].g - cols[a].g) || (cols[b].x - cols[a].x) || (cols[a].z - cols[b].z));
  B.cols = cols; B.colOrder = order;
  {
    const cg = new THREE.CylinderGeometry(1, 1.08, 1, 16, 1); cg.translate(0, 0.5, 0);
    const cm = new THREE.InstancedMesh(cg, M.column, cols.length);
    const pg = new THREE.BoxGeometry(0.66, 0.4, 0.66); pg.translate(0, 0.2, 0);
    const pl = new THREE.InstancedMesh(pg, M.plinth, cols.length);
    cm.castShadow = pl.castShadow = true; cm.receiveShadow = pl.receiveShadow = true;
    cm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cols.length * 3).fill(1), 3);
    // blue-painted column bases (as on the real building)
    const bg = new THREE.CylinderGeometry(1.18, 1.22, 1, 18, 1); bg.translate(0, 0.5, 0);
    M.colBase = new THREE.MeshStandardMaterial({ color: 0x2f74c0, roughness: 0.55, transparent: true, opacity: 0 });
    const cb = new THREE.InstancedMesh(bg, M.colBase, cols.length);
    for (let i = 0; i < cols.length; i++) { const c = cols[i]; _M.compose(_P.set(c.x, DIM.base, c.z), _Q.identity(), _S.set(c.r, 0.32, c.r)); cb.setMatrixAt(i, _M); }
    cb.renderOrder = 2;
    root.add(cm, pl, cb); B.parts.columns = cm; B.parts.plinths = pl; B.parts.colBase = cb;
  }

  // ---------- beams ----------
  const beams = []; // {geo, t-order key, from offset}
  {
    const y = DIM.base + DIM.galH; const ar = [];
    const P = (x, yy, z) => new THREE.Vector3(x, yy, z);
    // gallery architraves (4 sides)
    ar.push([P(-26.3, y + 0.2, -13), P(26.3, y + 0.2, -13)], [P(-26.3, y + 0.2, 13), P(26.3, y + 0.2, 13)]);
    ar.push([P(-26, y + 0.2, -13.3), P(-26, y + 0.2, 13.3)], [P(26, y + 0.2, -13.3), P(26, y + 0.2, 13.3)]);
    // tie beams gallery column -> wall
    for (const c of cols.filter((c) => c.g)) {
      const w = P(clamp(c.x, -DIM.wallX, DIM.wallX), y - 0.1, clamp(c.z, -DIM.wallZ, DIM.wallZ));
      if (Math.abs(c.x) === DIM.colX) w.x = Math.sign(c.x) * DIM.wallX; else w.z = Math.sign(c.z) * DIM.wallZ;
      ar.push([P(c.x, y - 0.1, c.z), w, 0.18, 0.26]);
    }
    // interior grid beams
    for (let j = 0; j < 7; j++) ar.push([P(-21.3, 7.15, -9 + j * 3), P(21.3, 7.15, -9 + j * 3), 0.26, 0.36]);
    for (let i = 0; i < 10; i++) ar.push([P(-21 + i * 42 / 9, 6.95, -9.3), P(-21 + i * 42 / 9, 6.95, 9.3), 0.24, 0.32]);
    // wall plates
    ar.push([P(-DIM.wallX, 5.4, -DIM.wallZ), P(DIM.wallX, 5.4, -DIM.wallZ), 0.3, 0.3], [P(-DIM.wallX, 5.4, DIM.wallZ), P(DIM.wallX, 5.4, DIM.wallZ), 0.3, 0.3]);
    ar.push([P(-DIM.wallX, 5.4, -DIM.wallZ), P(-DIM.wallX, 5.4, DIM.wallZ), 0.3, 0.3], [P(DIM.wallX, 5.4, -DIM.wallZ), P(DIM.wallX, 5.4, DIM.wallZ), 0.3, 0.3]);
    const g = new THREE.Group();
    ar.forEach(([a, b, w = 0.28, h = 0.42], i) => {
      const m = new THREE.Mesh(boxBetween(a, b, w, h), i < 4 ? M.wood : M.wood);
      m.castShadow = m.receiveShadow = true; m.userData.i = i; g.add(m); beams.push(m);
    });
    // painted band on architraves (4 sides) — fades in later
    B.archBands = [];
    for (let i = 0; i < 4; i++) {
      const [a, b] = ar[i]; const len = a.distanceTo(b);
      const t = bt.clone(); t.needsUpdate = true; t.repeat.set(len / 3.2, 1);
      const mat = M.fasciaPaint.clone(); mat.map = t;
      const m = new THREE.Mesh(boxBetween(a, b, 0.3, 0.44), mat); m.renderOrder = 2; g.add(m); B.archBands.push(m);
    }
    root.add(g); B.parts.beams = g; B.beams = beams;
  }

  // ---------- dougong bracket sets (instanced along the gallery) ----------
  {
    const parts = [];
    const add = (geo, col) => { const n = geo.attributes.position.count; const c = new THREE.Color(col); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n).fill(0).flatMap(() => [c.r, c.g, c.b]), 3)); parts.push(geo); };
    const box = (w, h, d, x, y, z, col) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); add(g, col); };
    box(0.42, 0.22, 0.42, 0, 0.11, 0, 0x1f6b45);          // lu-dou
    box(1.25, 0.18, 0.16, 0, 0.31, 0, 0x1d4f8c);         // gong (along wall)
    box(0.16, 0.18, 1.35, 0, 0.31, 0.15, 0x1d4f8c);       // gong (outward)
    for (const [x, z] of [[-0.55, 0], [0.55, 0], [0, 0.75]]) box(0.24, 0.16, 0.24, x, 0.48, z, 0x9e2a1f);
    box(1.9, 0.18, 0.16, 0, 0.65, 0, 0xc8962a);
    box(0.16, 0.2, 2.0, 0, 0.66, 0.35, 0x1f6b45);
    for (const [x, z] of [[-0.85, 0], [0.85, 0], [0, 1.3]]) box(0.24, 0.16, 0.24, x, 0.82, z, 0x9e2a1f);
    box(0.2, 0.2, 0.2, 0, 0.82, 0, 0x9e2a1f);
    const geo = mergeGeometries(parts.map((p) => p.toNonIndexed()));
    geo.scale(1, 0.7, 1); // keep the bracket sets under the eave line
    geo.computeVertexNormals();
    // uv for wood map
    const uv = []; const p = geo.attributes.position; for (let i = 0; i < p.count; i++) uv.push(p.getX(i) + p.getZ(i), p.getY(i) * 2);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const sets = [];
    const y = DIM.base + DIM.galH + 0.42;
    for (let i = 0; i < 18; i++) { const x = -26 + i * 52 / 17; sets.push([x, -13, Math.PI], [x, 13, 0]); if (i < 17) { const xm = x + 26 / 17; sets.push([xm, -13, Math.PI], [xm, 13, 0]); } }
    for (let j = 1; j < 9; j++) { const z = -13 + j * 26 / 9; sets.push([-26, z, -Math.PI / 2], [26, z, Math.PI / 2]); }
    for (let j = 0; j < 9; j++) { const zm = -13 + (j + 0.5) * 26 / 9; sets.push([-26, zm, -Math.PI / 2], [26, zm, Math.PI / 2]); }
    const raw = new THREE.InstancedMesh(geo, M.dgRaw, sets.length), paint = new THREE.InstancedMesh(geo, M.dgPaint, sets.length);
    paint.renderOrder = 2;
    B.dgSets = sets.map(([x, z, ry]) => ({ x, y, z, ry }));
    raw.castShadow = true; raw.receiveShadow = true;
    root.add(raw, paint); B.parts.dougong = { raw, paint };
  }

  // ---------- walls ----------
  {
    const g = new THREE.Group();
    const bayX = []; for (let i = 0; i < 18; i++) bayX.push(-26 + i * 52 / 17);
    const hW = 5.0;
    const longBays = bayX.filter((x) => Math.abs(x) < DIM.wallX - 0.2).map((x) => x + DIM.wallX);
    const longWins = []; for (let i = 0; i < longBays.length - 1; i++) longWins.push((longBays[i] + longBays[i + 1]) / 2);
    const mk = (len, bays, opts, pos, ry) => {
      const t = wallTex(len, hW, bays, opts);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, hW, 0.6), [M.plinth, M.plinth, M.plinth, M.plinth, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })]);
      m.position.set(pos[0], 0.5 + hW / 2, pos[1]); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m;
    };
    const L = DIM.wallX * 2, Wd = DIM.wallZ * 2;
    mk(L, longBays, { windows: longWins }, [0, DIM.wallZ], 0);
    mk(L, longBays, { windows: longWins }, [0, -DIM.wallZ], Math.PI);
    const sb = []; for (let j = 1; j < 9; j++) { const z = -13 + j * 26 / 9; if (Math.abs(z) < DIM.wallZ) sb.push(z + DIM.wallZ); }
    const sw = []; for (let i = 0; i < sb.length - 1; i++) sw.push((sb[i] + sb[i + 1]) / 2);
    mk(Wd, sb, { windows: sw.filter((z) => Math.abs(z - Wd / 2) > 2), doors: [Wd / 2] }, [DIM.wallX, 0], Math.PI / 2);
    mk(Wd, sb, { windows: sw }, [-DIM.wallX, 0], -Math.PI / 2);
    root.add(g); B.parts.walls = g;
  }

  // ---------- roofs ----------
  B.roofs = [];
  const addRoof = (o, name) => {
    const R = roofSurface(o);
    const top = new THREE.Mesh(R.geo, M.roof); top.castShadow = top.receiveShadow = true;
    const under = new THREE.Mesh(R.geo, M.under); under.receiveShadow = true;
    const F = roofFrame(R, { sEnd: o.frameEnd ?? 0.995 });
    const frame = new THREE.Mesh(F.geo, M.wood); frame.castShadow = true; frame.receiveShadow = true;
    const T = roofTrim(R, { ridge: o.ridge });
    const ridge = new THREE.Mesh(T.ridge, M.trim); ridge.castShadow = true;
    const fRaw = new THREE.Mesh(T.fascia, M.fasciaRaw), fPaint = new THREE.Mesh(T.fascia, M.fasciaPaint); fPaint.renderOrder = 2;
    const g = new THREE.Group(); g.add(frame, top, under, ridge, fRaw, fPaint); root.add(g);
    const r = { name, R, top, under, frame, F, ridge, fRaw, fPaint, group: g };
    B.roofs.push(r); return r;
  };
  const E = DIM.eave;
  // Main hall: one long roof, ridge along almost the whole length (drone footage), hip-and-gable end at the rear
  B.roofMain = addRoof({ outer: { x0: -28.4, x1: 10.8, z0: -15.4, z1: 15.4 }, inner: { x0: -21.6, x1: 4.0, z0: -0.05, z1: 0.05 }, yE: E, yT: DIM.ridge, p: 1.55, lift: 1.5, flare: 1.0, cornerLift: [1, 0.25, 0.25, 1], ridge: true, ns: 22 }, 'main');
  {
    // gablet (xieshan) triangle + bargeboards at the rear end of the main roof
    const g = new THREE.Group();
    const xg = -24.3, yb = 9.95, ya = DIM.ridge - 0.05, hw = 4.1;
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([xg, yb, -hw, xg, yb, hw, xg, ya, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 1, 1.2], 2));
    tri.computeVertexNormals();
    M.gable = new THREE.MeshStandardMaterial({ color: 0x3f8f78, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide });
    g.add(new THREE.Mesh(tri, M.gable));
    const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
    g.add(new THREE.Mesh(boxBetween(P3(xg - 0.15, ya + 0.15, 0), P3(xg - 0.15, yb - 0.2, -hw - 0.5), 0.3, 0.22), M.trim));
    g.add(new THREE.Mesh(boxBetween(P3(xg - 0.15, ya + 0.15, 0), P3(xg - 0.15, yb - 0.2, hw + 0.5), 0.3, 0.22), M.trim));
    g.add(new THREE.Mesh(boxBetween(P3(xg - 0.2, ya + 0.17, 0), P3(-21.4, ya + 0.17, 0), 0.5, 0.4), M.trim));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), M.gold); ball.position.set(xg - 0.2, ya + 0.65, 0);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.2, 8), M.gold); spike.position.set(xg - 0.2, ya + 1.3, 0);
    g.add(ball, spike); cast(g); root.add(g); B.parts.gablet = g;
  }
  B.roofFront = addRoof({ outer: { x0: 10.2, x1: 28.4, z0: -15.9, z1: 15.9 }, inner: { x0: 12.4, x1: 23.6, z0: -5.6, z1: 5.6 }, yE: E, yT: 8.3, p: 1.4, lift: 1.5, flare: 1.0, cornerLift: [0.25, 1, 1, 0.25], ns: 14 }, 'front');
  // tower tiers (centre x=18)
  const tc = 18;
  const sq = (h) => ({ x0: tc - h, x1: tc + h, z0: -h, z1: h });
  B.roofT1 = addRoof({ outer: sq(6.9), inner: sq(4.1), yE: 9.9, yT: 10.8, p: 1.3, lift: 1.1, flare: 0.8, R: 2.4, ns: 8 }, 't1');
  B.roofT2 = addRoof({ outer: sq(5.6), inner: sq(2.8), yE: 13.2, yT: 14.2, p: 1.3, lift: 1.2, flare: 0.8, R: 2.0, ns: 8 }, 't2');
  // top tier: hexagonal pavilion roof (drone footage / photos)
  const hex = (r) => [0, 1, 2, 3, 4, 5].map((k) => [tc + r * Math.cos(-k * Math.PI / 3), r * Math.sin(-k * Math.PI / 3)]);
  B.roofT3 = addRoof({ outerPoly: hex(4.9), innerPoly: hex(0.12), yE: 16.3, yT: 19.0, p: 1.9, lift: 1.7, flare: 1.0, R: 1.5, ns: 14, frameEnd: 0.97 }, 't3');

  // ---------- tower pavilions ----------
  {
    const parts = [];
    const pav = (half, y0, y1, ncol, balcony, name) => {
      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.BoxGeometry(half * 1.55, y1 - y0, half * 1.55), new THREE.MeshStandardMaterial({ color: 0x3a2a22, roughness: 0.8 }));
      core.position.set(tc, (y0 + y1) / 2, 0); g.add(core);
      // windows band on core
      const wt = wallTex(half * 1.55, y1 - y0, [], { windows: [half * 0.4, half * 1.15] });
      core.material = [0, 1, 2, 3, 4, 5].map((i) => (i === 2 || i === 3) ? new THREE.MeshStandardMaterial({ color: 0x6b2f22 }) : new THREE.MeshStandardMaterial({ map: wt, roughness: 0.85 }));
      const cg = new THREE.CylinderGeometry(0.13, 0.14, y1 - y0, 10); const cgs = [];
      for (let k = 0; k <= ncol; k++) { const u = -half + (2 * half * k) / ncol; for (const [x, z] of [[u, -half], [u, half], [-half, u], [half, u]]) { const c = cg.clone(); c.translate(tc + x, (y0 + y1) / 2, z); cgs.push(c); } }
      const colm = new THREE.Mesh(mergeGeometries(cgs), M.column); g.add(colm);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.6, 0.25, half * 2 + 0.6), M.wood); fl.position.set(tc, y0 + 0.12, 0); g.add(fl);
      if (balcony) {
        const rh = 1.0; const rails = [];
        for (const [x, z, ry] of [[0, -half, 0], [0, half, 0], [-half, 0, Math.PI / 2], [half, 0, Math.PI / 2]]) {
          const p = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, rh), M.lattice); p.position.set(tc + x, y0 + 0.25 + rh / 2, z); p.rotation.y = ry; g.add(p);
          const t = new THREE.Mesh(new THREE.BoxGeometry(ry ? 0.12 : half * 2, 0.1, ry ? half * 2 : 0.12), M.trim); t.position.set(tc + x, y0 + 0.25 + rh, z); g.add(t);
        }
      }
      // band under eaves
      const band = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.3, 0.45, half * 2 + 0.3), [0, 1, 2, 3, 4, 5].map(() => M.fasciaRaw));
      band.position.set(tc, y1 - 0.2, 0); g.add(band); g.userData.band = band;
      cast(g); root.add(g); parts.push(g); B.parts[name] = g; return g;
    };
    pav(5.5, 8.3, 9.9, 4, false, 'pav1');
    pav(4.0, 10.8, 13.2, 3, true, 'pav2');
    {
      // hexagonal top pavilion with lattice balustrade
      const g = new THREE.Group(), r = 3.05, y0 = 14.2, y1 = 16.3, h = y1 - y0;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.78, h, 6), new THREE.MeshStandardMaterial({ color: 0x4a2a20, roughness: 0.8 }));
      core.position.set(tc, (y0 + y1) / 2, 0); core.rotation.y = Math.PI / 6; g.add(core);
      const cgs = [];
      for (let k = 0; k < 6; k++) { const a = -k * Math.PI / 3; const c = new THREE.CylinderGeometry(0.13, 0.14, h, 10); c.translate(tc + r * Math.cos(a), (y0 + y1) / 2, r * Math.sin(a)); cgs.push(c); }
      g.add(new THREE.Mesh(mergeGeometries(cgs), M.column));
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.4, r + 0.4, 0.25, 6), M.wood); fl.position.set(tc, y0 + 0.12, 0); fl.rotation.y = Math.PI / 6; g.add(fl);
      const side = 2 * r * Math.sin(Math.PI / 6), ap = r * Math.cos(Math.PI / 6);
      for (let k = 0; k < 6; k++) {
        const a = -k * Math.PI / 3 - Math.PI / 6;
        const p = new THREE.Mesh(new THREE.PlaneGeometry(side, 0.95), M.lattice); p.position.set(tc + ap * Math.cos(a), y0 + 0.72, ap * Math.sin(a)); p.rotation.y = -a + Math.PI / 2; g.add(p);
        const t = new THREE.Mesh(new THREE.BoxGeometry(side, 0.1, 0.12), M.trim); t.position.set(tc + ap * Math.cos(a), y0 + 1.2, ap * Math.sin(a)); t.rotation.y = -a + Math.PI / 2; g.add(t);
      }
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.15, r + 0.15, 0.45, 6), M.fasciaRaw); band.position.set(tc, y1 - 0.2, 0); band.rotation.y = Math.PI / 6; g.add(band); g.userData.band = band;
      cast(g); root.add(g); B.parts.pav3 = g;
    }
    // finial: golden spheres + crescent
    const fg = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), M.gold); s1.position.set(tc, 19.25, 0);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), M.gold); s2.position.set(tc, 19.75, 0);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 8), M.gold); rod.position.set(tc, 19.8, 0);
    const cr = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 24, Math.PI * 1.35), M.gold); cr.position.set(tc, 20.75, 0); cr.rotation.z = -Math.PI * 0.18;
    fg.add(s1, s2, rod, cr); cast(fg); root.add(fg); B.parts.finial = fg;
  }

  // ---------- gate portal + compound ----------
  {
    const g = new THREE.Group();
    const yb = yellowBrickTex(); yb.repeat.set(4, 2);
    const ym = new THREE.MeshStandardMaterial({ map: yb, roughness: 0.9 });
    const gx = 47;
    const body = new THREE.Mesh(new THREE.BoxGeometry(6, 7.2, 17), ym); body.position.set(gx, 3.6, 0); g.add(body);
    // arch recess
    const sh = new THREE.Shape(); sh.moveTo(-2, 0); sh.lineTo(-2, 3.6); sh.quadraticCurveTo(-2, 5.6, 0, 6.2); sh.quadraticCurveTo(2, 5.6, 2, 3.6); sh.lineTo(2, 0); sh.lineTo(-2, 0);
    const arch = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: 0x2d241e, roughness: 1 }));
    arch.position.set(gx + 3.02, 0, 0); arch.rotation.y = Math.PI / 2; g.add(arch);
    const frm = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: 0xf3ecd8 })); frm.scale.set(1.15, 1.08, 1); frm.position.set(gx + 3.01, 0, 0); frm.rotation.y = Math.PI / 2; g.add(frm);
    const archB = arch.clone(); archB.position.x = gx - 3.02; archB.rotation.y = -Math.PI / 2; g.add(archB);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.4, 17.6), new THREE.MeshStandardMaterial({ color: 0xf2ead2 })); cornice.position.set(gx, 7.3, 0); g.add(cornice);
    for (const z of [-5.6, 5.6]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 1.4, 28), new THREE.MeshStandardMaterial({ color: 0xc9c3b2 })); drum.position.set(gx, 8.2, z);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9aa3a6, metalness: 0.5, roughness: 0.35 })); dome.position.set(gx, 8.9, z);
      g.add(drum, dome);
    }
    const tw = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3, 4.2), ym); tw.position.set(gx, 9, 0); g.add(tw);
    const pv = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 3.2), new THREE.MeshStandardMaterial({ color: 0x8a3b25 })); pv.position.set(gx, 11.7, 0); g.add(pv);
    const gsq = (h) => ({ x0: gx - h, x1: gx + h, z0: -h, z1: h });
    for (const [o, y0, y1, ii] of [[3.6, 10.5, 11.2, 2.2], [2.7, 12.8, 15.0, 0.08]]) {
      const R = roofSurface({ outer: gsq(o), inner: gsq(ii), yE: y0, yT: y1, p: 1.6, lift: 0.7, flare: 0.5, R: 1.4, ns: 10 });
      const m = new THREE.Mesh(R.geo, M.roof); const u = new THREE.Mesh(R.geo, M.under); g.add(m, u);
      const T = roofTrim(R, {}); g.add(new THREE.Mesh(T.ridge, M.trim), new THREE.Mesh(T.fascia, M.fasciaRaw));
    }
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), M.gold); sp.position.set(gx, 15.3, 0); g.add(sp);
    // compound walls
    const wm = new THREE.MeshStandardMaterial({ color: 0xe8e1cc, roughness: 0.95 });
    for (const [x, z, w, d] of [[gx, -19, 0.5, 21], [gx, 19, 0.5, 21], [4, -30, 86, 0.5], [4, 30, 86, 0.5], [-39, 0, 0.5, 60]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), wm); m.position.set(x, 1.1, z); g.add(m);
    }
    // long side buildings (from the reference model)
    for (const z of [-25.5, 25.5]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(60, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0xece5cf, roughness: 0.9 })); b.position.set(-2, 1.6, z); g.add(b);
      const R = roofSurface({ outer: { x0: -33.5, x1: 29.5, z0: z - 4.2, z1: z + 4.2 }, inner: { x0: -30, x1: 26, z0: z - 0.05, z1: z + 0.05 }, yE: 3.4, yT: 5.6, p: 1.3, lift: 0.4, flare: 0.3, ns: 6 });
      g.add(new THREE.Mesh(R.geo, M.roof), new THREE.Mesh(R.geo, M.under));
      const cgs = []; for (let i = 0; i < 20; i++) { const c = new THREE.CylinderGeometry(0.12, 0.13, 3.2, 8); c.translate(-31.5 + i * 3.2, 1.6, z - Math.sign(z) * 3.6); cgs.push(c); }
      const cm = new THREE.Mesh(mergeGeometries(cgs), new THREE.MeshStandardMaterial({ color: 0xb2432c, roughness: 0.6 })); g.add(cm);
    }
    // courtyard paving
    const pv2 = stoneTex(); pv2.repeat.set(12, 1.5);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), new THREE.MeshStandardMaterial({ map: pv2, roughness: 0.95 })); path.rotation.x = -Math.PI / 2; path.position.set(38.5, 0.03, 0); g.add(path);
    g.scale.x = -1; // undo the root mirror: gate and compound stay at +x
    cast(g); root.add(g); B.parts.gate = g;
  }

  // ---------- craftsmen + timber stacks (construction phase) ----------
  {
    const g = new THREE.Group(); const r = rng(3);
    const logGeo = new THREE.CylinderGeometry(0.2, 0.22, 7, 10); logGeo.rotateZ(Math.PI / 2);
    for (const [cx, cz] of [[33, 9], [33, -10], [-33, 8]]) {
      for (let k = 0; k < 14; k++) {
        const m = new THREE.Mesh(logGeo, M.wood); const row = Math.floor(k / 5), c = k % 5;
        m.position.set(cx, 0.22 + row * 0.38, cz + (c - 2) * 0.46 + row * 0.2); g.add(m);
      }
    }
    const robe = [0x3b3f4a, 0x5a3d2b, 0x2f4a3d, 0x6b5b45, 0x4a4a52];
    B.workers = [];
    const spots = [[31.5, 7], [31, 10.5], [34.5, 12], [31.6, -8.5], [34.5, -12.5], [-31.5, 6.5], [-34.5, 10.5], [24, 16.5], [-10, 16.6]];
    spots.forEach(([x, z], i) => {
      const w = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.33, 1.25, 10), new THREE.MeshStandardMaterial({ color: robe[i % 5], roughness: 0.95 })); body.position.y = 0.63;
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.24, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0x9b7b3c })); belt.position.y = 0.85;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshStandardMaterial({ color: 0xb98a68, roughness: 0.7 })); head.position.y = 1.43;
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.1, 12), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xf0ece0 : 0x2a2a2a })); hat.position.y = 1.53;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6), body.material); arm.position.set(0.22, 1.05, 0.12); arm.rotation.x = -0.9;
      const arm2 = arm.clone(); arm2.position.x = -0.22;
      w.add(body, belt, head, hat, arm, arm2);
      w.position.set(x, 0, z); w.rotation.y = r() * 6; w.userData.ph = r() * 6; g.add(w); B.workers.push(w);
    });
    cast(g); root.add(g); B.parts.site = g;
  }
  return B;
}

// ---------------------------------------------------------------------------------------
// Construction timeline: sets the state of the model for time t (seconds).
// ---------------------------------------------------------------------------------------
const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = new THREE.Vector3(), _P = new THREE.Vector3(), _C = new THREE.Color();
export function updateMosque(B, t, T, opt = {}) {
  const P = B.parts;
  // plan lines
  const pl = P.plan;
  const pp = seg(t, T.plan[0], T.plan[1]);
  const pf = eout(seg(t, T.platform[0], T.platform[1]));
  pl.lines.forEach((m, i) => {
    const k = seg(pp, i / pl.lines.length * 0.6, i / pl.lines.length * 0.6 + 0.4);
    const { a, b, w, len } = m.userData;
    m.visible = k > 0 && t < T.planOff[1];
    const L = len * eout(k);
    const d = new THREE.Vector3().subVectors(b, a).normalize();
    m.position.set(a.x + d.x * L / 2, 0.56, a.z + d.z * L / 2);
    m.scale.set(Math.max(L, 0.001), w, 1);
    m.material.opacity = 0.9 * (1 - seg(t, T.planOff[0], T.planOff[1]));
    m.position.y = 0.06 + 0.5 * pf;
  });
  // platform rises out of the ground
  P.platform.visible = pf > 0; P.platform.position.y = -0.55 * (1 - pf);
  // plinths & columns
  const cols = B.cols, n = cols.length;
  B.colOrder.forEach((ci, k) => {
    const c = cols[ci];
    const kp = seg(t, T.plinths[0] + (k / n) * (T.plinths[1] - T.plinths[0] - 0.4), T.plinths[0] + (k / n) * (T.plinths[1] - T.plinths[0] - 0.4) + 0.4);
    const s = kp <= 0 ? 0.0001 : eback(kp);
    _M.compose(_P.set(c.x, 0.5, c.z), _Q.identity(), _S.set(s, s, s)); P.plinths.setMatrixAt(ci, _M);
    const kc = seg(t, T.columns[0] + (k / n) * (T.columns[1] - T.columns[0] - 0.7), T.columns[0] + (k / n) * (T.columns[1] - T.columns[0] - 0.7) + 0.7);
    const drop = (1 - eout(kc)) * 9;
    const sc = kc <= 0 ? 0.0001 : 1;
    _M.compose(_P.set(c.x, DIM.base + drop, c.z), _Q.identity(), _S.set(c.r * sc, c.h * sc, c.r * sc)); P.columns.setMatrixAt(ci, _M);
    // highlight
    let hl = 0;
    if (opt.hlAll) hl = opt.hlAll; if (opt.hlGallery && c.g) hl = Math.max(hl, opt.hlGallery);
    _C.setRGB(1, 1, 1).lerp(_C.clone().setRGB(2.2, 1.6, 0.5), hl);
    P.columns.setColorAt(ci, _C);
  });
  P.plinths.instanceMatrix.needsUpdate = true; P.columns.instanceMatrix.needsUpdate = true; P.columns.instanceColor.needsUpdate = true;
  // column paint: raw spruce -> painted red-brown
  const paint = sm(seg(t, T.paint[0], T.paint[1]));
  B.mats.column.color.setRGB(1, 1, 1).lerp(_C.setRGB(0.6, 0.17, 0.15), paint);
  B.mats.colBase.opacity = paint; P.colBase.visible = paint > 0;
  // beams slide down into place
  const nb = B.beams.length;
  B.beams.forEach((m, i) => {
    const order = i < 4 ? i * 0.25 : i;
    const k = seg(t, T.beams[0] + (order / nb) * (T.beams[1] - T.beams[0] - 0.6), T.beams[0] + (order / nb) * (T.beams[1] - T.beams[0] - 0.6) + 0.6);
    m.visible = k > 0; m.position.y = (1 - eout(k)) * 4;
  });
  B.archBands.forEach((m) => { m.material.opacity = paint; m.visible = paint > 0; });
  // dougong sets
  {
    const { raw, paint: pm } = P.dougong; const sets = B.dgSets; const ns = sets.length;
    sets.forEach((s, i) => {
      const k = seg(t, T.dougong[0] + (i / ns) * (T.dougong[1] - T.dougong[0] - 0.5), T.dougong[0] + (i / ns) * (T.dougong[1] - T.dougong[0] - 0.5) + 0.5);
      const sc = k <= 0 ? 0.0001 : eback(k);
      _Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.ry);
      _M.compose(_P.set(s.x, s.y + (1 - eout(k)) * 1.5, s.z), _Q, _S.set(sc, sc, sc)); raw.setMatrixAt(i, _M); pm.setMatrixAt(i, _M);
    });
    raw.instanceMatrix.needsUpdate = true; pm.instanceMatrix.needsUpdate = true;
    B.mats.dgPaint.opacity = paint; pm.visible = paint > 0;
  }
  // roofs: frame (rafters) then cover rows from eave upward
  for (const r of B.roofs) {
    const tm = T.roofs[r.name];
    const kf = seg(t, tm.frame[0], tm.frame[1]);
    r.frame.visible = kf > 0;
    r.frame.geometry.setDrawRange(0, Math.ceil(r.F.count * kf) * 36);
    const kc = seg(t, tm.cover[0], tm.cover[1]);
    const rows = Math.ceil(r.R.ns * sm(kc));
    r.top.visible = r.under.visible = kc > 0;
    r.top.geometry.setDrawRange(0, rows * r.R.triPerRow * 3);
    r.ridge.visible = kc >= 1;
    r.fRaw.visible = kc > 0.05; r.fPaint.visible = paint > 0;
  }
  B.mats.fasciaPaint.opacity = paint;
  { const tm = T.roofs.main.cover; const k = eout(seg(t, tm[1] - 0.4, tm[1] + 0.3)); P.gablet.visible = k > 0; P.gablet.scale.setScalar(Math.max(k, 0.001)); P.gablet.position.set(-24.3 * (1 - k), DIM.ridge * (1 - k), 0); }
  // tower pavilions rise
  for (const [name, a] of [['pav1', T.pav[0]], ['pav2', T.pav[1]], ['pav3', T.pav[2]]]) {
    const k = eout(seg(t, a, a + 0.9)); P[name].visible = k > 0; P[name].position.y = -(1 - k) * 3.5;
  }
  { const k = eback(seg(t, T.finial, T.finial + 0.6)); P.finial.visible = k > 0; P.finial.position.y = (1 - k) * 2; }
  // walls emerge from the platform
  { const k = eout(seg(t, T.walls[0], T.walls[1])); P.walls.visible = k > 0; P.walls.position.y = -5.2 * (1 - k); }
  // gate + compound
  { const k = eout(seg(t, T.gate[0], T.gate[1])); P.gate.visible = k > 0; P.gate.position.y = -16 * (1 - k); }
  // construction site
  P.site.visible = t >= T.site[0] && t < T.site[1];
  B.workers.forEach((w, i) => { w.children[4].rotation.x = -0.9 + 0.35 * Math.sin(t * 3 + w.userData.ph); w.children[5].rotation.x = -0.9 + 0.35 * Math.sin(t * 3 + w.userData.ph + 1.5); });
}
