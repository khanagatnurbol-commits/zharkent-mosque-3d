// Style frames: 3 styles x 5 key scenes, 1080x1920
import fs from 'node:fs';
import { geoOrthographic, geoPath, geoGraticule10, geoInterpolate } from 'd3-geo';
import { feature } from 'topojson-client';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');

const W = 1080, H = 1920;
const world = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const countries = feature(world, world.objects.countries).features;
const land = feature(world, world.objects.land);

const STYLES = {
  A: { name: 'Архив-алтын', bg: '#0b0a08', bg2: '#2a2216', fg: '#f3e9d2', muted: '#a8977a', accent: '#d9a84a',
       yes: '#d9a84a', no: '#c8402f', abst: '#e8e1cf', none: '#6b5e4a', absent: '#2b261f',
       head: "'PT Serif', serif", body: "'Montserrat', sans-serif", ocean: '#120f0a', landc: '#2e271c', kz: '#d9a84a',
       grain: 0.22, paper: '#e9dcc0', paperInk: '#2a2014' },
  B: { name: 'Мемлекеттік көк', bg: '#04142b', bg2: '#0c3a6b', fg: '#ffffff', muted: '#9fc3e6', accent: '#f2c14e',
       yes: '#19c3e6', no: '#ff5a5f', abst: '#f2c14e', none: '#8aa4c2', absent: '#1a3050',
       head: "'Montserrat', sans-serif", body: "'Montserrat', sans-serif", ocean: '#061d3a', landc: '#123a66', kz: '#f2c14e',
       grain: 0.08, paper: '#f4f1e8', paperInk: '#0b2240' },
  C: { name: 'Газет-коллаж', bg: '#ece4d3', bg2: '#d8ccb3', fg: '#141210', muted: '#5d554a', accent: '#e01b1b',
       yes: '#141210', no: '#e01b1b', abst: '#b08a3e', none: '#9a9182', absent: '#d6ccb8',
       head: "'Oswald', sans-serif", body: "'Rubik', sans-serif", ocean: '#ddd3bf', landc: '#c4b79c', kz: '#e01b1b',
       grain: 0.18, paper: '#f7f2e6', paperInk: '#141210' },
};

const fontCss = ['montserrat/400', 'montserrat/600', 'montserrat/800', 'montserrat/900', 'pt-serif/400', 'pt-serif/700',
  'rubik/400', 'rubik/700', 'oswald/500', 'oswald/700']
  .map(f => `<link rel="stylesheet" href="../node_modules/@fontsource/${f.split('/')[0]}/${f.split('/')[1]}.css">`).join('\n');

const grainSvg = (o) => `<svg class="grain" width="${W}" height="${H}"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 ${o} 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;

const base = (s, body, extraCss = '') => `<!DOCTYPE html><html><head><meta charset="utf-8">${fontCss}<style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;background:${s.bg};color:${s.fg};font-family:${s.body};position:relative}
.bgfx{position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 40%, ${s.bg2} 0%, ${s.bg} 70%)}
.vign{position:absolute;inset:0;background:radial-gradient(90% 60% at 50% 50%, transparent 55%, rgba(0,0,0,${s === STYLES.C ? .18 : .7}) 100%)}
.grain{position:absolute;inset:0;mix-blend-mode:overlay;pointer-events:none}
.logo{position:absolute;top:70px;left:50%;transform:translateX(-50%);width:470px;filter:none}
.logo.c{filter:none}
.logoPlate{position:absolute;top:58px;left:50%;transform:translateX(-50%);width:520px;height:185px;border-radius:18px;background:#141210;display:${s === STYLES.C ? 'block' : 'none'}}
.safe{position:absolute;left:80px;right:160px;top:220px;bottom:420px}
.badge{position:absolute;left:80px;top:300px;font:600 24px ${s.body};letter-spacing:3px;padding:10px 18px;border:2px solid ${s.accent};color:${s.accent};text-transform:uppercase;background:${s === STYLES.C ? '#f7f2e6' : 'rgba(0,0,0,.35)'}}
.src{position:absolute;left:80px;top:1440px;font:400 24px ${s.body};color:${s.muted};letter-spacing:.5px}
.sub{position:absolute;left:80px;right:160px;top:1530px;text-align:center;font:800 50px/1.2 'Montserrat',sans-serif;color:#fff;
  text-shadow:0 3px 0 #000,0 0 18px rgba(0,0,0,.9)}
.sub b{color:${s === STYLES.C ? '#ffd84a' : s.accent}}
.subbg{position:absolute;left:60px;right:140px;top:1505px;height:150px;border-radius:24px;background:${s === STYLES.C ? 'rgba(20,18,16,.92)' : 'transparent'}}
.tag{position:absolute;right:160px;top:1440px;font:600 22px ${s.body};color:${s.muted};letter-spacing:2px}
${extraCss}
</style></head><body><div class="bgfx"></div>${body}<div class="vign"></div>${grainSvg(s.grain)}
<div class="logoPlate"></div><img class="logo" src="../logo.png"></body></html>`;

const sub = (s, html) => `<div class="subbg"></div><div class="sub">${html}</div>`;

// ---------- Scene 1: hook 18:14
function hook(s) {
  const C = s === STYLES.C;
  return base(s, `
  <div class="badge">3D реконструкция</div>
  <div style="position:absolute;left:0;right:0;top:420px;text-align:center">
    <div style="font:600 40px ${s.body};letter-spacing:10px;color:${s.muted}">16 ЖЕЛТОҚСАН 1991</div>
    <div style="font:900 300px/1 ${C ? "'Oswald'" : "'Montserrat'"},sans-serif;color:${s.accent};margin-top:30px;letter-spacing:-6px;
      ${C ? '' : `text-shadow:0 0 60px ${s.accent}66`}">18:14</div>
    <div style="margin:40px auto 0;width:560px;height:4px;background:${s.accent}"></div>
    <div style="font:${C ? '700 92px/1.02' : '700 86px/1.05'} ${s.head};margin-top:46px;padding:0 120px 0 80px;text-transform:uppercase;letter-spacing:${C ? 1 : 0}px">
      Тәуелсіздіктің<br>алғашқы<br><span style="color:${s.accent}">24 сағаты</span></div>
  </div>
  <div class="src">* 18:14 уақыты — куәгерлер естелігі бойынша</div>
  ${sub(s, 'Сағат <b>он сегіз он төрт</b>. Залда тыныштық орнады...')}`,
  `.clockring{}`);
}

// ---------- Scene 2: voting hemicycle
function seats() {
  const total = 360, rows = 10, r0 = 170, r1 = 420;
  const radii = [...Array(rows)].map((_, i) => r0 + (r1 - r0) * i / (rows - 1));
  const sumR = radii.reduce((a, b) => a + b, 0);
  let counts = radii.map(r => Math.round(total * r / sumR));
  let diff = total - counts.reduce((a, b) => a + b, 0); counts[rows - 1] += diff;
  const pts = [];
  radii.forEach((r, i) => { const n = counts[i]; for (let k = 0; k < n; k++) { const a = Math.PI * (1 - k / (n - 1)); pts.push({ a, x: r * Math.cos(a), y: -r * Math.sin(a) }); } });
  pts.sort((p, q) => q.a - p.a);
  return pts;
}
function vote(s) {
  const pts = seats();
  const groups = [['yes', 270, 'Қолдады'], ['no', 12, 'Қарсы'], ['abst', 2, 'Қалыс қалды'], ['none', 3, 'Қатыспады'], ['absent', 73, 'Эфирде көрсетілмеген']];
  let idx = 0; const col = [];
  groups.forEach(([k, n]) => { for (let i = 0; i < n; i++) col[idx++] = s[k]; });
  const C = s === STYLES.C;
  const dots = pts.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="11" fill="${col[i]}" ${col[i] === s.absent ? `stroke="${s.muted}" stroke-opacity=".35" stroke-width="2"` : ''}/>`).join('');
  const legend = groups.map(([k, n, l]) => `<div style="display:flex;align-items:center;gap:22px;margin:14px 0">
    <div style="width:30px;height:30px;border-radius:50%;background:${s[k]};${k === 'absent' ? `border:2px solid ${s.muted}` : ''}"></div>
    <div style="font:${k === 'yes' ? 900 : 800} ${k === 'yes' ? 76 : 54}px 'Montserrat';width:${k === 'yes' ? 170 : 130}px;color:${k === 'yes' ? s.yes : s.fg}">${n}</div>
    <div style="font:500 32px ${s.body};color:${s.muted}">${l}</div></div>`).join('');
  return base(s, `
  <div style="position:absolute;left:80px;top:300px;font:600 30px ${s.body};letter-spacing:6px;color:${s.muted}">ЖОҒАРҒЫ КЕҢЕС · 16.12.1991</div>
  <div style="position:absolute;left:80px;right:160px;top:350px;font:800 72px/1.05 ${s.head};text-transform:uppercase">Дауыс беру<br><span style="color:${s.accent}">нәтижесі</span></div>
  <svg width="${W}" height="560" style="position:absolute;left:-40px;top:520px" viewBox="-540 -470 1080 560">
    ${C ? '' : `<ellipse cx="0" cy="40" rx="470" ry="40" fill="${s.accent}" opacity=".08"/>`}
    ${dots}
    <text x="0" y="-40" text-anchor="middle" font-family="Montserrat" font-weight="900" font-size="120" fill="${s.yes}">270</text>
    <text x="0" y="10" text-anchor="middle" font-family="Montserrat" font-weight="600" font-size="30" fill="${s.muted}" letter-spacing="4">360 ОРЫННАН</text>
  </svg>
  <div style="position:absolute;left:110px;top:1010px">${legend}</div>
  <div class="src">Дереккөз: Азаттық радиосы, эфир 17.12.1991</div>
  ${sub(s, '<b>270</b> депутат тәуелсіздікті қолдады')}`);
}

// ---------- Scene 3: law document
function law(s) {
  const C = s === STYLES.C;
  const lines = (n, w = [100, 96, 92, 98, 70]) => [...Array(n)].map((_, i) => `<div style="height:13px;margin:13px 0;width:${w[i % w.length]}%;background:${s.paperInk};opacity:.22;border-radius:3px"></div>`).join('');
  return base(s, `
  <div class="badge">3D анимация</div>
  <div style="position:absolute;left:80px;right:160px;top:370px;display:flex;gap:22px">
    ${[['7', 'тарау'], ['18', 'бап'], ['1007-XII', 'заң нөмірі']].map(([a, b], i) => `<div style="flex:${i === 2 ? 1.6 : 1};padding:20px 22px;border:2px solid ${s.accent};${C ? 'background:#f7f2e6' : 'background:rgba(255,255,255,.04)'};border-radius:${C ? 0 : 18}px">
      <div style="font:900 ${i === 2 ? 50 : 76}px/1 'Montserrat';color:${s.accent}">${a}</div><div style="font:600 26px ${s.body};color:${s.muted};margin-top:8px;text-transform:uppercase;letter-spacing:3px">${b}</div></div>`).join('')}
  </div>
  <div style="position:absolute;left:150px;top:600px;width:700px;height:820px;perspective:1600px">
    <div style="position:absolute;inset:0;transform:rotateX(14deg) rotateZ(-4deg) rotateY(10deg);transform-origin:50% 100%;
      background:${s.paper};color:${s.paperInk};padding:56px 54px;box-shadow:0 60px 90px rgba(0,0,0,.6), 0 0 0 1px rgba(0,0,0,.1);
      ${C ? '' : 'background-image:linear-gradient(160deg,rgba(255,255,255,.3),rgba(0,0,0,.06))'}">
      <div style="text-align:center;font:700 25px/1.35 'PT Serif';text-transform:uppercase">Қазақстан Республикасының<br>мемлекеттік тәуелсіздігі туралы<br>Конституциялық заң</div>
      <div style="text-align:center;font:400 21px 'PT Serif';margin:16px 0 24px;opacity:.75">Алматы, 1991 жылғы 16 желтоқсан, № 1007-XII</div>
      ${lines(4)}
      <div style="position:relative;margin:26px -16px;padding:14px 16px;background:${s.accent}${C ? '33' : '40'};border-left:8px solid ${s.accent}">
        <div style="font:700 28px 'PT Serif'">1-бап</div>${lines(3, [100, 94, 60])}
      </div>
      ${lines(9)}
    </div>
  </div>
  <div style="position:absolute;right:160px;top:1120px;padding:22px 30px;background:${C ? '#141210' : s.accent};color:${C ? '#fff' : s.bg};font:800 38px/1.15 'Montserrat';box-shadow:0 20px 40px rgba(0,0,0,.5)">
    1-бап<br><span style="font-weight:600;font-size:28px">Дербес мемлекет</span></div>
  <div class="src">Дереккөз: «Әділет» АҚЖ, adilet.zan.kz</div>
  ${sub(s, 'Жеті тарау, <b>он сегіз бап</b>')}`);
}

// ---------- Scene 4: recognition map
function map(s) {
  const C = s === STYLES.C;
  const proj = geoOrthographic().rotate([-50, -44, 0]).scale(780).translate([540, 960]).clipAngle(90);
  const path = geoPath(proj);
  const hl = { 398: s.kz, 792: s.accent, 642: s.accent, 643: s.accent };
  const cs = countries.map(f => {
    const id = +f.id; const fill = id === 398 ? s.kz : hl[id] ? (C ? '#141210' : s.accent) : s.landc;
    const op = id === 398 ? 1 : hl[id] ? (C ? .55 : .38) : 1;
    return `<path d="${path(f) || ''}" fill="${fill}" fill-opacity="${op}" stroke="${C ? '#ece4d3' : s.bg}" stroke-width="1.2"/>`;
  }).join('');
  const almaty = [76.95, 43.25];
  const cities = [['Анкара', [32.85, 39.93], '16.12'], ['Бухарест', [26.10, 44.43], '17.12'], ['Мәскеу', [37.62, 55.75], '16–17.12*']];
  const arcs = cities.map(([n, c]) => {
    const it = geoInterpolate(c, almaty); const pts = [...Array(41)].map((_, i) => proj(it(i / 40)));
    // lift arc
    const d = pts.map((p, i) => { const h = Math.sin(Math.PI * i / 40) * 70; return `${i ? 'L' : 'M'}${p[0]},${p[1] - h}`; }).join('');
    return `<path d="${d}" fill="none" stroke="${C ? '#e01b1b' : s.accent}" stroke-width="6" stroke-linecap="round" ${C ? 'stroke-dasharray="14 10"' : `filter="url(#glow)"`}/>`;
  }).join('');
  const dot = (c, r, col) => { const p = proj(c); return `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${col}"/>`; };
  const labels = cities.map(([n, c, d]) => { const p = proj(c); return `${dot(c, 10, C ? '#141210' : '#fff')}
    <text x="${p[0] - 18}" y="${p[1] + 50}" text-anchor="end" font-family="Montserrat" font-weight="800" font-size="34" fill="${s.fg}" ${C ? '' : 'stroke="#000" stroke-width="6" paint-order="stroke"'}>${n}</text>
    <text x="${p[0] - 18}" y="${p[1] + 86}" text-anchor="end" font-family="Montserrat" font-weight="600" font-size="28" fill="${C ? '#e01b1b' : s.accent}" ${C ? '' : 'stroke="#000" stroke-width="6" paint-order="stroke"'}>${d}</text>`; }).join('');
  const a = proj(almaty);
  return base(s, `
  <svg width="${W}" height="${H}" style="position:absolute;inset:0">
    <defs><filter id="glow"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <radialGradient id="atm"><stop offset="85%" stop-color="${s.accent}" stop-opacity="0"/><stop offset="100%" stop-color="${C ? '#000' : s.accent}" stop-opacity="${C ? .15 : .35}"/></radialGradient></defs>
    <circle cx="540" cy="960" r="800" fill="url(#atm)"/>
    <circle cx="540" cy="960" r="780" fill="${s.ocean}"/>
    <path d="${path(geoGraticule10())}" fill="none" stroke="${s.fg}" stroke-opacity=".07"/>
    ${cs}${arcs}${labels}
    <circle cx="${a[0]}" cy="${a[1]}" r="40" fill="${C ? '#e01b1b' : s.accent}" opacity=".25"/>
    <circle cx="${a[0]}" cy="${a[1]}" r="14" fill="${C ? '#e01b1b' : '#fff'}" stroke="${C ? '#fff' : s.accent}" stroke-width="5"/>
    <text x="${a[0] + 10}" y="${a[1] - 34}" text-anchor="middle" font-family="Montserrat" font-weight="900" font-size="40" fill="${s.fg}" ${C ? '' : 'stroke="#000" stroke-width="7" paint-order="stroke"'}>АЛМАТЫ</text>
  </svg>
  <div style="position:absolute;left:80px;right:160px;top:300px;font:800 64px/1.05 ${s.head};text-transform:uppercase;${C ? 'background:#f7f2e6;padding:16px 20px;display:inline-block' : 'text-shadow:0 4px 20px #000'}">Алғаш<br><span style="color:${C ? '#e01b1b' : s.accent}">мойындағандар</span></div>
  <div style="position:absolute;left:80px;top:1290px;padding:18px 26px;${C ? 'background:#141210;color:#fff' : `background:rgba(0,0,0,.55);border:2px solid ${s.accent}`};font:800 40px 'Montserrat'">
    <span style="color:${C ? '#ffd84a' : s.accent}">ТҮРКИЯ</span> · 16.12.1991 · бірінші</div>
  <div class="src" style="top:1400px">Дереккөз: ҚР СІМ · *Ресей күні газеттерде әртүрлі</div>
  ${sub(s, 'Тәуелсіздігімізді алғаш <b>Түркия</b> мойындады')}`);
}

// ---------- Scene 5: final
function fin(s) {
  const C = s === STYLES.C;
  return base(s, `
  <div style="position:absolute;left:0;right:0;top:360px;text-align:center">
    <div style="font:600 44px ${s.body};letter-spacing:12px;color:${s.muted}">1991 — 2026</div>
    <div style="font:900 430px/1 ${C ? "'Oswald'" : "'Montserrat'"},sans-serif;color:${s.accent};letter-spacing:-12px;margin-top:10px;${C ? '' : `text-shadow:0 0 80px ${s.accent}55`}">35</div>
    <div style="font:800 96px/1 ${s.head};text-transform:uppercase;margin-top:-10px">жыл</div>
    <div style="font:500 40px/1.4 ${s.body};margin:60px 140px 0 80px;color:${s.fg}">Өткеннің аманаты,<br>бүгіннің жауапкершілігі,<br>болашақтың бағдары</div>
    <div style="display:inline-block;margin-top:70px;padding:20px 44px;border-radius:60px;${C ? 'background:#e01b1b;color:#fff' : `background:${s.accent};color:${s.bg}`};font:800 50px 'Montserrat'">@qanagat_nurbol</div>
  </div>
  ${sub(s, 'Қазақстанның Тәуелсіздігіне <b>35 жыл!</b>')}`);
}

const SCENES = { '1_hook': hook, '2_vote': vote, '3_law': law, '4_map': map, '5_final': fin };
fs.mkdirSync('out', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const [sk, s] of Object.entries(STYLES)) for (const [nk, fn] of Object.entries(SCENES)) {
  const f = `out/${sk}_${nk}.html`; fs.writeFileSync(f, fn(s));
  await page.goto('file://' + process.cwd() + '/' + f); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(150);
  await page.screenshot({ path: `out/${sk}_${nk}.png` }); console.log(sk, nk);
}
await browser.close();
