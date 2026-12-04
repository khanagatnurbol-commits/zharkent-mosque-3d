// Checks that fixed overlay elements never overlap at any frame (bounding boxes from src/Overlays.tsx & src/Scenes.tsx).
import {build} from 'esbuild';
const r = await build({entryPoints: ['src/timeline.ts'], bundle: true, format: 'esm', write: false, platform: 'node'});
const T = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const B = (x, y, w, h) => ({x, y, w, h});
const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const subs = (await import('../public/subs.json', {with: {type: 'json'}})).default.subs;
const issues = new Set();
for (let f = 0; f < 2700; f++) {
  const t = f / 30;
  const el = [['logo', B(420, 226, 240, 76)]];
  if (t > 11.3 && t < 69.55) el.push(['year', B(60, 326, 270, 96)], ['km', B(650, 326, 270, 96)]);
  if ((t > 11.6 && t < 69.55) || (t > 76.2 && t < 81.3)) el.push(['legend', B(60, 1234, 860, 44)]);
  if (subs.some((s) => t >= s.s && t < s.e)) el.push(['subtitle', B(60, 1296, 860, 196)]);
  for (const c of T.CARDS) if (t > c.t0 && t < c.t1) el.push(['card:' + c.head, B(c.side === 'left' ? 60 : 400, 456, 520, 210)]);
  for (const s of T.STATS) if (t > s.t0 && t < s.t1) el.push(['stats', B(60, 1060, 860, 160)]);
  for (const b of T.BANNERS) if (t > b.t0 && t < b.t1) el.push(['banner:' + b.text, B(60, 1070, 860, 140)]);
  if (t > 47.9 && t < 50.6) el.push(['calendar', B(340, 530, 400, 280)]);
  if (t > 50.7 && t < 53.0) el.push(['us-inset', B(60, 456, 860, 470)]);
  if (t > 55.0 && t < 56.8) el.push(['kz-banner', B(60, 466, 860, 200)]);
  if (t > 70.0 && t < 76.2) el.push(['home-caption', B(60, 340, 860, 44)], ['photo-credit', B(60, 1240, 600, 24)]);
  if (t > 75.9 && t < 81.4) el.push(['final-stats', B(60, 400, 860, 360)]);
  if (t > 84.4) el.push(['endcard-logo+nick', B(60, 480, 860, 260)], ['endcard-icons', B(60, 960, 860, 160)]);
  if (t > 0.35 && t < 3.7) el.push(['hook-photos', B(60, 430, 880, 630)], ['hook-year', B(60, 1080, 860, 200)]);
  if (t > 3.75 && t < 6.0) el.push(['hook-tag', B(60, 470, 860, 70)]);
  if (t > 6.0 && t < 8.6) el.push(['hook-title', B(60, 470, 860, 300)]);
  if (t > 8.65 && t < 11.3) el.push(['hook-stats', B(60, 470, 860, 450)]);
  for (let i = 0; i < el.length; i++) for (let j = i + 1; j < el.length; j++) if (ov(el[i][1], el[j][1])) issues.add(`${el[i][0]} × ${el[j][0]} @ ${t.toFixed(1)}s`);
  // right 160 px kept free for platform buttons (text elements)
  for (const [n, b] of el) if (b.x + b.w > 920 && !n.startsWith('hook-photos')) issues.add(`${n} enters right 160px @ ${t.toFixed(1)}s`);
}
console.log(issues.size ? [...issues].slice(0, 60).join('\n') : 'OK: no overlaps among fixed overlay elements in 2700 frames');
