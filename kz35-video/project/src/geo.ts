import {continueRender, delayRender, staticFile} from 'remotion';
import {useEffect, useState} from 'react';
export type Geo = {kaz: any; world: any[]; regions: any[]; kzru: any[]};
let geoCache: Geo | null = null;
let geoPromise: Promise<Geo> | null = null;
export const useGeo = (): Geo | null => {
  const [g, setG] = useState<Geo | null>(geoCache);
  const [h] = useState(() => (geoCache ? null : delayRender('geo')));
  useEffect(() => {
    if (geoCache) return;
    geoPromise = geoPromise || fetch(staticFile('geo.json')).then((r) => r.json());
    geoPromise.then((d) => {
      geoCache = d;
      setG(d);
      if (h !== null) continueRender(h);
    });
  }, [h]);
  return g;
};
export type Tex = {w: number; h: number; d: Uint8ClampedArray};
const texCache: Record<string, Tex> = {};
const texProm: Record<string, Promise<Tex>> = {};
const loadTex = (f: string) =>
  (texProm[f] =
    texProm[f] ||
    new Promise<Tex>((res) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const x = c.getContext('2d')!;
        x.drawImage(img, 0, 0);
        const t = {w: img.width, h: img.height, d: x.getImageData(0, 0, img.width, img.height).data};
        texCache[f] = t;
        res(t);
      };
      img.src = staticFile(f);
    }));
export const useTextures = (): {world: Tex; kz: Tex} | null => {
  const ready = () => texCache['earth_world.jpg'] && texCache['earth_kz.jpg'];
  const [t, setT] = useState(ready() ? {world: texCache['earth_world.jpg'], kz: texCache['earth_kz.jpg']} : null);
  const [h] = useState(() => (ready() ? null : delayRender('tex')));
  useEffect(() => {
    if (ready()) return;
    Promise.all([loadTex('earth_world.jpg'), loadTex('earth_kz.jpg')]).then(([w, k]) => {
      setT({world: w, kz: k});
      if (h !== null) continueRender(h);
    });
  }, [h]);
  return t;
};
// fast orthographic raster: center lon/lat (deg), scale R (px), translate tx,ty
export const drawEarth = (
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  tex: {world: Tex; kz: Tex},
  lon0: number,
  lat0: number,
  R: number,
  tx: number,
  ty: number,
  opt: {shade?: boolean; grade?: number; dim?: number} = {}
) => {
  const img = ctx.createImageData(W, H);
  const o = img.data;
  const D = Math.PI / 180;
  const sp = Math.sin(lat0 * D), cp = Math.cos(lat0 * D);
  const {world, kz} = tex;
  const grade = opt.grade ?? 0.35;
  const dim = opt.dim ?? 1;
  const x0 = Math.max(0, Math.floor(tx - R)), x1 = Math.min(W, Math.ceil(tx + R));
  const y0 = Math.max(0, Math.floor(ty - R)), y1 = Math.min(H, Math.ceil(ty + R));
  for (let py = y0; py < y1; py++) {
    const y = (ty - py) / R;
    for (let px = x0; px < x1; px++) {
      const x = (px - tx) / R;
      const r2 = x * x + y * y;
      if (r2 > 1) continue;
      const z = Math.sqrt(1 - r2);
      const lat = Math.asin(y * cp + z * sp) / D;
      let lon = lon0 + Math.atan2(x, z * cp - y * sp) / D;
      if (lon > 180) lon -= 360;
      if (lon < -180) lon += 360;
      let r, g, b, i;
      if (lon >= 30 && lon < 110 && lat > 25 && lat <= 65) {
        const u = ((lon - 30) / 80) * kz.w, v = ((65 - lat) / 40) * kz.h;
        i = ((Math.min(kz.h - 1, v | 0) * kz.w) + Math.min(kz.w - 1, u | 0)) * 4;
        r = kz.d[i]; g = kz.d[i + 1]; b = kz.d[i + 2];
      } else {
        const u = ((lon + 180) / 360) * world.w, v = ((90 - lat) / 180) * world.h;
        i = ((Math.min(world.h - 1, v | 0) * world.w) + Math.min(world.w - 1, u | 0)) * 4;
        r = world.d[i]; g = world.d[i + 1]; b = world.d[i + 2];
      }
      // grade: towards cool blue / deep navy
      const l = 0.3 * r + 0.59 * g + 0.11 * b;
      r = r * (1 - grade) + l * 0.55 * grade;
      g = g * (1 - grade) + l * 0.8 * grade;
      b = b * (1 - grade) + (l * 1.05 + 25) * grade;
      let s = dim;
      if (opt.shade) {
        const lit = Math.max(0, -0.45 * x + 0.5 * y + 0.74 * z);
        s *= 0.25 + 0.95 * lit;
        const rim = Math.pow(1 - z, 3);
        r = r * s + 60 * rim; g = g * s + 140 * rim; b = b * s + 255 * rim;
      } else {
        r *= s; g *= s; b *= s;
      }
      const k = (py * W + px) * 4;
      o[k] = r; o[k + 1] = g; o[k + 2] = b; o[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
};
