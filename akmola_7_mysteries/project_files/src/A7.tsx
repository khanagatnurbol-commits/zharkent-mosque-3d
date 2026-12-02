import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import '@fontsource/noto-sans/800.css';
import GEO from './a7geo.json';
import WORDS from './a7words.json';

export const FPS = 30;
export const DURATION = 105;
const W = 1080, H = 1920;
// safe zones (1080x1920 base): top 13%, right 15%, bottom 25%, left 6%
const SAFE_L = 65, SAFE_R = 1080 - 162, SAFE_B = 1440;
const SAFE_CX = (SAFE_L + SAFE_R) / 2;
const MAP_CY = 790;
const FONT = '"Noto Sans", sans-serif';
const TITLE_FONT = 'Montserrat, "Noto Sans", sans-serif';
const GOLD = '#f5c451';

type Wd = {text: string; start: number; end: number};
const Wds = WORDS as Wd[];
const G = GEO as any;
const img = (p: string) => staticFile('a7/' + p);

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.inOut(Easing.cubic);
const lin = (t: number, a: number, b: number, v0: number, v1: number, e = ease) =>
  interpolate(t, [a, b], [v0, v1], {...clamp, easing: e});
const fadeWin = (t: number, a: number, b: number, f = 0.4) =>
  Math.min(lin(t, a, a + f, 0, 1), lin(t, b - f, b, 1, 0));

// ---------------- sections ----------------
type SiteKey = 'kalachi' | 'kumai' | 'kobeituz' | 'zhumbaktas' | 'kenesary' | 'bytygai' | 'korgalzhyn';
const SEC = {
  hook: [0, 10.0], map: [10.0, 14.3], kalachi: [14.3, 28.8], kumai: [28.8, 41.6], kobeituz: [41.6, 52.3],
  zhumbaktas: [52.3, 61.3], kenesary: [61.3, 70.8], bytygai: [70.8, 82.0], korgalzhyn: [82.0, 94.5], outro: [94.5, 105],
} as const;

const SITES: {key: SiteKey; n: number; name: string; district: string; photoStart: number; prev?: SiteKey; overview: number}[] = [
  {key: 'kalachi', n: 1, name: 'КАЛАЧИ', district: 'Есіл ауданы', photoStart: 17.8, overview: 0.225},
  {key: 'kumai', n: 2, name: 'ҚҰМАЙ', district: 'Ерейментау ауданы', photoStart: 32.4, prev: 'kalachi', overview: 0.2},
  {key: 'kobeituz', n: 3, name: 'КӨБЕЙТҰЗ', district: 'Ерейментау ауданы', photoStart: 45.0, prev: 'kumai', overview: 1.4},
  {key: 'zhumbaktas', n: 4, name: 'ЖҰМБАҚТАС', district: 'Бурабай ауданы', photoStart: 55.7, prev: 'kobeituz', overview: 0.3},
  {key: 'kenesary', n: 5, name: 'КЕНЕСАРЫ ҮҢГІРІ', district: 'Бурабай ауданы', photoStart: 63.8, prev: 'zhumbaktas', overview: 5},
  {key: 'bytygai', n: 6, name: 'БЫТЫҒАЙ', district: 'Қорғалжын ауданы', photoStart: 74.0, prev: 'kenesary', overview: 0.3},
  {key: 'korgalzhyn', n: 7, name: 'ҚОРҒАЛЖЫН', district: 'Қорғалжын ауданы', photoStart: 84.9, prev: 'bytygai', overview: 1.6},
];
const DISTRICT_OF: Record<SiteKey, string> = {
  kalachi: 'esil', kumai: 'ereymentau', kobeituz: 'ereymentau', zhumbaktas: 'burabay', kenesary: 'burabay', bytygai: 'korgalzhyn', korgalzhyn: 'korgalzhyn',
};

// ---------------- camera ----------------
type Cam = {x: number; y: number; s: number};
const P = (k: string) => ({x: G.pts[k][0], y: G.pts[k][1]});
const akmBox = (() => {
  const nums = (G.akmola as string).match(/-?\d+(\.\d+)?/g)!.map(Number);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < nums.length; i += 2) {
    x0 = Math.min(x0, nums[i]); x1 = Math.max(x1, nums[i]); y0 = Math.min(y0, nums[i + 1]); y1 = Math.max(y1, nums[i + 1]);
  }
  return {x0, x1, y0, y1};
})();
const AKM: Cam = {x: (akmBox.x0 + akmBox.x1) / 2, y: (akmBox.y0 + akmBox.y1) / 2, s: (SAFE_R - SAFE_L) / (akmBox.x1 - akmBox.x0)};
const KZ: Cam = {x: 91542 - 3200, y: 45500, s: 0.07};
const CLOSE = 13;
const at = (k: string, s: number): Cam => ({...P(k), s});
const mid = (a: string, b: string, s: number): Cam => ({x: (P(a).x + P(b).x) / 2, y: (P(a).y + P(b).y) / 2, s});

const KEYS: [number, Cam][] = (() => {
  const k: [number, Cam][] = [[0, KZ], [10.0, KZ], [11.8, AKM], [14.3, AKM]];
  for (const s of SITES) {
    const [S] = SEC[s.key];
    if (s.prev) {
      k.push([S, at(s.prev, CLOSE)]);
      k.push([S + 1.1, mid(s.prev, s.key, s.overview)]);
      k.push([S + 2.3, mid(s.prev, s.key, s.overview)]);
    } else {
      k.push([S + 0.8, AKM]);
    }
    k.push([s.photoStart - 0.6, at(s.key, CLOSE)]);
  }
  // Korgalzhyn: pull back to the lake system at 88.2
  k.push([88.0, at('korgalzhyn', CLOSE)]);
  k.push([89.6, {x: P('korgalzhyn').x - 40, y: P('korgalzhyn').y, s: 1.15}]);
  k.push([94.3, {x: P('korgalzhyn').x - 40, y: P('korgalzhyn').y, s: 1.0}]);
  k.push([96.0, {...AKM, s: AKM.s * 0.8}]);
  k.push([105, {...AKM, s: AKM.s * 0.83}]);
  return k.sort((a, b) => a[0] - b[0]);
})();

const camAt = (t: number): Cam => {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
  const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1];
  const u = t1 > t0 ? ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))) : 1;
  // log-space zoom, position follows the zoom smoothly
  const ls = Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * u;
  // zooming out: lift first, then travel; zooming in: travel first, then descend
  const up = b.s < a.s * 0.8 ? u * u * u : b.s > a.s * 1.25 ? 1 - (1 - u) ** 3 : u;
  return {x: a.x + (b.x - a.x) * up, y: a.y + (b.y - a.y) * up, s: Math.exp(ls)};
};
const toScreen = (c: Cam, p: {x: number; y: number}) => ({x: SAFE_CX + (p.x - c.x) * c.s, y: MAP_CY + (p.y - c.y) * c.s});

// ---------------- map ----------------
const MapLayer: React.FC<{t: number}> = ({t}) => {
  const c = camAt(t);
  const tr = `translate(${SAFE_CX - c.x * c.s}px, ${MAP_CY - c.y * c.s}px) scale(${c.s})`;
  const M = G.mosaics;
  const box = (k: string, extra?: React.CSSProperties): React.CSSProperties => ({position: 'absolute', left: M[k].x, top: M[k].y, width: M[k].w, height: M[k].h, ...extra});
  const borderDraw = lin(t, 10.6, 12.6, 0, 1);
  const activeSite = SITES.find((s) => t >= SEC[s.key][0] && t < SEC[s.key][1]);
  const curDistrict = activeSite ? DISTRICT_OF[activeSite.key] : undefined;
  const showSiteMosaic = (k: SiteKey) => c.s > 0.8 && Math.hypot(c.x - P(k).x, c.y - P(k).y) < 120 + 1100 / c.s;
  const sw = (px: number) => px / c.s;
  return (
    <AbsoluteFill style={{background: '#05080c', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: tr}}>
        {c.s < 1.2 ? <Img src={img('kz.jpg')} style={box('kz')} /> : null}
        {c.s < 12 || !SITES.some((x) => showSiteMosaic(x.key)) ? <Img src={img('akm.jpg')} style={box('akm', {opacity: lin(c.s, 0.08, 0.16, 0, 1, Easing.linear)})} /> : null}
        {SITES.map((s) => showSiteMosaic(s.key) ? <Img key={s.key} src={img(`site_${s.key}.jpg`)} style={box(s.key, {opacity: lin(c.s, 1.2, 3, 0, 1, Easing.linear)})} /> : null)}
        <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={1} height={1}>
          <defs>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={sw(5)} result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          {/* darken outside of Akmola */}
          {c.s < 1.5 ? <path d={'M0 0 H200000 V120000 H0Z ' + G.akmola} fill="rgba(3,6,10,0.55)" fillRule="evenodd" opacity={lin(t, 11.2, 12.6, 0, 1)} /> : null}
          <path d={G.kz} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={sw(2)} strokeLinejoin="round" />
          <path d={G.akm_districts} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={sw(1.2)} opacity={lin(t, 12.4, 13.4, 0, 1)} />
          {curDistrict ? <path d={G.districts[curDistrict]} fill="rgba(245,196,81,0.10)" stroke="rgba(245,196,81,0.85)" strokeWidth={sw(2.5)} strokeDasharray={`${sw(10)} ${sw(7)}`} /> : null}
          <path d={G.astana} fill="rgba(255,255,255,0.18)" stroke="#fff" strokeWidth={sw(1.5)} opacity={lin(t, 12.0, 12.8, 0, 1)} />
          <path d={G.akmola} fill="none" stroke={GOLD} strokeWidth={sw(4)} filter={c.s < 1 ? 'url(#glow)' : undefined} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - borderDraw} strokeLinejoin="round" />
          {/* route lines between sites */}
          {SITES.filter((s) => s.prev).map((s) => {
            const [S] = SEC[s.key];
            const p = lin(t, S + 0.9, S + 2.2, 0, 1);
            if (p <= 0) return null;
            const a = P(s.prev!), b = P(s.key);
            return <line key={s.key} x1={a.x} y1={a.y} x2={a.x + (b.x - a.x) * p} y2={a.y + (b.y - a.y) * p} stroke={GOLD} strokeWidth={sw(4)} strokeLinecap="round" filter={c.s < 1 ? 'url(#glow)' : undefined} opacity={t > 94.5 ? lin(t, 94.5, 95.5, 1, 0.55) : 1} />;
          })}
        </svg>
      </div>
      <MapLabels t={t} c={c} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};

const Pin: React.FC<{x: number; y: number; t: number; t0: number; active?: boolean}> = ({x, y, t, t0, active}) => {
  const p = lin(t, t0, t0 + 0.4, 0, 1, Easing.out(Easing.back(2)));
  if (p <= 0) return null;
  const pulse = active ? (t * 1.2) % 1 : 0;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${p})`}}>
      {active ? <div style={{position: 'absolute', left: -30 * (0.4 + pulse), top: -30 * (0.4 + pulse), width: 60 * (0.4 + pulse), height: 60 * (0.4 + pulse), borderRadius: '50%', border: `3px solid ${GOLD}`, opacity: 1 - pulse}} /> : null}
      <div style={{width: 18, height: 18, borderRadius: '50%', background: GOLD, border: '3px solid #fff', boxShadow: `0 0 18px ${GOLD}`}} />
    </div>
  );
};

const MapText: React.FC<{x: number; y: number; children: React.ReactNode; size?: number; color?: string; o?: number; align?: 'left' | 'right'}> = ({x, y, children, size = 30, color = '#fff', o = 1, align = 'left'}) => {
  const tx = align === 'left' ? Math.min(Math.max(x, SAFE_L), SAFE_R - 330) : Math.max(x, SAFE_L + 10);
  return (
    <div style={{position: 'absolute', left: tx, top: y, transform: `translate(${align === 'left' ? '0' : '-100%'},-50%)`, opacity: o, fontFamily: FONT, fontWeight: 700, fontSize: size, color, textShadow: '0 2px 8px rgba(0,0,0,.9), 0 0 2px #000', whiteSpace: 'nowrap'}}>{children}</div>
  );
};

const MapLabels: React.FC<{t: number; c: Cam}> = ({t, c}) => {
  const ast = toScreen(c, P('astana')), kok = toScreen(c, P('kokshetau'));
  const cityO = Math.min(lin(t, 12.0, 12.6, 0, 1), c.s < 0.9 ? 1 : lin(c.s, 0.9, 1.6, 1, 0), lin(t, 94.6, 95.2, 1, 0));
  const kzO = lin(t, 10.0, 10.6, 0, 1) * lin(t, 11.0, 11.8, 1, 0);
  const regionO = fadeWin(t, 12.2, 14.4, 0.5);
  const active = SITES.find((s) => t >= SEC[s.key][0] && t < SEC[s.key][1]);
  return (
    <AbsoluteFill>
      <MapText x={toScreen(c, P('kzc')).x - 140} y={toScreen(c, P('kzc')).y} size={46} o={kzO}>ҚАЗАҚСТАН</MapText>
      <MapText x={SAFE_L + 10} y={1170} size={40} color={GOLD} o={regionO}>АҚМОЛА ОБЛЫСЫ</MapText>
      {/* cities */}
      <div style={{opacity: cityO}}>
        <div style={{position: 'absolute', left: ast.x - 7, top: ast.y - 7, width: 14, height: 14, background: '#fff', transform: 'rotate(45deg)'}} />
        <MapText x={ast.x + 16} y={ast.y + 24} size={26}>Астана</MapText>
        <div style={{position: 'absolute', left: kok.x - 7, top: kok.y - 7, width: 14, height: 14, borderRadius: 7, background: '#fff'}} />
        <MapText x={kok.x + 14} y={kok.y - 22} size={26}>Көкшетау</MapText>
      </div>
      {SITES.map((s, i) => {
        const p = toScreen(c, P(s.key));
        const isActive = active?.key === s.key;
        const t0 = 12.6 + i * 0.16;
        const lab = isActive ? fadeWin(t, SEC[s.key][0] + 1.3, s.photoStart - 0.3, 0.35) : 0;
        const outroLab = lin(t, 95.4 + i * 0.12, 95.8 + i * 0.12, 0, 1);
        const far = c.s < 2.5 || isActive;
        return (
          <React.Fragment key={s.key}>
            {far ? <Pin x={p.x} y={p.y} t={t} t0={t0} active={isActive} /> : null}
            {lab > 0 ? (
              <div style={{position: 'absolute', left: Math.min(Math.max(p.x + 26, SAFE_L), SAFE_R - 360), top: p.y - 92, opacity: lab, fontFamily: FONT, background: 'rgba(8,12,18,0.78)', borderLeft: `5px solid ${GOLD}`, padding: '10px 18px', borderRadius: 8}}>
                <div style={{fontSize: 22, fontWeight: 700, color: GOLD, letterSpacing: 2}}>{s.district.toUpperCase()}</div>
                <div style={{fontSize: 34, fontWeight: 800, color: '#fff'}}>№{s.n} {s.name}</div>
              </div>
            ) : null}
            {t > 95.3 ? <OutroThumb s={s} x={p.x} y={p.y} o={outroLab} i={i} /> : null}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

const THUMB: Record<SiteKey, string> = {
  kalachi: '02_kalachi/street.jpg', kumai: '03_kumai/kos_batyr.jpg', kobeituz: '04_kobeituz/kobeituz_02.jpg', zhumbaktas: '05_zhumbaktas/zhumbaktas_02.jpg',
  kenesary: '06_kenesary/cave_front.jpg', bytygai: '07_bytygai/mausoleum.jpg', korgalzhyn: '08_korgalzhyn/flamingo_flight.jpg',
};
// thumbnail offsets so they don't overlap each other (Kenesary/Zhumbaktas are 3 km apart)
const THUMB_OFF: Record<SiteKey, [number, number]> = {
  kalachi: [0, -85], zhumbaktas: [-95, -20], kenesary: [95, -10], kumai: [-30, 85], kobeituz: [60, -80], bytygai: [85, 60], korgalzhyn: [-85, 55],
};
const OutroThumb: React.FC<{s: (typeof SITES)[number]; x: number; y: number; o: number; i: number}> = ({s, x, y, o}) => {
  const [dx, dy] = THUMB_OFF[s.key];
  const cx = Math.min(Math.max(x + dx, SAFE_L + 50), SAFE_R - 50);
  return (
    <div style={{position: 'absolute', left: cx - 46, top: y + dy - 46, width: 92, height: 92, borderRadius: '50%', overflow: 'hidden', border: `4px solid ${GOLD}`, boxShadow: '0 6px 20px rgba(0,0,0,.6)', opacity: o, transform: `scale(${0.6 + 0.4 * o})`}}>
      <Img src={img(THUMB[s.key])} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    </div>
  );
};

// ---------------- photos ----------------
type Shot = {src: string; a: number; b: number; ty?: number; pan?: [number, number]; zoom?: [number, number]; py?: number; card?: boolean; tag?: string; caption?: string; grade?: string};
const SHOTS: Shot[] = [
  // hook
  {src: '02_kalachi/sleeping_children.jpg', a: 0, b: 2.75, pan: [35, 45], zoom: [1.18, 1.05], grade: 'saturate(0.75) contrast(1.1) brightness(0.85)', tag: 'Иллюстрация'},
  {src: '04_kobeituz/kobeituz_01.jpg', a: 2.6, b: 5.05, pan: [20, 55], zoom: [1.1, 1.2]},
  {src: '05_zhumbaktas/zhumbaktas_03.jpg', a: 4.9, b: 6.0, pan: [45, 55], zoom: [1.05, 1.15]},
  {src: '05_zhumbaktas/zhumbaktas_02.jpg', a: 5.85, b: 6.95, pan: [55, 45], zoom: [1.15, 1.05]},
  {src: '05_zhumbaktas/zhumbaktas_01.jpg', a: 6.8, b: 8.0, pan: [50, 60], zoom: [1.05, 1.15]},
  // 1 Kalachi
  {src: '02_kalachi/street.jpg', a: 17.8, b: 19.3, pan: [40, 52], zoom: [1.05, 1.15], caption: 'Калачи ауылы'},
  {src: '02_kalachi/hospital.jpg', a: 19.15, b: 20.7, card: true, zoom: [1.0, 1.05], caption: 'Ауруханадағы тұрғын'},
  {src: '02_kalachi/house.jpg', a: 20.55, b: 22.6, pan: [45, 60], zoom: [1.1, 1.2]},
  {src: '02_kalachi/krasnogorsk_drone.jpg', a: 22.45, b: 25.0, pan: [30, 60], zoom: [1.15, 1.05], caption: 'Красногорск · бұрынғы уран кеніші кенті'},
  {src: '02_kalachi/krasnogorsk_ruins_winter.jpg', a: 24.85, b: 29.0, pan: [40, 60], zoom: [1.05, 1.12], grade: 'brightness(0.45) saturate(0.6)'},
  // 2 Kumai
  {src: '03_kumai/satellite.jpg', a: 32.4, b: 33.8, pan: [50, 50], zoom: [1.35, 1.1], caption: 'Құмай кешені · жоғарыдан көрініс'},
  {src: '03_kumai/stone_ring.jpg', a: 33.65, b: 35.4, pan: [30, 60], zoom: [1.05, 1.15], caption: 'Тас қоршау'},
  {src: '03_kumai/kos_batyr.jpg', a: 35.25, b: 38.2, pan: [15, 85], zoom: [1.05, 1.1], caption: 'Қос батыр'},
  {src: '03_kumai/balbal.jpg', a: 38.05, b: 41.8, pan: [50, 50], zoom: [1.14, 1.22], ty: 110},
  // 3 Kobeituz
  {src: '04_kobeituz/kobeituz_02.jpg', a: 45.0, b: 46.8, pan: [20, 60], zoom: [1.05, 1.15]},
  {src: '04_kobeituz/kobeituz_03.jpg', a: 46.65, b: 48.0, pan: [60, 40], zoom: [1.1, 1.2]},
  {src: '04_kobeituz/salt_closeup.jpg', a: 47.85, b: 52.5, pan: [50, 50], zoom: [1.0, 1.15], grade: 'brightness(0.55)'},
  // 4 Zhumbaktas
  {src: '05_zhumbaktas/zhumbaktas_02.jpg', a: 55.7, b: 57.0, pan: [25, 60], zoom: [1.05, 1.12], caption: '1-ракурс'},
  {src: '05_zhumbaktas/zhumbaktas_03.jpg', a: 56.85, b: 58.4, pan: [60, 40], zoom: [1.1, 1.05], caption: '2-ракурс'},
  {src: '05_zhumbaktas/zhumbaktas_01.jpg', a: 58.25, b: 61.5, pan: [35, 60], zoom: [1.05, 1.15], caption: '3-ракурс'},
  // 5 Kenesary
  {src: '06_kenesary/cave_aerial.jpg', a: 63.8, b: 66.2, pan: [30, 55], zoom: [1.05, 1.2], caption: 'Гранитті жартас'},
  {src: '06_kenesary/cave_front.jpg', a: 66.05, b: 71.0, pan: [40, 55], zoom: [1.0, 1.25], py: 60, caption: 'Кенесары үңгірі'},
  // 6 Bytygai
  {src: '07_bytygai/mausoleum.jpg', a: 74.0, b: 77.0, pan: [30, 55], zoom: [1.05, 1.15], caption: 'Бытығай кесенесі'},
  {src: '07_bytygai/excavation.jpg', a: 76.85, b: 82.2, pan: [65, 35], zoom: [1.05, 1.15], caption: 'Археологиялық қазба'},
  // 7 Korgalzhyn
  {src: '08_korgalzhyn/flamingo_colony.jpg', a: 84.9, b: 86.7, pan: [30, 60], zoom: [1.1, 1.2], tag: 'Иллюстрация'},
  {src: '08_korgalzhyn/flamingo_flight.jpg', a: 86.55, b: 88.3, pan: [60, 35], zoom: [1.05, 1.15], tag: 'Иллюстрация'},
];

// an outgoing shot stays fully opaque until the next one has faded in on top of it
const followed = (s: Shot) => SHOTS.find((n) => n !== s && n.a > s.a && n.a >= s.b - 0.6 && n.a <= s.b);
const shotOpacity = (s: Shot, t: number) => {
  const nx = followed(s);
  if (nx) return t < nx.a + 0.36 ? lin(t, s.a, s.a + 0.35, 0, 1) : 0;
  return fadeWin(t, s.a, s.b, 0.35);
};
const PhotoShot: React.FC<{s: Shot; t: number}> = ({s, t}) => {
  const o = shotOpacity(s, t);
  if (o <= 0) return null;
  const u = lin(t, s.a, s.b, 0, 1, Easing.linear);
  const z = s.zoom ? s.zoom[0] + (s.zoom[1] - s.zoom[0]) * u : 1.05;
  const px = s.pan ? s.pan[0] + (s.pan[1] - s.pan[0]) * u : 50;
  const grade = `contrast(1.06) saturate(1.06) ${s.grade ?? ''}`;
  const capO = fadeWin(t, s.a + 0.3, s.b - 0.1, 0.3);
  return (
    <AbsoluteFill style={{opacity: o}}>
      {s.card ? (
        <>
          <Img src={img(s.src)} style={{position: 'absolute', inset: -60, width: W + 120, height: H + 120, objectFit: 'cover', filter: 'blur(30px) brightness(0.45)'}} />
          <div style={{position: 'absolute', left: SAFE_L + 40, top: 560, width: SAFE_R - SAFE_L - 80, height: 400, overflow: 'hidden', borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,.6)', border: '3px solid rgba(255,255,255,.85)'}}>
            <Img src={img(s.src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 45%', transform: `scale(${z})`, filter: grade}} />
          </div>
        </>
      ) : (
        <Img src={img(s.src)} style={{width: W, height: H, objectFit: 'cover', objectPosition: `${px}% ${s.py ?? 50}%`, transform: `translateY(${s.ty ?? 0}px) scale(${z})`, filter: grade}} />
      )}
      {s.caption ? <div style={{position: 'absolute', left: SAFE_L, top: 905, opacity: capO, fontFamily: FONT, fontSize: 26, fontWeight: 700, color: '#fff', background: 'rgba(0,0,0,.5)', padding: '6px 14px', borderRadius: 6}}>{s.caption}</div> : null}
      {s.tag ? <div style={{position: 'absolute', right: 1080 - SAFE_R, top: 905, fontFamily: FONT, fontSize: 20, fontWeight: 700, color: 'rgba(255,255,255,.85)', border: '1.5px solid rgba(255,255,255,.6)', padding: '3px 10px', borderRadius: 4, background: 'rgba(0,0,0,.35)'}}>{s.tag}</div> : null}
    </AbsoluteFill>
  );
};

// ---------------- overlays ----------------
const TitleBlock: React.FC<{t: number}> = ({t}) => {
  const s = SITES.find((x) => t >= SEC[x.key][0] && t < SEC[x.key][1]);
  if (!s) return null;
  const t0 = s.photoStart - 0.2;
  const o = fadeWin(t, t0, SEC[s.key][1], 0.4);
  if (o <= 0) return null;
  const y = lin(t, t0, t0 + 0.5, 30, 0, Easing.out(Easing.cubic));
  return (
    <div style={{position: 'absolute', left: SAFE_L, top: 345, opacity: o, transform: `translateY(${y}px)`, fontFamily: FONT}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
        <div style={{fontFamily: TITLE_FONT, fontWeight: 900, fontSize: 30, color: '#111', background: GOLD, borderRadius: 6, padding: '2px 12px'}}>№{s.n}</div>
        <div style={{fontSize: 26, fontWeight: 700, color: '#fff', textShadow: '0 2px 8px #000'}}>{s.district}</div>
      </div>
      <div style={{fontFamily: TITLE_FONT, fontWeight: 900, fontSize: s.name.length > 10 ? 70 : 88, color: '#fff', lineHeight: 1.05, marginTop: 6, textShadow: '0 4px 0 rgba(0,0,0,.35), 0 8px 30px rgba(0,0,0,.7)'}}>{s.name}</div>
    </div>
  );
};

type Chip = {t: number; end: number; text: string; kind?: 'fact' | 'legend' | 'note' | 'gold'};
const wt = (i: number) => Wds[i].start;
const CHIPS: Chip[] = [
  {t: wt(32), end: 28.6, text: '2013 жылдан бері', kind: 'gold'},
  {t: wt(41), end: 28.6, text: 'Жұмбақ ұйқы құбылысы'},
  {t: wt(51), end: 28.6, text: 'Ресми болжам: көміртек тотығы (CO)', kind: 'fact'},
  {t: wt(54), end: 28.6, text: 'Оттегі тапшылығы'},
  {t: wt(61), end: 41.4, text: 'Қола дәуірі – орта ғасырлар', kind: 'gold'},
  {t: wt(68), end: 41.4, text: 'Қос батыр · VII–VIII ғасырлар'},
  {t: wt(73), end: 41.4, text: 'Ежелгі түркі мәдениеті'},
  {t: wt(82), end: 52.1, text: 'Тұзды көл'},
  {t: wt(85), end: 52.1, text: 'Әрдайым қызғылт емес', kind: 'note'},
  {t: wt(96), end: 52.1, text: 'Микроағзалар'},
  {t: wt(97), end: 52.1, text: 'Табиғи пигменттер', kind: 'gold'},
  {t: wt(102), end: 61.1, text: 'Бір жартас', kind: 'gold'},
  {t: wt(105), end: 61.1, text: 'Жас қыз'},
  {t: wt(107), end: 61.1, text: 'Қарт әйел'},
  {t: wt(110), end: 61.1, text: 'Сфинкс'},
  {t: wt(118), end: 70.6, text: 'Гранитті үңгір'},
  {t: wt(120), end: 70.6, text: 'Тарихи тұлға: Кенесары Қасымұлы, XIX ғ.', kind: 'fact'},
  {t: wt(126), end: 70.6, text: 'Хан осында аялдаған — ел аңызы', kind: 'legend'},
  {t: wt(137), end: 81.8, text: 'Ортағасырлық сәулет', kind: 'gold'},
  {t: wt(142), end: 81.8, text: 'Нұра өзені'},
  {t: wt(147), end: 81.8, text: 'Археологиялық мұра'},
  {t: wt(153), end: 94.3, text: '1968 — қорық құрылды', kind: 'gold'},
  {t: wt(157), end: 94.3, text: 'Қызғылт қоқиқаздар'},
  {t: wt(164), end: 94.3, text: '2008 — ЮНЕСКО мұрасы', kind: 'gold'},
  {t: wt(170), end: 94.3, text: 'Теңіз–Қорғалжын көлдері'},
];
const Chips: React.FC<{t: number}> = ({t}) => {
  const live = CHIPS.filter((c) => t >= c.t - 0.05 && t < c.end);
  if (!live.length) return null;
  return (
    <div style={{position: 'absolute', left: SAFE_L, top: 965, width: SAFE_R - SAFE_L, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10}}>
      {live.slice(-4).map((c) => {
        const p = lin(t, c.t, c.t + 0.35, 0, 1, Easing.out(Easing.cubic)) * lin(t, c.end - 0.3, c.end, 1, 0);
        const st: React.CSSProperties =
          c.kind === 'gold' ? {background: GOLD, color: '#16120a'}
          : c.kind === 'legend' ? {background: 'rgba(40,20,70,.75)', color: '#fff', border: '2px dashed rgba(255,255,255,.8)'}
          : c.kind === 'fact' ? {background: 'rgba(10,14,20,.8)', color: '#fff', borderLeft: `6px solid ${GOLD}`}
          : c.kind === 'note' ? {background: 'rgba(10,14,20,.7)', color: '#ffd9e4', fontStyle: 'italic'}
          : {background: 'rgba(10,14,20,.72)', color: '#fff'};
        return <div key={c.text} style={{fontFamily: FONT, fontWeight: 700, fontSize: 30, padding: '8px 18px', borderRadius: 10, opacity: p, transform: `translateX(${(1 - p) * -40}px)`, maxWidth: SAFE_R - SAFE_L, ...st}}>{c.text}</div>;
      })}
    </div>
  );
};

// Kalachi science panel: CO up / O2 down
const SciencePanel: React.FC<{t: number}> = ({t}) => {
  const o = fadeWin(t, 25.0, 28.8, 0.4);
  if (o <= 0) return null;
  const u = lin(t, 25.3, 27.8, 0, 1);
  const bar = (label: string, v: number, color: string) => (
    <div style={{marginTop: 14}}>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 26, color: '#fff'}}>{label}</div>
      <div style={{height: 22, background: 'rgba(255,255,255,.15)', borderRadius: 11, overflow: 'hidden', width: 470}}>
        <div style={{height: '100%', width: `${v * 100}%`, background: color, borderRadius: 11}} />
      </div>
    </div>
  );
  return (
    <div style={{position: 'absolute', left: SAFE_L, top: 560, width: SAFE_R - SAFE_L, opacity: o, display: 'flex', gap: 24, alignItems: 'center', background: 'rgba(8,12,18,.72)', borderRadius: 18, padding: 22, border: '1px solid rgba(255,255,255,.2)'}}>
      <div style={{width: 230, height: 230, borderRadius: 14, overflow: 'hidden', background: '#fff', flexShrink: 0}}>
        <Img src={img('99_science/co_molecule.jpg')} style={{width: '100%', height: '100%', objectFit: 'contain', transform: `rotate(${u * 20 - 10}deg)`}} />
      </div>
      <div>
        <div style={{fontFamily: TITLE_FONT, fontWeight: 900, fontSize: 34, color: GOLD}}>CO · O₂</div>
        {bar('Көміртек тотығы', 0.15 + 0.6 * u, '#e5533d')}
        {bar('Оттегі', 0.85 - 0.35 * u, '#4fb3ff')}
        <div style={{fontFamily: FONT, fontSize: 20, color: 'rgba(255,255,255,.75)', marginTop: 12}}>Схема · толық дәлелденбеген болжам</div>
      </div>
    </div>
  );
};

// Kobeituz microscope panel
const MicroPanel: React.FC<{t: number}> = ({t}) => {
  const o = fadeWin(t, 48.9, 52.2, 0.4);
  if (o <= 0) return null;
  const u = lin(t, 48.9, 52.2, 0, 1, Easing.linear);
  return (
    <div style={{position: 'absolute', left: SAFE_CX - 220, top: 545, width: 440, height: 440, opacity: o, transform: `scale(${0.9 + 0.1 * Math.min(1, u * 3)})`}}>
      <div style={{width: 440, height: 440, borderRadius: '50%', overflow: 'hidden', border: '8px solid #222', boxShadow: '0 0 0 4px rgba(255,255,255,.6), 0 20px 60px rgba(0,0,0,.7)'}}>
        <Img src={img(u < 0.5 ? '99_science/micro_02.jpg' : '99_science/micro_01.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.1 + u * 0.25}) rotate(${u * 8}deg)`}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: -48, textAlign: 'center', fontFamily: FONT, fontSize: 24, fontWeight: 700, color: '#fff', textShadow: '0 2px 6px #000'}}>Микроскоп · <i>Dunaliella salina</i> (иллюстрация)</div>
    </div>
  );
};

const UnescoBadge: React.FC<{t: number}> = ({t}) => {
  const o = fadeWin(t, wt(174) - 0.2, 94.3, 0.4);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left: SAFE_R - 250, top: 560, width: 240, opacity: o, transform: `scale(${0.8 + 0.2 * o})`, textAlign: 'center', fontFamily: FONT, background: 'rgba(8,12,18,.8)', border: `3px solid ${GOLD}`, borderRadius: 16, padding: '14px 10px'}}>
      <div style={{fontFamily: TITLE_FONT, fontWeight: 900, fontSize: 40, color: GOLD}}>ЮНЕСКО</div>
      <div style={{fontSize: 20, fontWeight: 700, color: '#fff'}}>Дүниежүзілік табиғи мұра · 2008</div>
      <div style={{fontSize: 18, color: 'rgba(255,255,255,.8)', marginTop: 4}}>«Сарыарқа»</div>
    </div>
  );
};

const SatTag: React.FC<{t: number; photosOn: number}> = ({t, photosOn}) => {
  if (t < 10 || photosOn > 0.5) return null;
  return <div style={{position: 'absolute', left: SAFE_L, top: 1205, fontFamily: FONT, fontSize: 18, color: 'rgba(255,255,255,.7)', textShadow: '0 1px 3px #000'}}>Визуализация · Sentinel-2 cloudless 2016 © EOX (CC BY 4.0) · шекаралар: geoBoundaries</div>;
};

// hook title with extruded 3D look
const HookTitle: React.FC<{t: number}> = ({t}) => {
  const o = fadeWin(t, 7.75, 10.3, 0.35);
  if (o <= 0) return null;
  const p = lin(t, 7.75, 8.6, 0, 1, Easing.out(Easing.cubic));
  const depth = Array.from({length: 10}, (_, i) => `0 ${i + 1}px 0 ${i < 9 ? '#8a6a1f' : '#3d2e0a'}`).join(',');
  const L = (txt: string, size: number, color: string, delay: number) => {
    const q = lin(t, 7.75 + delay, 8.5 + delay, 0, 1, Easing.out(Easing.cubic));
    return <div style={{fontFamily: TITLE_FONT, fontWeight: 900, fontSize: size, color, lineHeight: 1.02, letterSpacing: 2, textShadow: `${depth}, 0 18px 40px rgba(0,0,0,.8)`, opacity: q, transform: `translateY(${(1 - q) * 50}px)`}}>{txt}</div>;
  };
  return (
    <AbsoluteFill style={{opacity: o}}>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(40,30,10,.55), rgba(0,0,0,.92) 75%)'}} />
      <div style={{position: 'absolute', left: SAFE_L, width: SAFE_R - SAFE_L, top: 520, textAlign: 'center', perspective: 900}}>
        <div style={{transform: `rotateX(${(1 - p) * 35}deg) scale(${0.9 + 0.1 * p + lin(t, 8.6, 10.3, 0, 0.04, Easing.linear)})`}}>
          {L('АҚМОЛАНЫҢ', 92, '#fff', 0)}
          <div style={{fontFamily: TITLE_FONT, fontWeight: 900, fontSize: 250, color: GOLD, lineHeight: 1, textShadow: `${depth}, 0 0 60px rgba(245,196,81,.5)`, opacity: lin(t, 7.9, 8.5, 0, 1), transform: `scale(${lin(t, 7.9, 8.6, 1.6, 1, Easing.out(Easing.back(1.5)))})`}}>7</div>
          {L('ТЫЛСЫМ', 104, '#fff', 0.2)}
          {L('МЕКЕНІ', 104, '#fff', 0.3)}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- subtitles ----------------
const HL = new Set(['екі', 'мың', 'он', 'үшінші', 'сегізінші', 'жеті', 'үш', 'Юнеско', 'Калачи', 'Құмай', 'Көбейтұз', 'Жұмбақтасқа', 'Кенесары', 'Бытығай', 'Қорғалжын', 'Қос', 'батыр', 'Ақмолада!', 'Ақмоланың']);
export const CHUNKS: Wd[][] = (() => {
  const out: Wd[][] = [];
  let cur: Wd[] = [];
  const len = (a: Wd[]) => a.reduce((s, w) => s + w.text.length + 1, 0);
  for (const w of Wds) {
    cur.push(w);
    const endS = /[.!?]$/.test(w.text);
    const soft = /[,—]$/.test(w.text) || w.text === '—';
    if (endS || len(cur) > 44 || (soft && len(cur) > 26)) { out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out;
})();
const Subtitles: React.FC<{t: number}> = ({t}) => {
  const i = CHUNKS.findIndex((c, k) => t >= c[0].start - 0.05 && t < (CHUNKS[k + 1] ? CHUNKS[k + 1][0].start - 0.05 : c[c.length - 1].end + 0.8));
  if (i < 0) return null;
  const c = CHUNKS[i];
  if (t > c[c.length - 1].end + 0.8) return null;
  return (
    <div style={{position: 'absolute', left: SAFE_L, width: SAFE_R - SAFE_L, top: 1250, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 44, lineHeight: 1.25, textAlign: 'center', color: '#fff', background: 'rgba(0,0,0,.55)', borderRadius: 14, padding: '10px 22px', textShadow: '0 2px 4px rgba(0,0,0,.8)', maxWidth: SAFE_R - SAFE_L}}>
        {c.map((w, k) => {
          const clean = w.text.replace(/[.,!?]/g, '');
          const gold = HL.has(w.text) || HL.has(clean);
          const spoken = t >= w.start - 0.03;
          return <span key={k} style={{color: gold ? GOLD : '#fff', opacity: spoken ? 1 : 0.55}}>{w.text}{k < c.length - 1 ? ' ' : ''}</span>;
        })}
      </div>
    </div>
  );
};

// ---------------- outro ----------------
const Icon: React.FC<{kind: 'like' | 'comment' | 'share' | 'sub'; t: number; t0: number}> = ({kind, t, t0}) => {
  const p = lin(t, t0, t0 + 0.4, 0, 1, Easing.out(Easing.back(2.5)));
  const pulse = 1 + 0.08 * Math.sin(Math.max(0, t - t0) * 8) * lin(t, t0, t0 + 1, 1, 0);
  const path = {
    like: 'M32 54 C10 38 4 28 4 19 C4 10 11 4 19 4 C25 4 29 8 32 12 C35 8 39 4 45 4 C53 4 60 10 60 19 C60 28 54 38 32 54Z',
    comment: 'M8 10 H56 Q60 10 60 14 V40 Q60 44 56 44 H26 L14 56 V44 H8 Q4 44 4 40 V14 Q4 10 8 10Z',
    share: 'M6 30 L58 6 L40 58 L30 36 Z',
    sub: 'M32 6 C22 6 16 14 16 24 V36 L10 44 H54 L48 36 V24 C48 14 42 6 32 6Z M26 48 Q32 58 38 48Z',
  }[kind];
  const label = {like: 'Лайк', comment: 'Пікір', share: 'Бөлісу', sub: 'Тіркелу'}[kind];
  return (
    <div style={{opacity: p, transform: `scale(${p * pulse})`, textAlign: 'center', width: 150}}>
      <div style={{width: 96, height: 96, margin: '0 auto', borderRadius: '50%', background: kind === 'like' ? '#e8344e' : 'rgba(255,255,255,.12)', border: '2px solid rgba(255,255,255,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <svg width={52} height={52} viewBox="0 0 64 64"><path d={path} fill={kind === 'like' ? '#fff' : 'none'} stroke="#fff" strokeWidth={4} strokeLinejoin="round" /></svg>
      </div>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 24, color: '#fff', marginTop: 8, textShadow: '0 2px 6px #000'}}>{label}</div>
    </div>
  );
};

const Outro: React.FC<{t: number}> = ({t}) => {
  if (t < 94.6) return null;
  const q = lin(t, 94.8, 95.4, 0, 1, Easing.out(Easing.cubic)) * lin(t, 99.2, 99.6, 1, 0);
  const nick = lin(t, wt(184) - 0.1, wt(184) + 0.5, 0, 1, Easing.out(Easing.cubic));
  const end = lin(t, 104.4, 105, 1, 0);
  return (
    <AbsoluteFill style={{opacity: end}}>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.65) 15%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 55%, rgba(0,0,0,.7) 75%)'}} />
      <div style={{position: 'absolute', left: SAFE_L, width: SAFE_R - SAFE_L, top: 345, opacity: q, transform: `translateY(${(1 - q) * 30}px)`, fontFamily: TITLE_FONT, fontWeight: 900, fontSize: 56, lineHeight: 1.12, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,.8)'}}>
        Ақмолада тағы қандай <span style={{color: GOLD}}>тылсым жер</span> бар?
      </div>
      <div style={{position: 'absolute', left: SAFE_L, width: SAFE_R - SAFE_L, top: 1112, textAlign: 'center', opacity: nick, transform: `scale(${0.85 + 0.15 * nick})`, letterSpacing: (1 - nick) * 20}}>
        <div style={{display: 'inline-block', fontFamily: TITLE_FONT, fontWeight: 900, fontSize: 54, color: '#fff', padding: '6px 28px', borderRadius: 60, background: 'linear-gradient(90deg, rgba(245,196,81,.25), rgba(232,52,78,.25))', border: `3px solid ${GOLD}`, textShadow: '0 3px 12px rgba(0,0,0,.7)'}}>@qanagat_nurbol</div>
      </div>
      <div style={{position: 'absolute', left: SAFE_L, width: SAFE_R - SAFE_L, top: 330, display: 'flex', justifyContent: 'space-around', transform: 'scale(0.85)'}}>
        <Icon kind="comment" t={t} t0={99.5} />
        <Icon kind="like" t={t} t0={wt(190)} />
        <Icon kind="sub" t={t} t0={wt(192)} />
        <Icon kind="share" t={t} t0={wt(194)} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------- logo ----------------
export const Logo: React.FC = () => (
  <Img src={img('logo.png')} style={{position: 'absolute', left: (W - W * 0.16) / 2, top: H * 0.13, width: W * 0.16}} />
);

// ---------------- main ----------------
const photosOpacity = (t: number) => Math.max(0, ...SHOTS.map((s) => shotOpacity(s, t)));

export const A7: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const po = photosOpacity(t);
  const hookDark = t < 10.3;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {(!hookDark || t > 9.6) && po < 0.999 ? <MapLayer t={t} /> : null}
      {SHOTS.map((s, i) => <PhotoShot key={i} s={s} t={t} />)}
      <HookTitle t={t} />
      {/* legibility gradients */}
      <AbsoluteFill style={{pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 58%, rgba(0,0,0,.45) 72%, rgba(0,0,0,.2) 100%)'}} />
      <SatTag t={t} photosOn={po} />
      <SciencePanel t={t} />
      <MicroPanel t={t} />
      <UnescoBadge t={t} />
      <TitleBlock t={t} />
      <Chips t={t} />
      <Outro t={t} />
      <Subtitles t={t} />
      <Logo />
      <AbsoluteFill style={{background: '#000', opacity: lin(t, 0, 0.5, 1, 0)}} />
    </AbsoluteFill>
  );
};

// ---------------- cover ----------------
export const A7Cover: React.FC = () => {
  const tile = (src: string, style: React.CSSProperties, pos = '50% 50%') => (
    <div style={{position: 'absolute', overflow: 'hidden', borderRadius: 22, border: '4px solid rgba(255,255,255,.9)', boxShadow: '0 20px 50px rgba(0,0,0,.6)', ...style}}>
      <Img src={img(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, filter: 'contrast(1.08) saturate(1.12)'}} />
    </div>
  );
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Img src={img('04_kobeituz/kobeituz_02.jpg')} style={{width: W, height: H, objectFit: 'cover', objectPosition: '35% 50%', filter: 'saturate(1.15) brightness(.8)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.75) 0%, rgba(0,0,0,.15) 38%, rgba(0,0,0,.1) 55%, rgba(0,0,0,.7) 80%)'}} />
      {tile('05_zhumbaktas/zhumbaktas_02.jpg', {left: 60, top: 760, width: 450, height: 360, transform: 'rotate(-4deg)'}, '45% 50%')}
      {tile('03_kumai/kos_batyr.jpg', {left: 470, top: 820, width: 420, height: 320, transform: 'rotate(3deg)'})}
      {tile('02_kalachi/street.jpg', {left: 90, top: 1110, width: 380, height: 280, transform: 'rotate(2deg)'})}
      {tile('08_korgalzhyn/flamingo_flight.jpg', {left: 460, top: 1130, width: 430, height: 290, transform: 'rotate(-3deg)'})}
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        <g transform={`translate(${SAFE_L + 560},${560}) scale(0.075) translate(${-akmBox.x0},${-akmBox.y0})`}>
          <path d={G.akmola} fill="rgba(245,196,81,.25)" stroke={GOLD} strokeWidth={50} />
        </g>
      </svg>
      <div style={{position: 'absolute', left: SAFE_L, width: SAFE_R - SAFE_L + 60, top: 345, fontFamily: TITLE_FONT, fontWeight: 900, color: '#fff', lineHeight: 0.98, textShadow: '0 6px 0 rgba(0,0,0,.35), 0 10px 40px rgba(0,0,0,.8)'}}>
        <div style={{fontSize: 80}}>АҚМОЛАНЫҢ</div>
        <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
          <span style={{fontSize: 190, color: GOLD}}>7</span>
          <span style={{fontSize: 80}}>ТЫЛСЫМ<br />ҚҰПИЯСЫ</span>
        </div>
      </div>
      <Logo />
    </AbsoluteFill>
  );
};
