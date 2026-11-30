import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { woodTex, roofTex } from './textures.js';
import { seg, eio, eout, sm, clamp } from './util.js';

// "Exploded view" studio scene: column + mortise-and-tenon + cross-lapped dougong arms + wooden pegs.
export function buildDetail(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x15181c);
  scene.fog = new THREE.Fog(0x15181c, 9, 22);
  const D = { scene, parts: [], labels: [] };

  const key = new THREE.DirectionalLight(0xffe2b8, 3.0); key.position.set(4, 7, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3, near: 1, far: 20 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  const rim = new THREE.DirectionalLight(0x9cc4ff, 1.6); rim.position.set(-5, 3, -4);
  const fill = new THREE.HemisphereLight(0xcfd8e6, 0x2a2420, 0.7);
  scene.add(key, rim, fill);
  // floor with technical grid
  const gc = document.createElement('canvas'); gc.width = gc.height = 512; const g2 = gc.getContext('2d');
  g2.fillStyle = '#1b1f24'; g2.fillRect(0, 0, 512, 512); g2.strokeStyle = 'rgba(214,178,94,0.35)'; g2.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) { g2.beginPath(); g2.moveTo(i, 0); g2.lineTo(i, 512); g2.moveTo(0, i); g2.lineTo(512, i); g2.stroke(); }
  g2.strokeStyle = 'rgba(214,178,94,0.12)'; g2.lineWidth = 1;
  for (let i = 0; i <= 512; i += 16) { g2.beginPath(); g2.moveTo(i, 0); g2.lineTo(i, 512); g2.moveTo(0, i); g2.lineTo(512, i); g2.stroke(); }
  const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(12, 12); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const wood = new THREE.MeshStandardMaterial({ map: woodTex([214, 178, 128], 1, 1, 12), roughness: 0.72 });
  const woodD = new THREE.MeshStandardMaterial({ map: woodTex([186, 146, 98], 1, 1, 14), roughness: 0.75 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x8f8b84, roughness: 0.9 });
  const peg = new THREE.MeshStandardMaterial({ map: woodTex([150, 104, 62], 1, 1, 15), roughness: 0.7 });
  const rt = roofTex(); rt.map.repeat.set(1, 1);
  const roofM = new THREE.MeshStandardMaterial({ map: rt.map, bumpMap: rt.bump, roughness: 0.45, metalness: 0.3 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xffcf6a, transparent: true, opacity: 0, toneMapped: false });

  const root = new THREE.Group(); scene.add(root);
  // part helper: geometry in assembled position; explode = offset vector; order = assembly order
  const part = (geo, mat, explode, order, label, labelOffset) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), edgeMat); m.add(e);
    root.add(m);
    const p = { m, explode: new THREE.Vector3(...explode), order, label, labelOffset: labelOffset ? new THREE.Vector3(...labelOffset) : null };
    geo.computeBoundingBox(); p.center = geo.boundingBox.getCenter(new THREE.Vector3());
    D.parts.push(p); return p;
  };
  const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
  // boxy UVs scaled so the grain is visible
  const fixUV = (g) => { const p = g.attributes.position, n = g.attributes.normal, uv = []; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); uv.push(ax > 0.5 ? p.getZ(i) * 0.7 : p.getX(i) * 0.7, ay > 0.5 ? p.getZ(i) * 0.7 : p.getY(i) * 0.9); } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
  const merge = (gs) => fixUV(mergeGeometries(gs.map((g) => g.toNonIndexed())));

  // 1. stone plinth
  part(box(0.9, 0.45, 0.9, 0, 0.225, 0), stone, [0, 0, 0], 0, 'ТАС ТҰҒЫР', [0.6, 0.1, 0.4]);
  // 2. column with top tenon
  const colTop = 2.75;
  {
    const c = new THREE.CylinderGeometry(0.24, 0.26, colTop - 0.45, 24); c.translate(0, 0.45 + (colTop - 0.45) / 2, 0);
    const tn = box(0.16, 0.26, 0.16, 0, colTop + 0.13, 0);
    const cu = fixUV(mergeGeometries([c.toNonIndexed(), tn.toNonIndexed()]));
    part(cu, wood, [0, 0.35, 0], 1, 'БАҒАНА', [0.45, -0.8, 0.2]);
  }
  // 3. architrave beam along X with a through-mortise (hole) for the tenon
  const by = colTop, bh = 0.34, bw = 0.26, hole = 0.17;
  part(merge([box(1.3, bh, bw, -0.65 - hole / 2 + 0.0, by + bh / 2, 0).translate(0, 0, 0), box(1.3, bh, bw, 0.65 + hole / 2, by + bh / 2, 0), box(hole, bh, (bw - hole) / 2, 0, by + bh / 2, (bw + hole) / 4), box(hole, bh, (bw - hole) / 2, 0, by + bh / 2, -(bw + hole) / 4)]),
    woodD, [0, 0.9, 0], 2, 'АРҚАЛЫҚ · ОЙЫҚ', [1.0, 0.15, 0.2]);
  // 4. wooden pegs (instead of metal nails)
  const pegGeo = (x, y, z) => { const g = new THREE.CylinderGeometry(0.035, 0.035, 0.42, 12); g.translate(x, y, z); return g; };
  part(fixUV(pegGeo(0.5, by + 0.35, 0)), peg, [0, 1.6, 0], 3, 'АҒАШ ТЫҒЫН', [0.25, 0.25, 0.1]);
  part(fixUV(pegGeo(-0.5, by + 0.35, 0)), peg, [0, 1.6, 0], 3, null);
  // 5. lu-dou (large block) with cross groove
  const ly = by + bh;
  {
    const base = new THREE.CylinderGeometry(0.36, 0.27, 0.2, 4, 1); base.rotateY(Math.PI / 4); base.translate(0, ly + 0.1, 0);
    const gs = [base]; const q = 0.11, s = 0.255 - q / 2 - 0.02;
    for (const [x, z] of [[s, s], [-s, s], [s, -s], [-s, -s]]) gs.push(box(0.2, 0.14, 0.2, x * 0.9, ly + 0.27, z * 0.9));
    part(merge(gs), wood, [0, 1.25, 0], 4, 'ДОУ · тірек блок', [0.55, 0.05, 0.3]);
  }
  // 6. first-tier gong arms, cross-lapped (notch top / notch bottom)
  const ay = ly + 0.2, ah = 0.24, aw = 0.15;
  const armShape = (L, notchTop) => {
    const s = new THREE.Shape(); const h = ah, n = aw + 0.01;
    s.moveTo(-L / 2, h * 0.45); s.quadraticCurveTo(-L / 2 + 0.05, 0, -L / 2 + 0.22, 0);
    if (!notchTop) { s.lineTo(-n / 2, 0); s.lineTo(-n / 2, h / 2); s.lineTo(n / 2, h / 2); s.lineTo(n / 2, 0); }
    s.lineTo(L / 2 - 0.22, 0); s.quadraticCurveTo(L / 2 - 0.05, 0, L / 2, h * 0.45); s.lineTo(L / 2, h);
    if (notchTop) { s.lineTo(n / 2, h); s.lineTo(n / 2, h / 2); s.lineTo(-n / 2, h / 2); s.lineTo(-n / 2, h); }
    s.lineTo(-L / 2, h); s.lineTo(-L / 2, h * 0.45);
    const g = new THREE.ExtrudeGeometry(s, { depth: aw, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -aw / 2);
    return g;
  };
  { const g = armShape(1.5, true); g.translate(0, ay, 0); part(fixUV(g), woodD, [0, 1.9, 0], 5, 'ГУН · иін', [0.9, 0.1, 0]); }
  { const g = armShape(1.5, false); g.rotateY(Math.PI / 2); g.translate(0, ay, 0); part(fixUV(g), woodD, [0, 2.35, 0], 5, null); }
  // 7. small dou blocks on arm ends
  const sdy = ay + ah;
  const smallDou = (x, z) => { const b = new THREE.CylinderGeometry(0.17, 0.12, 0.16, 4, 1); b.rotateY(Math.PI / 4); b.translate(x, sdy + 0.08, z); return b; };
  part(merge([smallDou(-0.6, 0), smallDou(0.6, 0), smallDou(0, 0.6), smallDou(0, -0.6), smallDou(0, 0)]), wood, [0, 2.8, 0], 6, null);
  // 8. second tier arms (longer, cantilever outward along +Z)
  const a2 = sdy + 0.16;
  { const g = armShape(2.1, true); g.translate(0, a2, 0); part(fixUV(g), woodD, [0, 3.3, 0], 7, null); }
  { const g = armShape(2.4, false); g.rotateY(Math.PI / 2); g.translate(0, a2, 0.25); part(fixUV(g), woodD, [0, 3.75, 0], 7, null); }
  const s2y = a2 + ah;
  part(merge([smallDou(-0.9, 0).translate(0, s2y - sdy, 0), smallDou(0.9, 0).translate(0, s2y - sdy, 0), smallDou(0, 1.25).translate(0, s2y - sdy, 0), smallDou(0, -0.8).translate(0, s2y - sdy, 0)]), wood, [0, 4.1, 0], 8, null);
  // 9. purlins (round) on top
  const py = s2y + 0.16;
  { const g = new THREE.CylinderGeometry(0.15, 0.15, 3.2, 20); g.rotateZ(Math.PI / 2); g.translate(0, py + 0.15, 1.25); part(fixUV(g), woodD, [0, 4.6, 0.5], 9, 'АРҚАЛЫҚ (ПРОГОН)', [1.4, 0.2, 0]); }
  { const g = new THREE.CylinderGeometry(0.15, 0.15, 3.2, 20); g.rotateZ(Math.PI / 2); g.translate(0, py + 0.15, -0.8); part(fixUV(g), woodD, [0, 4.6, -0.5], 9, null); }
  // 10. rafters + roof sheet
  const rafters = [];
  for (let i = -3; i <= 3; i++) { const g = new THREE.BoxGeometry(0.11, 0.13, 3.4); g.rotateX(-0.36); g.translate(i * 0.45, py + 0.55, 0.15); rafters.push(g); }
  part(merge(rafters), wood, [0, 5.2, 0], 10, null);
  { const g = new THREE.BoxGeometry(3.3, 0.05, 3.5); g.rotateX(-0.36); g.translate(0, py + 0.7, 0.12); part(g, roofM, [0, 5.8, 0], 11, 'ШАТЫР', [1.5, 0.3, 0]); }

  // load-path particles (gold): from the roof sheet down to the column and plinth
  const path = [[1.2, py + 0.9, 1.4], [0.9, s2y + 0.1, 1.25], [0, sdy + 0.1, 0.6], [0, ly + 0.2, 0], [0, by + 0.2, 0], [0, 1.6, 0], [0, 0.3, 0]];
  const path2 = path.map(([x, y, z], i) => (i < 3 ? [-x, y, -z * 0.7] : [x, y, z]));
  const curves = [path, path2].map((pp) => new THREE.CatmullRomCurve3(pp.map((p) => new THREE.Vector3(...p))));
  const tubeMat = new THREE.MeshBasicMaterial({ color: 0xffc95a, transparent: true, opacity: 0, toneMapped: false, depthTest: false });
  curves.forEach((c) => { const t = new THREE.Mesh(new THREE.TubeGeometry(c, 80, 0.018, 6), tubeMat); t.renderOrder = 10; root.add(t); });
  const dots = [];
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, toneMapped: false, depthTest: false });
  for (let i = 0; i < 16; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), dotMat); d.renderOrder = 11; root.add(d); dots.push({ d, c: curves[i % 2], ph: i / 16 }); }
  // glow halo for the dots
  D.flow = { tubeMat, dotMat, dots };
  D.edgeMat = edgeMat;
  D.root = root;
  return D;
}

// t: local seconds since the start of the detail segment (0..~7)
export function updateDetail(D, t, len) {
  // explode 0.3..1.8, hold, assemble 3.0..5.6 in order, then load flow
  const ex = eio(seg(t, 0.2, 1.7));
  const maxOrder = 11;
  D.parts.forEach((p) => {
    const a0 = 2.9 + (p.order / maxOrder) * 2.2;
    const asm = eout(seg(t, a0, a0 + 0.55));
    const k = ex * (1 - asm);
    p.m.position.copy(p.explode).multiplyScalar(k * 0.5);
    p.k = k;
  });
  D.edgeMat.opacity = 0.75 * sm(seg(t, 0.6, 1.4)) * (1 - sm(seg(t, 5.2, 5.9)));
  const fl = sm(seg(t, 5.3, 5.9));
  D.flow.tubeMat.opacity = 0.55 * fl; D.flow.dotMat.opacity = fl;
  D.flow.dots.forEach((o) => { const u = ((t * 0.55 + o.ph) % 1); o.d.position.copy(o.c.getPoint(u)); });
  D.root.rotation.y = -0.5 + t * 0.06;
}
