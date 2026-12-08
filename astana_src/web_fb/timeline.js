// Timeline: t (seconds) -> 3D shot + overlay HTML
const SUBS = await (await fetch('subs.json')).json();
const lm = window.lm;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
const seg = (t, a, b) => sm((t - a) / (b - a));
const L = (a, b, k) => a + (b - a) * k;
const LV = (a, b, k) => a.map((v, i) => L(v, b[i], k));
const rel = (s, a) => { const [x, z, tx, tz] = window.routeAt(s); const nx = -tz, nz = tx; return [x + tx * a[0] + nx * a[1], a[2], z + tz * a[0] + nz * a[1]]; };
const FULL = { foot: 1e9, col: 1e9, cap: 1e9, gird: 1e9, deck: 1e9, bar: 1e9 };
const fade = (t, a, b, f = 0.35) => cl(Math.min((t - a) / f, (b - t) / f));
const op = (v, extra = '') => `style="opacity:${v.toFixed(3)};transform:translateY(${((1 - v) * 24).toFixed(1)}px);${extra}"`;

// ---------- camera shots
function shot(t) {
  // S1: satellite top view, route draws
  if (t < 11) {
    const k = sm(t / 11);
    return { pos: [300, L(16500, 12500, k), 900], look: [300, 0, 0], up: [0, 0, -1], glow: seg(t, 1.2, 9), bldH: 0, fog: 0, bloom: 0.7, time: t };
  }
  // S2: tilt from map to 3D drone view
  if (t < 21.5) {
    const k = seg(t, 11, 16.5), d = seg(t, 16, 21.5);
    const pos = LV([300, 12500, 900], [-2900, 4300, 5600], k); pos[0] += 700 * d; pos[2] -= 900 * d; pos[1] -= 400 * d;
    const look = LV([300, 0, 0], [200, 0, -2300], k); look[2] -= 600 * d;
    const up = LV([0, 0, -1], [0, 1, 0], sm((k - 0.2) / 0.8));
    return { pos, look, up, glow: 1, bldH: seg(t, 12, 16), fog: 0.000025 * k, bloom: 0.7, time: t };
  }
  // S3: drone along the route over the Esil bridge
  if (t < 30.5) {
    const u = (t - 21.5) / 9, s = L(8250, 9450, u);
    return { pos: rel(s, [-1250, -520, L(900, 760, u)]), look: rel(s, [350, 40, 0]), glow: 1, fov: 45, time: t, carWin: [s - 2500, s + 2500] };
  }
  // S4a: finished road, cross-section explainer
  if (t < 37) {
    const u = (t - 30.5) / 6.5;
    return { pos: rel(6950, [L(-170, -120, u), L(60, 75, u), L(72, 60, u)]), look: rel(6950, [120, -10, 10]), fov: 50, build: FULL, upper: true, time: t, carWin: [6000, 8200], nearR: 60 };
  }
  // S4b: construction stages
  if (t < 49.8) {
    const u = (t - 37) / 12.8;
    const T = [37, 39.1, 41.2, 43.3, 45.4, 47.4];
    const fr = i => L(6250, 7800, seg(t, T[i], T[i] + 2.6));
    const b = { foot: fr(0), col: fr(1), cap: fr(2), gird: fr(3), deck: fr(4), bar: fr(5), from: 6250, to: 7700 };
    for (const k of ['foot', 'col', 'cap', 'gird', 'deck', 'bar']) if (b[k] <= 6250.5) b[k] = -1e9;
    return { pos: rel(6820, [L(-170, -110, u), L(-40, -75, u), L(46, 58, u)]), look: rel(6820, [140, 8, 6]), fov: 50, build: b, upper: t > 47.6, time: t, carWin: [6250, 7700], nearR: 70 };
  }
  // S5: finished, traffic, 30–40 %
  if (t < 56.5) {
    const u = (t - 49.8) / 6.7;
    return { pos: rel(7000, [L(-120, -60, u), L(42, 46, u), L(46, 38, u)]), look: rel(7000, [90, -4, 12]), fov: 50, build: FULL, upper: true, time: t, carWin: [6000, 8200], nearR: 60 };
  }
  // S6: fly along the upper deck towards the Esil
  if (t < 68.5) {
    const u = (t - 56.5) / 12, s = L(7350, 8900, u);
    return { pos: rel(s, [-70, -26, 44]), look: rel(s, [220, 0, 16]), fov: 52, build: FULL, upper: true, time: t, carWin: [s - 600, s + 1600], nearR: 70 };
  }
  // S7: rise to aerial
  if (t < 81) {
    const k = seg(t, 68.5, 80);
    const s = 8900;
    const pos = LV(rel(s, [-70, -26, 44]), [-3800, 9500, 3600], k);
    const look = LV(rel(s, [220, 0, 16]), [300, 0, -800], k);
    return { pos, look, fov: 52, build: FULL, upper: true, glow: seg(t, 72, 78), glowY: 24, time: t, carWin: [s - 1500, s + 1500], nearR: 70 * (1 - k), fog: L(0.00004, 0.00002, k) };
  }
  // S8: end card over map
  const k = seg(t, 81, 85);
  const pos = LV([-3800, 9500, 3600], [300, 15500, 900], k);
  const look = LV([300, 0, -800], [300, 0, 0], k);
  const up = LV([0, 1, 0], [0, 0, -1], k);
  return { pos, look, up, build: FULL, glow: 1, glowY: 24, bldH: 1 - k, fog: 0.00002 * (1 - k), bloom: 0.7, time: t };
}

// ---------- overlay
function subs(t) {
  const c = SUBS.find(c => t >= c.s - 0.05 && t < c.e2);
  if (!c) return '';
  const words = c.w.map(w => `<i class="${t >= w.s && t < w.e + 0.08 ? 'on' : ''}">${w.t}</i>`).join(' ');
  return `<div class="sub"><span>${words}</span></div>`;
}
const card = (t, a, b, big, small, y = 220) => { const v = fade(t, a, b); return v > 0 ? `<div class="card" style="top:${y}px"><div ${op(v)}><b>${big}</b><i>${small}</i></div></div>` : ''; };

function overlay(t, o) {
  const ov = { labels: [], extra: '' };
  let x = '';
  // P1
  if (t < 11) {
    const v = fade(t, 0.3, 4.4);
    if (v > 0) x += `<div class="title" style="top:215px"><div ${op(v)}>Астанада жолдың үстінен<br><em>тағы бір жол</em></div></div>`;
    x += card(t, 4.9, 11.2, '12,4 шақырым', 'жоспарланған магистраль');
  }
  // P2 labels
  if (t >= 11 && t < 21.5) {
    const lv = seg(t, 13, 14);
    if (lv > 0.5) ov.labels.push({ ws: lm['Хан Шатыр'], t: 'Хан Шатыр' }, { ws: lm['Бәйтерек'], t: 'Бәйтерек' }, { ws: lm['Астана Арена'], t: 'Астана Арена' }, { ws: lm['EXPO'], t: 'EXPO' });
    if (t > 14.6) ov.labels.push({ s: 3600, t: 'Қабанбай батыр даң.', c: 'road' });
    if (t > 16.0) ov.labels.push({ s: 10700, t: 'Республика даң.', c: 'road' });
    if (t > 17.9) ov.labels.push({ ws: [-908, -5695], t: 'Бөгенбай батыр даң.', c: 'road' });
    if (t > 12) ov.labels.push({ s: 9230, t: 'Есіл', c: 'water', dx: 260 });
    x += card(t, 11.5, 21.3, '12,4 км', 'Қабанбай батыр → Республика → Бөгенбай батыр', 210);
  }
  // P3 cities
  if (t >= 21.5 && t < 30.5) {
    const cities = [['Токио', 24.4], ['Сеул', 25.1], ['Бейжің', 25.8], ['Бангкок', 26.6]];
    x += `<div class="chips">` + cities.map(([n, a]) => { const v = fade(t, a, 30.3); return `<span ${op(v)}>${n}</span>`; }).join('') + `</div>`;
    ov.labels.push({ s: 9230, t: 'Есіл өзені', c: 'water', dx: 160 });
  }
  const future = t >= 30.5;
  if (future && t < 84) x += `<div class="badge"><span>Болжамды 3D визуализация</span></div>`;
  // P4a cross-section
  if (t >= 30.5 && t < 37.2) { const v = fade(t, 30.7, 37.1, 0.45); x += `<div style="opacity:${v}">${window.XS}</div>`; }
  // P4b stages
  if (t >= 37 && t < 49.8) {
    const names = ['1 · Іргетас', '2 · Тіреу бағандары', '3 · Ригельдер', '4 · Арқалықтар', '5 · Жол төсемі', '6 · Қоршаулар және қозғалыс'];
    const T = [37, 39.1, 41.2, 43.3, 45.4, 47.4, 49.8];
    for (let i = 0; i < 6; i++) { const v = fade(t, T[i] + 0.1, T[i + 1] + (i == 5 ? 0 : 0.05), 0.25); if (v > 0) x += `<div class="stage"><div ${op(v)}>Кезең ${names[i]}</div></div>`; }
  }
  if (t >= 49.8 && t < 56.5) x += card(t, 52.4, 56.4, '30–40 %', 'кептелістің болжамды төмендеуі', 220);
  if (t >= 56.5 && t < 68.5) {
    const rows = [['08.12.2026', 'әкімдік мәлімдемесі', 57.1], ['2026', 'жобалау жұмыстары аяқталады', 60.7], ['2027', 'құрылыс басталады', 63.9]];
    const v0 = fade(t, 56.9, 68.3);
    x += `<div class="tl" style="opacity:${v0}">` + rows.map(([a, b, s]) => { const v = fade(t, s, 68.3); return `<div ${op(v)}><b>${a}</b><i>${b}</i></div>`; }).join('') + `</div>`;
  }
  if (t >= 69.5 && t < 81) {
    const v = fade(t, 69.8, 80.9);
    x += `<div class="title q" style="top:215px"><div ${op(v)}>Екі деңгейлі жол<br><em>кептелісті шеше ме?</em></div></div>`;
    const c = [['Лайк', 77.6], ['Жазылу', 78.4], ['Бөлісу', 79.5]];
    x += `<div class="chips cta" style="top:395px">` + c.map(([n, a]) => `<span ${op(fade(t, a, 80.9))}>${n}</span>`).join('') + `</div>`;
  }
  if (t >= 81) {
    const v = fade(t, 81.6, 999, 0.6);
    x += `<div class="endc" style="opacity:${v}"><div class="nick2">@qanagat_nurbol</div><div class="endsub">Пікіріңізді жазыңыз · Лайк · Жазылу · Бөлісу</div></div>`;
  }
  ov.extra = x + subs(t);
  return ov;
}

window.frame = function (t) {
  const o = shot(t);
  window.shot(o);
  window.ov(overlay(t, o));
};
window.timelineReady = true;
