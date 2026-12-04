// Монтаж: кадр тізбектері + логотип + карточкалар + субтитр. window.renderAt(t) → 1080×1920.
const W = 1080, H = 1920, FPS = 30;
const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d');
window.__out = out; document.body.appendChild(out);
for (const w of [600, 700, 800]) await document.fonts.load(`${w} 40px Montserrat`);
const SUBS = await (await fetch('/audio/subs.json')).json();
const img = async u => { const r = await fetch(u); if (!r.ok) return null; return await createImageBitmap(await r.blob()); };
const LOGO = await img('/assets/logo.png');
const INSET = {}; for (const v of ['vino', 'zhenis', 'arshaty', 'saykyn']) INSET[v] = await img(`/assets/inset_${v}.png`);
const COUNT = await (await fetch('/frames/count.json')).json();

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- монтаж кестесі ----------
// [id, бастау, соңы, кадр ығысуы(сек), орналасу]; 'global' — кадр нөмірі жалпы уақыт бойынша
const X = 0.3; // кроссфейд
const CUTS = [
  { id: 'split1', a: 0, b: 9.3, split: ['hook_arshaty', 'hook_saykyn'], off: [0, 0] },
  { id: 'map', a: 7.9, b: 11.7, global: true },
  { id: 'vino', a: 11.4, b: 15.0 },
  { id: 'zhenis', a: 14.7, b: 18.3 },
  { id: 'arshaty_v', a: 17.9, b: 21.5 },
  { id: 'saykyn_v', a: 21.1, b: 24.7 },
  { id: 'map', a: 24.4, b: 55.3, global: true },
  { id: 'astana', a: 55.0, b: 59.5 },
  { id: 'map', a: 59.2, b: 63.9, global: true },
  { id: 'aktau', a: 63.6, b: 66.7 },
  { id: 'split2', a: 66.4, b: 70.9, split: ['hook_arshaty', 'split_saykyn'], off: [4.6 - 66.4, -66.4] },
  { id: 'arshaty_dusk', a: 70.6, b: 75.0 },
  { id: 'saykyn_dusk', a: 74.7, b: 80.1 },
];
const cache = new Map();
async function frame(id, idx) {
  const n = COUNT[id]; if (!n) return null;
  const lo = id === 'map' ? null : 0;
  idx = Math.max(0, idx); if (id !== 'map') idx = Math.min(n - 1, idx);
  const key = id + idx; if (cache.has(key)) return cache.get(key);
  let b = await img(`/frames/${id}/${String(idx).padStart(5, '0')}.jpg`);
  if (!b && id === 'map') { for (let d = 1; d < 8 && !b; d++) b = await img(`/frames/${id}/${String(idx - d).padStart(5, '0')}.jpg`); }
  if (cache.size > 40) cache.delete(cache.keys().next().value); cache.set(key, b); return b;
}
async function drawCut(c, t, alpha) {
  g.save(); g.globalAlpha = alpha;
  if (c.split) {
    // кіріспеде камера «көтеріледі»: соңында сәл үлкейіп, картаға ауысады
    const z = c.id === 'split1' ? 1 + 0.12 * ss(7.6, 9.3, t) : 1;
    g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
    for (let k = 0; k < 2; k++) { const f = await frame(c.split[k], Math.round((t + c.off[k] - (c.id === 'split1' ? 0 : 0)) * FPS)); if (f) g.drawImage(f, 0, k * 960, W, 960); }
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, 957, W, 6);
  } else {
    const idx = c.global ? Math.round(t * FPS) : Math.round((t - c.a) * FPS);
    const f = await frame(c.id, idx); if (f) g.drawImage(f, 0, 0, W, H);
  }
  g.restore();
}

// ---------- мәтін көмекшілері ----------
function txt(s, x, y, { size = 40, w = 700, col = '#fff', al = 'center', a = 1, bl = 'middle', shadow = 0.85 } = {}) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `${w} ${size}px Montserrat`; g.textAlign = al; g.textBaseline = bl;
  g.shadowColor = `rgba(0,0,0,${shadow})`; g.shadowBlur = size * 0.4; g.shadowOffsetY = 2; g.fillStyle = col; g.fillText(s, Math.round(x), Math.round(y)); g.restore();
}
function card(lines, x, y, { a = 1, al = 'center', pad = 24, bg = 'rgba(8,12,20,0.74)', border = null, r = 20 } = {}) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; let wm = 0, hs = 0;
  for (const l of lines) { g.font = `${l.w || 700} ${l.size || 40}px Montserrat`; wm = Math.max(wm, g.measureText(l.s).width); hs += (l.size || 40) * (l.lh || 1.3); }
  const bw = wm + pad * 2, bh = hs + pad * 1.2; let bx = al === 'center' ? x - bw / 2 : al === 'left' ? x : x - bw; bx = cl(bx, 40, W - 40 - bw);
  g.fillStyle = bg; g.beginPath(); g.roundRect(Math.round(bx), Math.round(y), Math.round(bw), Math.round(bh), r); g.fill();
  if (border) { g.strokeStyle = border; g.lineWidth = 3; g.stroke(); }
  let yy = y + pad * 0.6; for (const l of lines) { const sz = l.size || 40; g.font = `${l.w || 700} ${sz}px Montserrat`; g.fillStyle = l.col || '#fff';
    g.textAlign = l.al === 'left' ? 'left' : 'center'; g.textBaseline = 'top'; g.fillText(l.s, Math.round(l.al === 'left' ? bx + pad : bx + bw / 2), Math.round(yy + sz * 0.12)); yy += sz * (l.lh || 1.3); }
  g.restore(); return bh;
}
const fadeIO = (t, a, b, f = 0.35) => ss(a, a + f, t) * (1 - ss(b - f, b, t));

// ---------- үстіңгі қабаттар ----------
const VIG = [
  { a: 11.4, b: 15.0, v: 'vino', name: 'Виноградовка', reg: 'Солтүстік Қазақстан · Қызылжар ауданы', rise: '08:48', set: '15:56', dir: 'Солтүстік' },
  { a: 14.7, b: 18.3, v: 'zhenis', name: 'Жеңіс', reg: 'Түркістан облысы · Мақтаарал ауданы', rise: '07:46', set: '17:02', dir: 'Оңтүстік' },
  { a: 17.9, b: 21.5, v: 'arshaty', name: 'Аршаты', reg: 'Шығыс Қазақстан · Алтай', rise: '07:07', set: '15:17', dir: 'Шығыс' },
  { a: 21.1, b: 24.7, v: 'saykyn', name: 'Сайқын', reg: 'Батыс Қазақстан · Бөкей ордасы', rise: '09:44', set: '17:59', dir: 'Батыс' },
];
function overlays(t) {
  // 1) Хук
  if (t < 9.3) {
    const a = fadeIO(t, 0.2, 8.4, 0.5);
    card([{ s: '15:17', size: 96, w: 800, col: '#fde68a', lh: 1.15 }], W / 2, 960 - 78, { a: ss(0.1, 0.5, t) * (1 - ss(7.9, 8.4, t)), pad: 30, border: 'rgba(255,255,255,0.35)' });
    txt('22 желтоқсан 2026 · UTC+5', W / 2, 960 + 108, { size: 34, w: 700, a: fadeIO(t, 0.8, 8.4) });
    card([{ s: 'Аршаты', size: 46, w: 800, al: 'left' }, { s: 'Шығыс Қазақстан · Алтай', size: 28, w: 600, col: '#cbd5e1', al: 'left' }], 60, 640, { a, al: 'left', pad: 22 });
    card([{ s: 'Сайқын', size: 46, w: 800, al: 'left' }, { s: 'Батыс Қазақстан · дала', size: 28, w: 600, col: '#cbd5e1', al: 'left' }], 60, 1250, { a, al: 'left', pad: 22 });
    txt('Есептік бату ≈15:17 · жота Күнді ертерек жабады', W / 2, 820, { size: 26, w: 600, col: '#fde68a', a: fadeIO(t, 2.8, 8.4) });
    txt('Есептік бату ≈17:59 · Күн әлі көкжиектен жоғары', W / 2, 1420, { size: 26, w: 600, col: '#fde68a', a: fadeIO(t, 4.6, 8.4) });
  }
  // 2) Ауылдар
  for (const V of VIG) {
    if (t < V.a || t > V.b) continue; const a = fadeIO(t, V.a + 0.15, V.b - 0.1, 0.3); const at = fadeIO(t, V.a + 1.1, V.b - 0.1, 0.35);
    if (INSET[V.v]) { g.save(); g.globalAlpha = a; g.drawImage(INSET[V.v], W - 160 - 360 + 120, 250); g.restore();
      txt(V.dir, W - 160 - 180 + 120, 250 + 205 + 26, { size: 26, w: 700, col: '#facc15', a }); }
    card([{ s: V.name, size: 64, w: 800 }, { s: V.reg, size: 28, w: 600, col: '#cbd5e1' }], W / 2 - 20, 1180, { a, pad: 26 });
    card([{ s: `Шығуы ≈${V.rise}   ·   Батуы ≈${V.set}`, size: 38, w: 800, col: '#fde68a' }], W / 2 - 20, 1352, { a: at, pad: 20 });
    txt('Есептік уақыт · UTC+5', W / 2 - 20, 1462, { size: 26, w: 600, col: '#e2e8f0', a: at });
  }
  // 3) Астана: Күн дискісі мен көлеңке орнында, тек сағат өзгереді
  if (t > 55.0 && t < 59.5) {
    const a = fadeIO(t, 55.2, 59.4); const flip = ss(56.25, 56.6, t);
    card([{ s: 'Астана · 22 желтоқсан', size: 44, w: 800 }, { s: 'бір күн бату көрінісі', size: 28, w: 600, col: '#cbd5e1' }], W / 2, 250, { a });
    const sq = Math.abs(Math.cos(flip * Math.PI)); const old = flip < 0.5;
    g.save(); g.globalAlpha = a; g.translate(W / 2 - 20, 1250); g.scale(1, Math.max(0.04, sq));
    g.fillStyle = 'rgba(8,12,20,0.8)'; g.beginPath(); g.roundRect(-210, -80, 420, 160, 22); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; g.stroke();
    g.font = '800 96px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = old ? '#ffffff' : '#fde68a'; g.fillText(old ? '17:09' : '16:09', 0, 8); g.restore();
    txt(old ? 'Бұрынғы UTC+6 есебімен' : 'Қазіргі UTC+5 есебімен', W / 2 - 20, 1372, { size: 32, w: 700, a });
    txt('Бұрынғы UTC+6 есебімен 17:09 → қазіргі UTC+5 есебімен 16:09', W / 2 - 20, 1440, { size: 24, w: 600, col: '#cbd5e1', a: a * ss(56.8, 57.3, t) });
  }
  // 4) Ақтау
  if (t > 63.6 && t < 66.7) { const a = fadeIO(t, 63.8, 66.6);
    card([{ s: 'Ақтау · Каспий', size: 52, w: 800 }, { s: 'Күн батуы ≈18:01', size: 40, w: 800, col: '#fdba74' }], W / 2 - 20, 1250, { a }); }
  // 5) Аршаты мен Сайқынға оралу
  if (t > 66.4 && t < 70.9) { const a = fadeIO(t, 66.6, 70.8);
    card([{ s: 'Аршаты · батуы ≈15:17', size: 38, w: 800, al: 'left' }], 60, 700, { a, al: 'left', pad: 20 });
    card([{ s: 'Сайқын · батуы ≈17:59', size: 38, w: 800, al: 'left' }], 60, 1100, { a, al: 'left', pad: 20 });
    card([{ s: 'Күн батуының есептік айырмасы', size: 34, w: 700 }, { s: '≈2 сағ 42 мин', size: 72, w: 800, col: '#fde68a', lh: 1.15 }], W / 2, 870, { a: fadeIO(t, 67.0, 70.8), border: '#facc15', pad: 26 });
  }
  // 6) Финал: никнейм және «Жазылыңыз» (соңғы 3 секунд)
  if (t > 76.8) {
    const a = ss(76.9, 77.4, t);
    g.save(); g.globalAlpha = 0.45 * a; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore();
    txt('@qanagat_nurbol', W / 2, 820, { size: 82, w: 800, a });
    g.save(); g.globalAlpha = a; const bw = 640, bh = 140; g.fillStyle = '#e11d48'; g.beginPath(); g.roundRect(W / 2 - bw / 2, 900, bw, bh, 70); g.fill(); g.restore();
    txt('Жазылыңыз', W / 2, 900 + 72, { size: 70, w: 800, a, shadow: 0.3 });
  }
}
function subtitle(t) {
  if (t > 76.85) return; // финалдағы ірі жазумен қабаттаспасын
  const c = SUBS.find(c => t >= c.s && t < c.e); if (!c) return;
  const a = ss(c.s, c.s + 0.12, t) * (1 - ss(c.e - 0.12, c.e, t));
  const base = 1640 - (c.lines.length - 1) * 30;
  c.lines.forEach((l, i) => {
    g.save(); g.globalAlpha = a; g.font = '700 46px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 9; g.strokeText(l, W / 2 - 30, base + i * 62);
    g.fillStyle = '#fff'; g.fillText(l, W / 2 - 30, base + i * 62); g.restore();
  });
}

async function render(t) {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const act = CUTS.filter(c => t >= c.a && t < c.b);
  for (let i = 0; i < act.length; i++) { const c = act[i]; const fin = i === 0 ? 1 : ss(c.a, c.a + (c.id === 'map' && c.a < 9 ? 1.2 : X), t); await drawCut(c, t, fin); }
  // жоғарғы және төменгі жұмсақ көлеңке (жазулар оқылуы үшін)
  let gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 300);
  gr = g.createLinearGradient(0, 1480, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = gr; g.fillRect(0, 1480, W, H - 1480);
  overlays(t);
  subtitle(t);
  // логотип: жоғары ортада, басынан аяғына дейін
  const lw = 330, lh = lw * LOGO.height / LOGO.width; g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 14; g.drawImage(LOGO, Math.round(W / 2 - lw / 2), 64, lw, Math.round(lh)); g.restore();
}
window.__ready = true;
window.renderAt = async (t) => { await render(t); return true; };
