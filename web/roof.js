import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Lofted Chinese-style roof: concave profile from an outer eave rectangle to an inner
// top rectangle (ridge / tower base / apex) with up-turned flared corners.
export function roofSurface(o) {
  const { outer: O, inner: I, yE, yT } = o;
  const p = o.p ?? 1.7, ns = o.ns ?? 18, lift = o.lift ?? 1.2, flare = o.flare ?? 0.8, R = o.R ?? 3.2;
  // corners in order: c0=(x0,z1) c1=(x1,z1) c2=(x1,z0) c3=(x0,z0) ; sides k: c_k -> c_{k+1}
  // or arbitrary polygons (o.outerPoly / o.innerPoly, same vertex count) e.g. hexagonal pavilion roofs
  const oc = o.outerPoly ?? [[O.x0, O.z1], [O.x1, O.z1], [O.x1, O.z0], [O.x0, O.z0]];
  const ic = o.innerPoly ?? [[I.x0, I.z1], [I.x1, I.z1], [I.x1, I.z0], [I.x0, I.z0]];
  const NC = oc.length;
  const cl = o.cornerLift ?? new Array(NC).fill(1);
  const cx = oc.reduce((a, c) => a + c[0], 0) / NC, cz = oc.reduce((a, c) => a + c[1], 0) / NC;
  const dirs = oc.map(([x, z]) => { const v = new THREE.Vector2(x - cx, z - cz).normalize(); return v; });
  const sides = [];
  for (let k = 0; k < NC; k++) {
    const a = oc[k], b = oc[(k + 1) % NC];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    sides.push({ k, a, b, ia: ic[k], ib: ic[(k + 1) % NC], len, n: Math.max(6, Math.round(len * 1.6)),
      dir: new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize() });
  }
  const point = (side, u, s) => {
    const { a, b, ia, ib, len, k } = side;
    const ox = a[0] + (b[0] - a[0]) * u, oz = a[1] + (b[1] - a[1]) * u;
    const ix = ia[0] + (ib[0] - ia[0]) * u, iz = ia[1] + (ib[1] - ia[1]) * u;
    let x = ox + (ix - ox) * s, z = oz + (iz - oz) * s;
    let y = yE + (yT - yE) * Math.pow(s, p);
    const wa = Math.exp(-Math.pow((u * len) / R, 2)) * cl[k];
    const wb = Math.exp(-Math.pow(((1 - u) * len) / R, 2)) * cl[(k + 1) % NC];
    const f = Math.pow(1 - s, 2.2);
    y += lift * Math.max(wa, wb) * f;
    const da = dirs[k], db = dirs[(k + 1) % NC];
    x += (da.x * wa + db.x * wb) * flare * f; z += (da.y * wa + db.y * wb) * flare * f;
    return new THREE.Vector3(x, y, z);
  };
  const pos = [], uv = [], idx = [];
  const cols = [];
  for (const sd of sides) for (let j = 0; j <= sd.n; j++) cols.push([sd, j / sd.n]);
  const nc = cols.length;
  for (let i = 0; i <= ns; i++) {
    const s = i / ns;
    for (const [sd, u] of cols) {
      const P = point(sd, u, s);
      pos.push(P.x, P.y, P.z);
      uv.push((P.x * sd.dir.x + P.z * sd.dir.y) / 4.0, s * 3.0);
    }
  }
  let triPerRow = 0;
  for (let i = 0; i < ns; i++) {
    let c = 0;
    for (const sd of sides) {
      for (let j = 0; j < sd.n; j++) {
        const a = i * nc + c + j, b = a + 1, d = a + nc, e = b + nc;
        idx.push(a, d, b, b, d, e);
        if (i === 0) triPerRow += 2;
      }
      c += sd.n + 1;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // make sure normals point up
  const nrm = g.attributes.normal;
  let sy = 0; for (let i = 0; i < nrm.count; i++) sy += nrm.getY(i);
  if (sy < 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    g.setIndex(idx); g.computeVertexNormals();
  }
  return { geo: g, sides, point, ns, triPerRow, nc };
}

function boxBetween(a, b, w, h, up = new THREE.Vector3(0, 1, 0)) {
  const d = new THREE.Vector3().subVectors(b, a); const L = d.length();
  const g = new THREE.BoxGeometry(w, h, L);
  const m = new THREE.Matrix4();
  const z = d.clone().normalize();
  let x = new THREE.Vector3().crossVectors(up, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  m.makeBasis(x, y, z); m.setPosition(a.clone().add(b).multiplyScalar(0.5));
  g.applyMatrix4(m);
  return g;
}
export { boxBetween };

// Timber frame under the roof: rafters along slope + purlin rings. Returned geometry is a
// merge of equal boxes (36 indices each) in build order, so drawRange reveals it progressively.
export function roofFrame(R, opts = {}) {
  const geos = [];
  const down = opts.down ?? 0.16, spacing = opts.spacing ?? 1.1, sEnd = opts.sEnd ?? 0.995;
  const steps = 7;
  // purlins (rings) first
  for (const s of [0.04, 0.25, 0.45, 0.65, 0.85]) {
    if (s > sEnd) continue;
    for (const sd of R.sides) {
      const n = Math.max(2, Math.round(sd.len / 2.5));
      for (let j = 0; j < n; j++) {
        const a = R.point(sd, j / n, s), b = R.point(sd, (j + 1) / n, s);
        a.y -= down + 0.18; b.y -= down + 0.18;
        geos.push(boxBetween(a, b, 0.24, 0.24));
      }
    }
  }
  const nP = geos.length;
  for (const sd of R.sides) {
    const n = Math.max(2, Math.round(sd.len / spacing));
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n;
      for (let i = 0; i < steps; i++) {
        const a = R.point(sd, u, (i / steps) * sEnd), b = R.point(sd, u, ((i + 1) / steps) * sEnd);
        a.y -= down; b.y -= down;
        geos.push(boxBetween(a, b, 0.11, 0.14));
      }
    }
  }
  // hip rafters (corner lines)
  for (const sd of R.sides) for (let i = 0; i < steps; i++) {
    const a = R.point(sd, 0, (i / steps) * sEnd), b = R.point(sd, 0, ((i + 1) / steps) * sEnd);
    a.y -= down; b.y -= down; geos.push(boxBetween(a, b, 0.2, 0.26));
  }
  const g = mergeGeometries(geos);
  return { geo: g, count: geos.length, perBox: 36, nPurlin: nP };
}

// Hip ridge caps + top ridge, and painted fascia ribbon along the eave
export function roofTrim(R, opts = {}) {
  const geos = [];
  const steps = 10;
  for (const sd of R.sides) for (let i = 0; i < steps; i++) {
    const a = R.point(sd, 0, i / steps), b = R.point(sd, 0, (i + 1) / steps);
    a.y += 0.06; b.y += 0.06; geos.push(boxBetween(a, b, 0.32, 0.22));
  }
  if (opts.ridge) {
    const sd = R.sides[0];
    const a = R.point(sd, 0, 1), b = R.point(sd, 1, 1); a.y += 0.12; b.y += 0.12;
    if (a.distanceTo(b) > 0.2) geos.push(boxBetween(a, b, 0.5, 0.4));
  }
  const ridge = mergeGeometries(geos);
  // fascia ribbon
  const pos = [], uv = [], idx = [];
  const H = opts.fasciaH ?? 0.55;
  let u0 = 0, vi = 0;
  for (const sd of R.sides) {
    for (let j = 0; j <= sd.n; j++) {
      const P = R.point(sd, j / sd.n, 0);
      const ul = u0 + (j / sd.n) * sd.len;
      pos.push(P.x, P.y + 0.05, P.z, P.x, P.y - H, P.z);
      uv.push(ul / 3.2, 1, ul / 3.2, 0);
      if (j < sd.n) { const a = vi + j * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    }
    vi += (sd.n + 1) * 2; u0 += sd.len;
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  fg.setIndex(idx); fg.computeVertexNormals();
  return { ridge, fascia: fg };
}
