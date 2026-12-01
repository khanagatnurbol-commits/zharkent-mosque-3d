// Geometry of the five geoglyphs, in metres (x = east, z = south).
// Dimensions & mound counts from published sources (see sources.md).
// Exact mound positions are NOT published: positions are a schematic layout
// that respects the published size, shape and mound count.

export type Mound = {x: number; z: number; r: number};
export type Glyph = {
  key: string;
  name: string;
  mounds: Mound[];
  rampart?: {x: number; z: number}[][]; // polylines (for the triradial)
  extent: number; // max size in metres
  stats: string[];
};

const ushtogay = (): Mound[] => {
  const S = 287, h = S / 2, out: Mound[] = [];
  // perimeter: 52 mounds (13 per side, corners counted once)
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 13; i++) {
      const t = -h + (i * S) / 13;
      const [x, z] =
        side === 0 ? [t, -h] : side === 1 ? [h, t] : side === 2 ? [-t, h] : [-h, -t];
      out.push({x, z, r: 6.5});
    }
  }
  // two diagonals: 49 inner mounds (centre shared)
  const n = 25;
  for (let i = 1; i < n; i++) {
    const t = -h + (i * S) / n;
    out.push({x: t, z: t, r: 6});
  }
  out.push({x: 0, z: 0, r: 7});
  for (let i = 1; i < n; i++) {
    const t = -h + (i * S) / n;
    if (Math.abs(t) < 1e-6) continue;
    out.push({x: t, z: -t, r: 6});
  }
  return dedupe(out).slice(0, 101);
};

const dedupe = (m: Mound[]) => {
  const res: Mound[] = [];
  for (const a of m) if (!res.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < 4)) res.push(a);
  return res;
};

const cross = (len: number, perArm: number, r: number): Mound[] => {
  const out: Mound[] = [{x: 0, z: 0, r: r * 1.15}];
  const step = len / 2 / perArm;
  for (let i = 1; i <= perArm; i++) {
    const d = i * step;
    out.push({x: d, z: 0, r}, {x: -d, z: 0, r}, {x: 0, z: d, r}, {x: 0, z: -d, r});
  }
  return out;
};

const ring = (diam: number, n: number, r: number): Mound[] =>
  Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return {x: (Math.cos(a) * diam) / 2, z: (Math.sin(a) * diam) / 2, r};
  });

const triradial = () => {
  const R = 47, arms: {x: number; z: number}[][] = [];
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, rr = t * R;
      const a = (k * 2 * Math.PI) / 3 + t * t * 1.25;
      pts.push({x: Math.cos(a) * rr, z: Math.sin(a) * rr});
    }
    arms.push(pts);
  }
  return arms;
};

export const GLYPHS: Record<string, Glyph> = {
  ushtogay: {key: 'ushtogay', name: 'Үштоғай шаршысы', mounds: ushtogay(), extent: 287, stats: []},
  triradial: {key: 'triradial', name: 'Үш сәулелі таңба', mounds: [], rampart: triradial(), extent: 94, stats: []},
  bigcross: {key: 'bigcross', name: 'Үлкен Ашутас айқышы', mounds: cross(436, 10, 7), extent: 436, stats: []},
  smallcross: {key: 'smallcross', name: 'Кіші Ашутас айқышы', mounds: cross(94, 4, 4.5), extent: 94, stats: []},
  ring: {key: 'ring', name: 'Бестам шеңбері', mounds: ring(170, 25, 6), extent: 170, stats: []},
};
