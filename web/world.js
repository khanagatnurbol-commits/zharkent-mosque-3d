import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeNoise, rng } from './util.js';
import { groundTex } from './textures.js';

const N = makeNoise(21);

export function buildWorld(scene, renderer) {
  const W = {};
  // ---------- sky + sun ----------
  const sky = new Sky(); sky.scale.setScalar(20000); scene.add(sky);
  const su = sky.material.uniforms;
  su.turbidity.value = 2.5; su.rayleigh.value = 1.8; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.82;
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 400;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun); scene.add(sun.target);
  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6b5a40, 0.55); scene.add(hemi);
  W.sky = sky; W.sun = sun; W.hemi = hemi;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envCache = {};
  W.setSun = (elevDeg, azDeg, warm = 0) => {
    const phi = THREE.MathUtils.degToRad(90 - elevDeg), th = THREE.MathUtils.degToRad(azDeg);
    const v = new THREE.Vector3().setFromSphericalCoords(1, phi, th);
    su.sunPosition.value.copy(v);
    sun.position.copy(v).multiplyScalar(200); sun.target.position.set(0, 0, 0);
    sun.color.setRGB(1, 0.95 - 0.17 * warm, 0.86 - 0.36 * warm);
    sun.intensity = 3.2 - 0.6 * warm;
    const key = `${elevDeg.toFixed(1)}_${azDeg.toFixed(1)}`;
    if (!envCache[key]) {
      const s2 = new THREE.Scene(); const sk = new Sky(); sk.scale.setScalar(1000);
      Object.keys(su).forEach((k) => { if (sk.material.uniforms[k].value?.copy) sk.material.uniforms[k].value.copy(su[k].value); else sk.material.uniforms[k].value = su[k].value; });
      s2.add(sk); envCache[key] = pmrem.fromScene(s2, 0.02).texture;
    }
    scene.environment = envCache[key];
  };
  scene.fog = new THREE.FogExp2(0xc9d6e0, 0.00022);

  // ---------- ground ----------
  const gt = groundTex(); gt.repeat.set(260, 260);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(4200, 64), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  W.ground = ground;

  // ---------- mountains (Zhetysu / Dzungarian Alatau to the north) ----------
  {
    const rs = 46, as = 300, pos = [], col = [], idx = [];
    for (let i = 0; i <= rs; i++) {
      const r = 1700 + (i / rs) * 5200;
      for (let j = 0; j <= as; j++) {
        const a = (j / as) * Math.PI * 2;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const north = Math.max(0, -Math.sin(a)); // -z is north
        const amp = 220 + 1900 * Math.pow(north, 1.5);
        const ramp = Math.min(1, (r - 1700) / 1600);
        const rid = 1 - Math.abs(N.fbm(x / 1400, z / 1400, 5) * 2 - 1);
        const h = amp * ramp * (0.25 + 0.95 * Math.pow(rid, 1.6)) * (0.8 + 0.4 * N(x / 3000, z / 3000));
        pos.push(x, h - 5, z);
        const sn = N(x / 120, z / 120) * 200;
        let c;
        if (h + sn > 1250) c = [0.93, 0.95, 0.98];
        else if (h > 450) c = [0.42, 0.40, 0.38];
        else c = [0.36, 0.40, 0.27];
        col.push(...c);
      }
    }
    for (let i = 0; i < rs; i++) for (let j = 0; j < as; j++) {
      const a = i * (as + 1) + j, b = a + 1, c = a + as + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
    scene.add(m); W.mountains = m;
  }

  // ---------- town around the compound ----------
  {
    const r = rng(11);
    const bodies = [];
    for (let bx = -480; bx <= 480; bx += 44) for (let bz = -420; bz <= 420; bz += 40) {
      for (let k = 0; k < 4; k++) {
        const x = bx + (r() - 0.5) * 30, z = bz + (r() - 0.5) * 26;
        if (Math.abs(x) < 100 && Math.abs(z) < 75) continue;
        if (Math.hypot(x, z) > 520 * (0.8 + 0.3 * r())) continue;
        if (Math.abs(z - 62) < 7 || Math.abs(x + 90) < 7) continue; // streets
        const w = 7 + r() * 8, d = 6 + r() * 6, h = 3 + r() * 2.2;
        bodies.push({ x, z, w, d, h, rot: (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.06, c: r() });
      }
    }
    const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0);
    const rg = new THREE.CylinderGeometry(0, 0.75, 1, 4, 1); rg.rotateY(Math.PI / 4); rg.translate(0, 0.5, 0);
    const bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ roughness: 0.9 }), bodies.length);
    const rm = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.2 }), bodies.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
    const wallCols = [0xd9d2c0, 0xcdbf9f, 0xc2b08e, 0xe0ded6, 0xb4a283];
    const roofCols = [0x8a8e8c, 0x6f7d74, 0x8a6656, 0x7a7c7b];
    bodies.forEach((b, i) => {
      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
      M.compose(P.set(b.x, 0, b.z), Q, S.set(b.w, b.h, b.d)); bm.setMatrixAt(i, M);
      bm.setColorAt(i, C.set(wallCols[Math.floor(b.c * 5)]));
      M.compose(P.set(b.x, b.h, b.z), Q, S.set(b.w * 1.4, 1.6 + b.c, b.d * 1.4)); rm.setMatrixAt(i, M);
      rm.setColorAt(i, C.set(roofCols[Math.floor(b.c * 7) % 4]));
    });
    bm.castShadow = true; bm.receiveShadow = true; rm.castShadow = true;
    scene.add(bm, rm); W.town = [bm, rm];
  }

  // ---------- trees: poplars + round trees ----------
  W.trees = makeTrees(scene);
  // ---------- spruce forest (Tian-Shan spruce) ----------
  W.forest = makeForest(scene);
  return W;
}

function foliageGeo(detail = 2, seed = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const n = makeNoise(seed); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const k = 0.8 + 0.42 * n.fbm(v.x * 2.6 + 5, v.y * 2.6 + v.z * 2.6, 4);
    v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

function makeTrees(scene) {
  const r = rng(5); const list = [];
  // poplar rows along streets and compound edges
  // poplar lines along the compound's back and far streets (Zharkent is known for its poplars)
  for (let x = -260; x <= 40; x += 8) { list.push({ x, z: -46 + r() * 2, t: 'p' }); }
  for (let z = -300; z <= 60; z += 8) { list.push({ x: -56 + r() * 2, z, t: 'p' }); }
  for (let x = -400; x <= 400; x += 9) { list.push({ x, z: -150 + r() * 2, t: 'p' }); }
  for (let i = 0; i < 700; i++) {
    const x = (r() - 0.5) * 1100, z = (r() - 0.5) * 1000;
    if (Math.abs(x) < 80 && Math.abs(z) < 50) continue;
    if (x > 0 && z > 0 && x < 330 && z < 330) continue; // keep the camera corridor clear
    if (Math.hypot(x, z) < 170) continue;
    list.push({ x, z, t: r() < 0.4 ? 'p' : 'r' });
  }
  // a few garden trees in the courtyard (front yard and behind the hall)
  for (const [x, z] of [[34, 17.5], [38, -17.5], [41, 15.5], [-34, 14], [-35, -12], [-36, 2]]) list.push({ x, z, t: 'r', s: 0.55 });
  const fol = foliageGeo(4, 3);
  const pop = list.filter((t) => t.t === 'p'), rnd = list.filter((t) => t.t === 'r');
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f6e35, roughness: 0.85 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 1 });
  const trunk = new THREE.CylinderGeometry(0.25, 0.4, 1, 6); trunk.translate(0, 0.5, 0);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  const pm = new THREE.InstancedMesh(fol, leafMat, pop.length + rnd.length);
  const tm = new THREE.InstancedMesh(trunk, trunkMat, pop.length + rnd.length);
  let i = 0;
  for (const t of pop) {
    const h = 16 + r() * 10;
    M.compose(P.set(t.x, h * 0.55, t.z), Q.identity(), S.set(2.2 + r(), h * 0.5, 2.2 + r())); pm.setMatrixAt(i, M);
    pm.setColorAt(i, C.setHSL(0.24 + r() * 0.04, 0.4, 0.26 + r() * 0.08));
    M.compose(P.set(t.x, 0, t.z), Q, S.set(1, h * 0.3, 1)); tm.setMatrixAt(i, M); i++;
  }
  for (const t of rnd) {
    const s = (t.s ?? 1) * (3.5 + r() * 3);
    M.compose(P.set(t.x, s * 1.5, t.z), Q.setFromEuler(new THREE.Euler(0, r() * 6, 0)), S.set(s, s * 0.9, s)); pm.setMatrixAt(i, M);
    pm.setColorAt(i, C.setHSL(0.22 + r() * 0.06, 0.45, 0.25 + r() * 0.1));
    M.compose(P.set(t.x, 0, t.z), Q.identity(), S.set(0.8, s * 1.1, 0.8)); tm.setMatrixAt(i, M); i++;
  }
  pm.castShadow = true; tm.castShadow = true; pm.receiveShadow = true;
  scene.add(pm, tm);
  return [pm, tm];
}

export function spruceGeo(seed = 1) {
  const r = rng(seed); const parts = [];
  const tiers = 9;
  for (let i = 0; i < tiers; i++) {
    const y0 = 0.12 + (i / tiers) * 0.78, rad = 0.2 * (1 - i / tiers) + 0.02, h = 0.22;
    const c = new THREE.ConeGeometry(rad, h, 9, 1, true);
    const p = c.attributes.position;
    for (let k = 0; k < p.count; k++) { if (p.getY(k) < 0) { p.setX(k, p.getX(k) * (0.85 + r() * 0.3)); p.setZ(k, p.getZ(k) * (0.85 + r() * 0.3)); p.setY(k, p.getY(k) - r() * 0.03); } }
    c.translate(0, y0 + h / 2, 0); c.deleteAttribute('uv'); parts.push(c);
  }
  const tr = new THREE.CylinderGeometry(0.008, 0.022, 0.4, 5); tr.translate(0, 0.2, 0); tr.deleteAttribute('uv');
  const colored = parts.map((g) => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n).fill(0).flatMap(() => [0.025, 0.065, 0.035]), 3)); return g; });
  const n = tr.attributes.position.count;
  tr.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n).fill(0).flatMap(() => [0.09, 0.05, 0.03]), 3));
  const g = mergeGeometries([...colored.map((x) => x.toNonIndexed()), tr.toNonIndexed()]);
  g.computeVertexNormals();
  return g;
}

function makeForest(scene) {
  // a Tian-Shan spruce grove at the foot of the mountains (used for the "material" shot)
  const r = rng(77); const g = spruceGeo(3);
  const cx = -900, cz = -1150, n = 900;
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  for (let i = 0; i < n; i++) {
    let x, z;
    do { x = cx + (r() - 0.5) * 520; z = cz + (r() - 0.5) * 420; } while (Math.hypot(x - (cx + 60), z - (cz + 150)) < 14);
    const h = 22 + r() * 18;
    M.compose(P.set(x, 0, z), Q.setFromEuler(new THREE.Euler(0, r() * 6, 0)), S.set(h * (0.9 + r() * 0.3), h, h * (0.9 + r() * 0.3)));
    m.setMatrixAt(i, M); m.setColorAt(i, C.setHSL(0, 0, 0.8 + r() * 0.4));
  }
  m.castShadow = true; m.receiveShadow = true; scene.add(m);
  return { mesh: m, center: new THREE.Vector3(cx, 0, cz) };
}
