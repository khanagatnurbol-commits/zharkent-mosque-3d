export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
export const sm = (x) => x * x * (3 - 2 * x);
export const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const eout = (x) => 1 - Math.pow(1 - x, 3);
export const ein = (x) => x * x * x;
export const eback = (x) => {
  const c1 = 1.4, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// smooth value noise 2D
export function makeNoise(seed = 1) {
  const r = rng(seed);
  const P = new Uint8Array(512);
  const perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
  const V = new Float32Array(256).map(() => r());
  const f = (t) => t * t * (3 - 2 * t);
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const a = V[P[P[X] + Y]], b = V[P[P[X + 1] + Y]], c = V[P[P[X] + Y + 1]], d = V[P[P[X + 1] + Y + 1]];
    const u = f(xf), v = f(yf);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  };
  n2.fbm = (x, y, oct = 5) => {
    let s = 0, amp = 0.5, fr = 1, norm = 0;
    for (let i = 0; i < oct; i++) { s += amp * n2(x * fr, y * fr); norm += amp; amp *= 0.5; fr *= 2.03; }
    return s / norm;
  };
  return n2;
}
// Catmull-Rom camera path through keys [{t, p:[x,y,z], l:[x,y,z], fov}]
export function camPath(keys, t, ease = true) {
  if (t <= keys[0].t) return keys[0];
  const n = keys.length;
  if (t >= keys[n - 1].t) return keys[n - 1];
  let i = 0;
  while (i < n - 2 && t > keys[i + 1].t) i++;
  let u = (t - keys[i].t) / (keys[i + 1].t - keys[i].t);
  if (ease === true) {
    // ease only on the first/last span to keep constant motion through middle keys
    if (n === 2) u = sm(u);
    else if (i === 0) u = u * u * (2 - u); // ease-in, unit speed at end
    else if (i === n - 2) u = u * (1 + u - u * u); // unit speed at start, ease-out
  }
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const cr = (a, b, c, d) => {
    const u2 = u * u, u3 = u2 * u;
    return 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
  };
  const v3 = (k) => [0, 1, 2].map((j) => cr(k0[k][j], k1[k][j], k2[k][j], k3[k][j]));
  return { p: v3('p'), l: v3('l'), fov: cr(k0.fov, k1.fov, k2.fov, k3.fov) };
}
