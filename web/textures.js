import * as THREE from 'three';
import { makeNoise, rng } from './util.js';

const N = makeNoise(7);
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function pixels(w, h, fn) {
  const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, gg, b] = fn(x, y); const i = (y * w + x) * 4;
    im.data[i] = r; im.data[i + 1] = gg; im.data[i + 2] = b; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}

// Spruce wood, grain runs along V (texture y) => map along length of a column / beam.
export function woodCanvas(base = [196, 160, 112], w = 256, h = 1024, seed = 3) {
  const n = makeNoise(seed);
  return pixels(w, h, (x, y) => {
    const warp = n.fbm(x / 40, y / 400, 3) * 30;
    const ring = Math.sin((x + warp) * 0.42 + n(x / 9, y / 90) * 3);
    const streak = n.fbm(x / 3, y / 160, 3);
    let k = 0.88 + 0.06 * ring + 0.16 * (streak - 0.5);
    const knot = n(x / 30 + 11, y / 30) > 0.9 ? 0.85 : 1;
    k *= knot;
    return base.map((v) => Math.min(255, v * k));
  });
}
export function woodTex(base, rx = 1, ry = 1, seed) { return tex(woodCanvas(base, 256, 1024, seed), rx, ry); }

export function roofTex() {
  // Standing-seam painted metal (pale turquoise-green), seams every 1/4 of the tile, along V
  const w = 256, h = 256;
  const c = pixels(w, h, (x, y) => {
    const s = x % 64;
    let k = 1 + (N.fbm(x / 50, y / 30, 3) - 0.5) * 0.12;
    if (s < 3) k *= 1.32; else if (s < 6) k *= 0.62;
    const r = 58, g = 128, b = 106; // pale turquoise-green standing-seam metal (drone footage)
    return [r * k, g * k, b * k];
  });
  const bump = pixels(w, h, (x) => { const s = x % 64; const v = s < 4 ? 255 : 60; return [v, v, v]; });
  return { map: tex(c), bump: tex(bump, 1, 1, false) };
}

export function rafterTex() {
  // underside: dense rafters, painted ends — stripes along V
  const w = 128, h = 256;
  const c = pixels(w, h, (x, y) => {
    const s = x % 32; const n = N(x / 6, y / 30);
    if (s < 18) { const k = 0.85 + 0.25 * n; return [150 * k, 108 * k, 66 * k]; }
    return [40, 30, 22];
  });
  return tex(c);
}

// Painted decorative band (eaves fascia, architrave) — palette from reference photos
export function bandCanvas(w = 1024, h = 160, seed = 5) {
  const c = canvas(w, h), g = c.getContext('2d'); const r = rng(seed);
  g.fillStyle = '#2f7d54'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8b93c'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
  g.fillStyle = '#c0392b'; g.fillRect(0, 10, w, 6); g.fillRect(0, h - 16, w, 6);
  const cell = 128;
  for (let x0 = 0; x0 < w; x0 += cell) {
    // cartouche
    g.fillStyle = '#1f5fa8'; roundRect(g, x0 + 10, 26, cell - 20, h - 52, 18); g.fill();
    g.strokeStyle = '#f3d36b'; g.lineWidth = 5; g.stroke();
    // lotus / medallion
    const cx = x0 + cell / 2, cy = h / 2;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.fillStyle = k % 2 ? '#e94e3c' : '#f6c744';
      g.beginPath(); g.ellipse(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18, 14, 7, a, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2aa37a'; g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill();
    // cloud scrolls in corners
    g.strokeStyle = '#7fd3e0'; g.lineWidth = 4;
    for (const sx of [x0 + 26, x0 + cell - 26]) {
      g.beginPath(); g.arc(sx, 44, 9, 0, Math.PI * 1.6); g.stroke();
      g.beginPath(); g.arc(sx, h - 44, 9, Math.PI, Math.PI * 2.6); g.stroke();
    }
  }
  // slight weathering
  const im = g.getImageData(0, 0, w, h);
  for (let i = 0; i < im.data.length; i += 4) {
    const x = (i / 4) % w, y = Math.floor(i / 4 / w);
    const k = 0.88 + 0.16 * N.fbm(x / 20, y / 20, 3) + (r() - 0.5) * 0.05;
    im.data[i] *= k; im.data[i + 1] *= k; im.data[i + 2] *= k;
  }
  g.putImageData(im, 0, 0);
  return c;
}
export function bandTex() { return tex(bandCanvas()); }

// raw (unpainted) version of the band for the construction phase
export function rawBandTex() { return tex(woodCanvas([200, 165, 118], 256, 1024, 9)); }

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}

// Wall: grey brick piers + plinth, white plaster panels, tall windows (from reference photo)
export function wallTex(lenM, hM, bays, opts = {}) {
  const ppm = 48, w = Math.min(4096, Math.round(lenM * ppm)), h = Math.round(hM * ppm);
  const sx = w / lenM, sy = h / hM;
  const c = canvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#ecebe4'; g.fillRect(0, 0, w, h);
  // plaster mottling
  const im = g.getImageData(0, 0, w, h);
  for (let i = 0; i < im.data.length; i += 4) {
    const x = (i / 4) % w, y = Math.floor(i / 4 / w);
    const k = 0.93 + 0.08 * N.fbm(x / 30, y / 30, 4);
    im.data[i] *= k; im.data[i + 1] *= k; im.data[i + 2] *= k * 0.98;
  }
  g.putImageData(im, 0, 0);
  const brick = (x, y, ww, hh) => {
    g.fillStyle = '#8e8a83'; g.fillRect(x, y, ww, hh);
    const bh = 0.075 * sy, bw = 0.25 * sx;
    for (let yy = y, row = 0; yy < y + hh; yy += bh, row++) {
      for (let xx = x - (row % 2) * bw / 2; xx < x + ww; xx += bw) {
        const v = 120 + Math.floor(N(xx / 7, yy / 3) * 40);
        g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        g.fillRect(Math.max(x, xx + 1), yy + 1, Math.min(bw - 2, x + ww - xx - 1), bh - 2);
      }
    }
  };
  brick(0, h - 0.9 * sy, w, 0.9 * sy); // plinth
  for (const bx of bays) brick((bx - 0.38) * sx, 0, 0.76 * sx, h); // piers
  const wins = opts.windows || [];
  for (const wx of wins) {
    const ww = 1.15 * sx, wh = 2.1 * sy, x = wx * sx - ww / 2, y = h - (1.25 + 2.1) * sy;
    g.fillStyle = '#6b2f22'; g.fillRect(x - 6, y - 6, ww + 12, wh + 12);
    g.fillStyle = '#1d2528'; g.fillRect(x, y, ww, wh);
    g.fillStyle = '#6b2f22';
    g.fillRect(x + ww / 2 - 2, y, 4, wh); g.fillRect(x, y + wh * 0.35, ww, 4);
    g.fillStyle = 'rgba(160,190,210,0.25)'; g.fillRect(x + 3, y + 3, ww / 2 - 6, wh * 0.33);
  }
  for (const dx of opts.doors || []) {
    const ww = 1.8 * sx, wh = 3.0 * sy, x = dx * sx - ww / 2, y = h - wh;
    g.fillStyle = '#5a2418'; g.fillRect(x - 8, y - 8, ww + 16, wh + 8);
    g.fillStyle = '#8a3b25'; g.fillRect(x, y, ww, wh);
    g.strokeStyle = '#c9a14a'; g.lineWidth = 3;
    for (const k of [0, 1]) for (let r = 0; r < 3; r++) g.strokeRect(x + 8 + k * ww / 2, y + 8 + r * wh / 3, ww / 2 - 16, wh / 3 - 16);
  }
  return tex(c);
}

export function groundTex() {
  const c = pixels(512, 512, (x, y) => {
    const n = N.fbm(x / 60, y / 60, 5), m = N.fbm(x / 7 + 50, y / 7, 3);
    const grass = [118, 122, 80], dirt = [146, 134, 106];
    const k = Math.min(1, Math.max(0, (n - 0.45) * 2.2));
    return grass.map((g, i) => (g * k + dirt[i] * (1 - k)) * (0.9 + 0.16 * m));
  });
  return tex(c);
}
export function stoneTex() {
  const c = pixels(256, 256, (x, y) => {
    const tile = (x % 128 < 3 || y % 128 < 3) ? 0.6 : 1;
    const k = (0.8 + 0.3 * N.fbm(x / 18, y / 18, 4)) * tile;
    return [160 * k, 156 * k, 148 * k];
  });
  return tex(c);
}
export function latticeTex() {
  const c = canvas(256, 128), g = c.getContext('2d');
  g.fillStyle = '#123b3a'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#33c3b0'; g.lineWidth = 7;
  g.strokeRect(4, 4, 248, 120);
  for (let i = 0; i < 4; i++) {
    const x = i * 64;
    g.beginPath(); g.moveTo(x + 10, 20); g.lineTo(x + 54, 20); g.lineTo(x + 54, 64); g.lineTo(x + 24, 64); g.lineTo(x + 24, 40); g.lineTo(x + 40, 40);
    g.moveTo(x + 10, 108); g.lineTo(x + 10, 80); g.lineTo(x + 54, 80); g.lineTo(x + 54, 108);
    g.stroke();
  }
  return tex(c);
}
export function yellowBrickTex() {
  const c = pixels(256, 256, (x, y) => {
    const row = Math.floor(y / 16), off = (row % 2) * 24;
    const mortar = (y % 16 < 2) || ((x + off) % 48 < 2);
    const k = mortar ? 0.82 : 0.9 + 0.15 * N(x / 6 + row, y / 6);
    return [232 * k, 214 * k, 158 * k];
  });
  return tex(c);
}
