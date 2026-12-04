import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import {VillageScene, Kind, Cam, Terrain} from './VillageScene';
import {MapScene, MapCam, Projector} from './MapScene';
import {sunPos, fmt, hm} from './sun';
import WORDS from './words.json';

export const FPS = 30;
const W = 1080, H = 1920;
const FONT = 'Montserrat, sans-serif';
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => Easing.inOut(Easing.cubic)(clamp(x));
const ramp = (t: number, a: number, d = 0.4) => ease((t - a) / d);
const win = (t: number, a: number, b: number, d = 0.35) => Math.min(ramp(t, a, d), 1 - ramp(t, b - d, d));

// ---------- camera helpers ----------
function vcam(az: number, px: number, py: number, pz: number, dist: number, ty: number, fov: number, tilt = 0) {
  return (t: Terrain): Cam => {
    const a = (az * Math.PI) / 180, gy = t.at(px, pz);
    const tx = px + Math.sin(a) * dist, tz = pz - Math.cos(a) * dist;
    return {pos: [px, gy + py, pz], target: [tx, t.at(tx, tz) * 0 + gy + ty + tilt, tz], fov};
  };
}
type Key = {t: number; c: MapCam};
function camAt(keys: Key[], t: number): MapCam {
  if (t <= keys[0].t) return keys[0].c;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b.t) {
      const k = ease((t - a.t) / (b.t - a.t));
      const o: any = {};
      for (const f of Object.keys(a.c)) o[f] = (a.c as any)[f] + ((b.c as any)[f] - (a.c as any)[f]) * k;
      return o;
    }
  }
  return keys[keys.length - 1].c;
}

// ---------- places ----------
const P = {
  vin: {lon: 69.1, lat: 55.05, name: 'Виноградовка'},
  zhen: {lon: 68.6, lat: 40.6, name: 'Жеңіс'},
  ars: {lon: 86.62, lat: 49.25, name: 'Аршаты'},
  sai: {lon: 46.77, lat: 48.82, name: 'Сайқын'},
  osk: {lon: 82.628, lat: 49.948, name: 'Өскемен'},
  ast: {lon: 71.449, lat: 51.169, name: 'Астана'},
  alm: {lon: 76.889, lat: 43.238, name: 'Алматы'},
  akt: {lon: 51.198, lat: 43.651, name: 'Ақтау'},
  zhez: {lon: 67.71, lat: 47.8, name: 'Жезқазған'},
  ctr: {lon: 66.367, lat: 48.183, name: 'Ел ортасы'},
};
const EXT = {N: [68.943, 55.435], S: [68.462, 40.585], E: [87.324, 49.085], W: [46.478, 48.411]};

// ---------- UI atoms ----------
const shadow = '0 2px 10px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.9)';
const Txt: React.FC<{x?: number; y: number; size: number; weight?: number; color?: string; o?: number; children: React.ReactNode; align?: 'center' | 'left'; w?: number; ls?: number}> = ({x = 0, y, size, weight = 700, color = '#fff', o = 1, children, align = 'center', w = W, ls = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, textAlign: align, fontFamily: FONT, fontSize: size, fontWeight: weight, color, opacity: o, textShadow: shadow, letterSpacing: ls, lineHeight: 1.15}}>{children}</div>
);
const Pill: React.FC<{x: number; y: number; o?: number; children: React.ReactNode; bg?: string; size?: number; center?: boolean}> = ({x, y, o = 1, children, bg = 'rgba(10,14,22,0.72)', size = 40, center = true}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: center ? 'translate(-50%,-50%)' : undefined, opacity: o, background: bg, border: '1.5px solid rgba(255,255,255,0.28)', borderRadius: 18, padding: '10px 22px', fontFamily: FONT, fontWeight: 700, fontSize: size, color: '#fff', whiteSpace: 'nowrap', boxShadow: '0 6px 24px rgba(0,0,0,0.35)'}}>{children}</div>
);
const Dot: React.FC<{p: [number, number, number]; o?: number; color?: string; r?: number; ring?: boolean}> = ({p, o = 1, color = '#fff', r = 9, ring}) =>
  p[2] > 1 ? null : (
    <div style={{position: 'absolute', left: p[0] - r, top: p[1] - r, width: r * 2, height: r * 2, borderRadius: r, background: ring ? 'transparent' : color, border: `3px solid ${ring ? color : 'rgba(0,0,0,0.55)'}`, opacity: o, boxShadow: '0 0 10px rgba(0,0,0,0.6)'}} />
  );
const Diamond: React.FC<{p: [number, number, number]; o?: number}> = ({p, o = 1}) => (
  <div style={{position: 'absolute', left: p[0] - 8, top: p[1] - 8, width: 16, height: 16, background: '#ffd27a', transform: 'rotate(45deg)', border: '2px solid #222', opacity: o}} />
);
const Lbl: React.FC<{p: [number, number, number]; o?: number; dx?: number; dy?: number; size?: number; children: React.ReactNode; anchor?: 'l' | 'r' | 'c'}> = ({p, o = 1, dx = 16, dy = -22, size = 34, children, anchor = 'l'}) => (
  <div style={{position: 'absolute', left: p[0] + dx, top: p[1] + dy, transform: anchor === 'r' ? 'translateX(-100%)' : anchor === 'c' ? 'translateX(-50%)' : undefined, fontFamily: FONT, fontWeight: 700, fontSize: size, color: '#fff', textShadow: shadow, whiteSpace: 'nowrap', opacity: o}}>{children}</div>
);
function pathOf(pts: [number, number, number][]) {
  return pts.filter((p) => p[2] < 1).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}
const lonLine = (pr: Projector, lon: number, la0 = 39.8, la1 = 56) => Array.from({length: 40}, (_, i) => pr(lon, la0 + ((la1 - la0) * i) / 39, 0.02));
const latLine = (pr: Projector, lat: number, lo0 = 45.8, lo1 = 88.2) => Array.from({length: 60}, (_, i) => pr(lo0 + ((lo1 - lo0) * i) / 59, lat, 0.02));
const seg = (pr: Projector, a: number[], b: number[], n = 30) => Array.from({length: n}, (_, i) => pr(a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1), 0.03));

// ---------- subtitles ----------
const OFF: Record<string, number> = {s1: 0.4, s2: 9.6, s3: 24.8, s4: 42.3, s5: 57.2, s6: 71.3};
const CHUNKS: Record<string, [string, number][]> = {
  s1: [['Сағат екеуінде де 15:17.', 7], ['Аршатыда Күн батып барады.', 4], ['Сайқында батуға әлі екі сағат қырық минуттай бар.', 8], ['Неге?', 1]],
  s2: [['Төрт бағытты картадан қарайық.', 4], ['Солтүстікте — Виноградовка, оңтүстікте — Жеңіс,', 6], ['шығыста — Аршаты, батыста — Сайқын.', 6], ['Қыста Жеңісте күн жарығы Виноградовкаға қарағанда', 6], ['екі сағаттан ұзақ.', 3]],
  s3: [['Батыс пен шығыстың арасы — шамамен 41 градус.', 9], ['Бойлықтың әр градусы күн талтүсін 4 минутқа жылжытады.', 8], ['Ал ендік қыста күннің ұзақтығына әсер етеді.', 7], ['Картадағы ел ортасы — Ұлытау маңында.', 6], ['UTC+5-тің тірек меридианы —', 6], ['75 градус шығыс бойлық.', 5]],
  s4: [['2024 жылғы 1 наурызда', 7], ['Қазақстан ортақ UTC+5-ке көшті.', 6], ['Астана сағаты бір сағатқа кері жылжыды.', 6], ['Ақтау сол уақытпен жүре берді.', 5], ['Содан бір күн батуы сағатта', 5], ['бір сағат ертерек көрінді.', 4]],
  s5: [['Ортақ уақытпен ел бойынша кесте құру ыңғайлы.', 7], ['Бірақ жарықтың қай уақытта түсетіні әр жерде бөлек.', 8], ['Жұмыс пен оқу кестесі сіздің өңіріңіздегі', 6], ['күн жарығына сай ма?', 4]],
  s6: [['Сіздің ауылда не қалада Күн нешеде батады?', 7], ['Пікірге жазыңыз.', 2], ['Пайдалы болса, лайк басып, бөлісіп,', 5], ['парақшама жазылыңыз.', 2]],
};
type Sub = {text: string; a: number; b: number};
const SUBS: Sub[] = (() => {
  const out: Sub[] = [];
  for (const s of Object.keys(CHUNKS)) {
    const w = (WORDS as any)[s] as {start: number; end: number}[];
    let k = 0;
    for (const [text, n] of CHUNKS[s]) {
      out.push({text, a: w[k].start + OFF[s] - 0.05, b: w[k + n - 1].end + OFF[s] + 0.25});
      k += n;
    }
    if (k !== w.length) throw new Error(`word count mismatch ${s}: ${k} vs ${w.length}`);
  }
  for (let i = 0; i < out.length - 1; i++) out[i].b = Math.min(out[i].b, out[i + 1].a);
  return out;
})();
const Subtitles: React.FC<{t: number}> = ({t}) => {
  const s = SUBS.find((x) => t >= x.a && t < x.b);
  if (!s) return null;
  const o = Math.min(clamp((t - s.a) / 0.12), clamp((s.b - t) / 0.12));
  return (
    <div style={{position: 'absolute', left: 70, width: 850, top: 1340, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 50, lineHeight: 1.22, color: '#fff', textAlign: 'center', textShadow: '0 3px 12px rgba(0,0,0,0.9), 0 0 3px #000', background: 'rgba(0,0,0,0.28)', borderRadius: 14, padding: '8px 18px', maxHeight: 150, overflow: 'hidden'}}>{s.text}</div>
    </div>
  );
};

const Logo: React.FC = () => <Img src={staticFile('logo.png')} style={{position: 'absolute', left: (W - 340) / 2, top: 70, width: 340, opacity: 0.95, filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.7))'}} />;

const vignette = <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.6) 100%)'}} />;

// ---------- Section A: hook ----------
const camArsHook = (tilt: number) => vcam(232, 0, 30, 0, 8000, 1200, 45, tilt);
const camSaiHook = (tilt: number) => vcam(205, 40, 1.8, -380, 900, 20, 50, tilt);

const ArshatyHorizon: React.FC<{project: (v: [number, number, number]) => [number, number, number]; sun: any; cam: Cam; o: number; label?: string}> = ({project, sun, cam, o, label = 'Есептік көкжиек'}) => {
  const az = (sun.az * Math.PI) / 180;
  const far = 50000;
  const hz = project([cam.pos[0] + Math.sin(az) * far, cam.pos[1], cam.pos[2] - Math.cos(az) * far]);
  const a2 = (sun.alt * Math.PI) / 180;
  const sp = project([cam.pos[0] + Math.sin(az) * Math.cos(a2) * far, cam.pos[1] + Math.sin(a2) * far, cam.pos[2] - Math.cos(az) * Math.cos(a2) * far]);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: hz[1], borderTop: '3px dashed rgba(255,214,140,0.9)'}} />
      <div style={{position: 'absolute', left: sp[0] - 13, top: sp[1] - 13, width: 26, height: 26, borderRadius: 13, border: '3px dashed rgba(255,214,140,0.95)'}} />
      <div style={{position: 'absolute', left: 40, top: hz[1] + 10, fontFamily: FONT, fontWeight: 600, fontSize: 28, color: '#ffe2b0', textShadow: shadow}}>{label}</div>
      <div style={{position: 'absolute', left: Math.min(sp[0] + 22, 620), top: sp[1] - 66, fontFamily: FONT, fontWeight: 600, fontSize: 26, color: '#ffe2b0', textShadow: shadow, width: 420}}>Күннің есептік орны · тау жотасы оны ертерек жабады</div>
    </div>
  );
};

const Hook: React.FC<{t: number}> = ({t}) => {
  const rise = ease((t - 7.9) / 1.4);
  const arsTime = hm(15, 14) + (t / 9) * 3.5;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 0, top: 0}}>
        <VillageScene kind="arshaty" time={arsTime} width={W} height={960} cam={camArsHook(rise * 6000)}
          overlay={({project, sun, cam}) => <ArshatyHorizon project={project} sun={sun} cam={cam} o={win(t, 3.0, 8.2) * (1 - rise)} />} />
      </div>
      <div style={{position: 'absolute', left: 0, top: 960}}>
        <VillageScene kind="saikyn" time={hm(15, 17)} width={W} height={960} cam={camSaiHook(rise * 900)} />
      </div>
      <div style={{position: 'absolute', left: 0, top: 957, width: W, height: 6, background: 'rgba(255,255,255,0.85)'}} />
      {vignette}
      <Txt y={330} size={56} weight={800} o={1 - rise}>АРШАТЫ</Txt>
      <Txt y={398} size={30} weight={600} o={1 - rise} color="#dfe8f5">Шығыс Қазақстан · Алтай</Txt>
      <Txt y={1700} size={56} weight={800} o={1 - rise}>САЙҚЫН</Txt>
      <Txt y={1652} size={30} weight={600} o={1 - rise} color="#f5ead8">Батыс Қазақстан · Бөкей ордасы</Txt>
      <Pill x={540} y={960} size={92} o={1 - rise}>15:17</Pill>
      <Txt y={238} size={34} weight={600} o={win(t, 0.3, 9, 0.5) * (1 - rise)} color="#ffe9c2">22 желтоқсан 2026 · UTC+5</Txt>
      <Pill x={540} y={1210} size={34} o={win(t, 5.0, 8.6) * (1 - rise)} bg="rgba(120,70,10,0.7)">Күн батуына ≈2 сағ 42 мин</Pill>
    </AbsoluteFill>
  );
};

// ---------- Section B: four directions ----------
const VILL = [
  {key: 'vin', kind: 'vinogradovka' as Kind, dir: 'Солтүстік', ext: EXT.N, extTxt: 'Қызылжар ауданы · шекара ≈55°26′ с.е.', rise: '08:48', set: '15:56', a: 11.4, said: 11.6, cam: vcam(160, -1500, 25, -900, 3000, 10, 50), time: hm(12, 40)},
  {key: 'zhen', kind: 'zhenis' as Kind, dir: 'Оңтүстік', ext: EXT.S, extTxt: 'Мақтаарал ауданы · шекара ≈40°34′ с.е.', rise: '07:46', set: '17:02', a: 14.6, said: 13.6, cam: vcam(200, -900, 30, -700, 3000, 10, 50), time: hm(12, 40)},
  {key: 'ars', kind: 'arshaty' as Kind, dir: 'Шығыс', ext: EXT.E, extTxt: 'Үкөк асуы маңы · ≈87°19′ ш.б.', rise: '07:07', set: '15:17', a: 17.8, said: 15.3, cam: vcam(232, 0, 30, 0, 8000, 1200, 45), time: hm(14, 20)},
  {key: 'sai', kind: 'saikyn' as Kind, dir: 'Батыс', ext: EXT.W, extTxt: 'Бөкей ордасы ауданы · ≈46°30′ ш.б.', rise: '09:44', set: '17:59', a: 21.0, said: 16.8, cam: vcam(205, 40, 1.8, -380, 900, 20, 50), time: hm(15, 17)},
];

const mapKeysB: Key[] = [
  {t: 8.8, c: {tx: 3.4, ty: 0, tz: 1.6, dist: 3.5, pitch: 70, yaw: 0, fov: 34}},
  {t: 11.2, c: {tx: 0, ty: 0, tz: 1.5, dist: 27, pitch: 62, yaw: 0, fov: 34}},
  {t: 24.0, c: {tx: 0, ty: 0, tz: 1.5, dist: 26, pitch: 60, yaw: 0, fov: 34}},
];

const FourDirs: React.FC<{t: number}> = ({t}) => {
  const cam = camAt(mapKeysB, t);
  const active = VILL.findIndex((v, i) => t >= v.a && (i === 3 || t < VILL[i + 1].a));
  return (
    <AbsoluteFill>
      <MapScene cam={cam} width={W} height={H} utc={hm(15, 17) - 300}
        overlay={({project}) => (
          <>
            <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
              {VILL.map((v, i) => {
                const p = (P as any)[v.key];
                const o = ramp(t, v.said, 0.5);
                return <path key={i} d={pathOf(seg(project, v.ext, [p.lon, p.lat], 12))} stroke="#ffd27a" strokeWidth={3} strokeDasharray="8 7" fill="none" opacity={o} />;
              })}
            </svg>
            {VILL.map((v, i) => {
              const p = (P as any)[v.key];
              const o = ramp(t, v.said, 0.5);
              const pe = project(v.ext[0], v.ext[1], 0.03), pv = project(p.lon, p.lat, 0.03);
              const left = v.key === 'ars' || v.key === 'zhen';
              return (
                <React.Fragment key={i}>
                  <Diamond p={pe} o={o} />
                  <Dot p={pv} o={o} color={i === active ? '#ffd27a' : '#fff'} r={i === active ? 12 : 9} />
                  <Lbl p={pv} o={o} anchor={left ? 'r' : 'l'} dx={left ? -18 : 18} size={i === active ? 40 : 32}>{p.name}</Lbl>
                </React.Fragment>
              );
            })}
          </>
        )} />
      {vignette}
      <Txt y={250} size={44} weight={800} o={win(t, 9.6, 11.4)}>Төрт шеткі нүкте · төрт ауыл</Txt>
      <Pill x={540} y={300} size={30} o={win(t, 18.3, 24.6)} bg="rgba(20,40,70,0.78)">
        Күн ұзақтығы: Жеңіс 9 сағ 16 мин · Виноградовка 7 сағ 08 мин
      </Pill>
      {VILL.map((v, i) => {
        const end = i === 3 ? 24.4 : VILL[i + 1].a;
        const o = win(t, v.a, end, 0.3);
        if (o <= 0) return null;
        const to = ramp(t, v.a + 0.8, 0.4);
        return (
          <div key={i} style={{position: 'absolute', left: 60, top: 1030, width: 860, height: 300, opacity: o}}>
            <div style={{position: 'absolute', left: 0, top: 0, width: 400, height: 300, borderRadius: 20, overflow: 'hidden', border: '2px solid rgba(255,255,255,0.5)', boxShadow: '0 8px 30px rgba(0,0,0,0.5)'}}>
              <VillageScene kind={v.kind} time={v.time} width={400} height={300} cam={v.cam} exposure={v.kind === 'vinogradovka' ? 0.5 : 1} />
            </div>
            <div style={{position: 'absolute', left: 425, top: 0, width: 440}}>
              <div style={{fontFamily: FONT, fontSize: 28, fontWeight: 600, color: '#ffd27a', textShadow: shadow}}>{v.dir.toUpperCase()}</div>
              <div style={{fontFamily: FONT, fontSize: 48, fontWeight: 800, color: '#fff', textShadow: shadow}}>{(P as any)[v.key].name}</div>
              <div style={{fontFamily: FONT, fontSize: 22, fontWeight: 600, color: '#dde6f2', textShadow: shadow, marginTop: 4}}>{v.extTxt}</div>
              <div style={{opacity: to, marginTop: 14, fontFamily: FONT, fontSize: 34, fontWeight: 700, color: '#fff', textShadow: shadow}}>
                Шығуы ≈{v.rise}<br />Батуы ≈{v.set}
              </div>
            </div>
          </div>
        );
      })}
      <Pill x={540} y={1000} size={24} o={win(t, 11.4, 24.4)} bg="rgba(10,14,22,0.6)">Есептік уақыт · UTC+5</Pill>
    </AbsoluteFill>
  );
};

// ---------- Section C: longitude / latitude / centre / 75E ----------
const mapKeysC: Key[] = [
  {t: 24.0, c: {tx: 0, ty: 0, tz: 1.5, dist: 26, pitch: 60, yaw: 0, fov: 34}},
  {t: 25.6, c: {tx: 0, ty: 0, tz: 0.0, dist: 30, pitch: 89.5, yaw: 0, fov: 34}},
  {t: 34.6, c: {tx: 0, ty: 0, tz: 0.0, dist: 30, pitch: 89.5, yaw: 0, fov: 34}},
  {t: 36.0, c: {tx: -0.15, ty: 0, tz: 0.12, dist: 7.5, pitch: 62, yaw: 0, fov: 34}},
  {t: 37.6, c: {tx: -0.15, ty: 0, tz: 0.12, dist: 7.0, pitch: 62, yaw: 0, fov: 34}},
  {t: 38.8, c: {tx: 0, ty: 0, tz: 0.0, dist: 30, pitch: 89.5, yaw: 0, fov: 34}},
];

// sun path arcs (Vinogradovka vs Zhenis)
const Arcs: React.FC<{o: number; t: number}> = ({o, t}) => {
  const w = 900, h = 300, x0 = 90, y0 = 270;
  const ax = (az: number) => x0 + ((az - 110) / 140) * w;
  const ay = (alt: number) => y0 - alt * 8.5;
  const path = (lat: number, lon: number) => {
    const pts: string[] = [];
    for (let m = 6 * 60; m < 19 * 60; m += 4) {
      const s = sunPos(lat, lon, m);
      if (s.alt < -0.5) continue;
      pts.push(`${pts.length ? 'L' : 'M'}${ax(s.az).toFixed(1)},${ay(Math.max(0, s.alt)).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const draw = clamp((t - 32.0) / 1.2);
  return (
    <div style={{position: 'absolute', left: 0, top: 260, width: W, height: 330, opacity: o}}>
      <svg width={W} height={330}>
        <rect x={40} y={10} width={1000} height={310} rx={20} fill="rgba(8,12,22,0.72)" stroke="rgba(255,255,255,0.25)" />
        <line x1={70} x2={1010} y1={y0} y2={y0} stroke="#cfd8e6" strokeWidth={2} />
        <path d={path(40.6, 68.6)} stroke="#ffb347" strokeWidth={5} fill="none" strokeDasharray="2000" strokeDashoffset={2000 * (1 - draw)} />
        <path d={path(55.05, 69.1)} stroke="#7cc8ff" strokeWidth={5} fill="none" strokeDasharray="2000" strokeDashoffset={2000 * (1 - draw)} />
        <text x={ax(180)} y={y0 + 34} fill="#cfd8e6" fontFamily="Montserrat" fontSize={22} textAnchor="middle">оңтүстік · көкжиек</text>
        <text x={ax(180)} y={ay(26) - 14} fill="#ffb347" fontFamily="Montserrat" fontWeight={700} fontSize={28} textAnchor="middle" opacity={draw}>Жеңіс · 9 сағ 16 мин</text>
        <text x={ax(180)} y={ay(11.6) - 12} fill="#7cc8ff" fontFamily="Montserrat" fontWeight={700} fontSize={28} textAnchor="middle" opacity={draw}>Виноградовка · 7 сағ 08 мин</text>
      </svg>
    </div>
  );
};

const LonLat: React.FC<{t: number}> = ({t}) => {
  const cam = camAt(mapKeysC, t);
  const oLon = win(t, 25.4, 34.9, 0.5);
  const oLat = win(t, 31.8, 34.9, 0.5);
  const oCtr = win(t, 34.9, 38.4, 0.5);
  const o75 = ramp(t, 37.9, 0.6);
  const sunUp = (a: number) => ease((t - a) / 1.4);
  return (
    <AbsoluteFill>
      <MapScene cam={cam} width={W} height={H}
        overlay={({project}) => {
          const pw = project(EXT.W[0], EXT.W[1], 0.03), pe = project(EXT.E[0], EXT.E[1], 0.03);
          const yb = Math.max(pw[1], pe[1]) + 120;
          const pc = project(P.ctr.lon, P.ctr.lat, 0.03), pz = project(P.zhez.lon, P.zhez.lat, 0.03);
          const pn = project(EXT.N[0], EXT.N[1], 0.03), ps = project(EXT.S[0], EXT.S[1], 0.03);
          const m75 = lonLine(project, 75, 39.3, 56.4);
          return (
            <>
              <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
                <g opacity={oLon}>
                  <path d={pathOf(lonLine(project, EXT.W[0]))} stroke="#ffd27a" strokeWidth={3} fill="none" />
                  <path d={pathOf(lonLine(project, EXT.E[0]))} stroke="#ffd27a" strokeWidth={3} fill="none" />
                  <line x1={pw[0]} x2={pe[0]} y1={yb} y2={yb} stroke="#fff" strokeWidth={3} markerEnd="url(#ar)" markerStart="url(#ar)" />
                  {[50, 55, 60, 65, 70, 75, 80, 85].map((lo) => (
                    <path key={lo} d={pathOf(lonLine(project, lo))} stroke="rgba(255,255,255,0.22)" strokeWidth={1.5} fill="none" />
                  ))}
                </g>
                <defs>
                  <marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#fff" /></marker>
                </defs>
                <g opacity={oLat}>
                  <path d={pathOf(latLine(project, EXT.N[1]))} stroke="#7cc8ff" strokeWidth={3} fill="none" />
                  <path d={pathOf(latLine(project, EXT.S[1]))} stroke="#ffb347" strokeWidth={3} fill="none" />
                </g>
                <g opacity={o75}>
                  <path d={pathOf(m75)} stroke="#b8f0ff" strokeWidth={4} strokeDasharray="4 12" strokeLinecap="round" fill="none" />
                </g>
              </svg>
              <div style={{opacity: oLon}}>
                <Diamond p={pw} /><Diamond p={pe} />
                <Lbl p={[(pw[0] + pe[0]) / 2, yb, 0]} anchor="c" dy={12} size={36}>≈41° бойлық айырмасы</Lbl>
                <Lbl p={[(pw[0] + pe[0]) / 2, yb, 0]} anchor="c" dy={62} size={34} o={ramp(t, 28.1)}>1° ≈ 4 минут</Lbl>
                {/* noon suns */}
                {[{p: pw, a: 28.6, txt: 'талтүс 13:53'}, {p: pe, a: 29.1, txt: 'талтүс 11:09'}].map((s, i) => {
                  const k = sunUp(s.a);
                  const x = s.p[0], y = s.p[1] - 40 - 110 * Math.sin(k * Math.PI * 0.5);
                  return (
                    <React.Fragment key={i}>
                      <div style={{position: 'absolute', left: x - 22, top: y - 22, width: 44, height: 44, borderRadius: 22, background: 'radial-gradient(circle, #fff6d0 0%, #ffc23e 55%, rgba(255,160,40,0) 72%)', opacity: k > 0 ? 1 : 0}} />
                      <Lbl p={[x, y, 0]} anchor={i === 0 ? 'l' : 'r'} dx={i === 0 ? 30 : -30} dy={-20} size={30} o={ramp(t, s.a + 1.0)}>{s.txt}</Lbl>
                    </React.Fragment>
                  );
                })}
              </div>
              <div style={{opacity: oLat}}>
                <Lbl p={pn} dy={-52} anchor="c" size={28}>55°26′ с.е.</Lbl>
                <Lbl p={ps} dy={14} anchor="c" size={28}>40°34′ с.е.</Lbl>
              </div>
              <div style={{opacity: oCtr}}>
                <Dot p={pc} color="#ffd27a" r={13} />
                <Lbl p={pc} dx={-20} dy={-92} anchor="r" size={36}>Ел ортасы · Ұлытау маңы</Lbl>
                <Lbl p={pc} dx={-20} dy={-48} anchor="r" size={30}>≈48°11′ с.е. · 66°22′ ш.б.</Lbl>
                <div style={{position: 'absolute', left: pz[0] - 10, top: pz[1] - 10, width: 20, height: 20, background: '#fff', border: '3px solid #333', borderRadius: 4}} />
                <Lbl p={pz} dx={20} dy={-4} size={32}>Жезқазған</Lbl>
              </div>
              <div style={{opacity: o75}}>
                <Lbl p={m75[6]} dx={-14} dy={-10} size={30} anchor="r">75° ш.б. — UTC+5</Lbl>
                <Lbl p={m75[6]} dx={-14} dy={28} size={30} anchor="r">тірек меридианы</Lbl>
                <Lbl p={m75[6]} dx={-14} dy={66} size={22} anchor="r">(белдеу шекарасы емес)</Lbl>
              </div>
            </>
          );
        }} />
      {vignette}
      <Pill x={540} y={330} size={40} o={win(t, 30.3, 31.9, 0.4)} bg="rgba(120,70,10,0.8)">Күн талтүсі ≈2 сағ 43 мин айырма</Pill>
      <Arcs o={win(t, 31.9, 34.9, 0.4)} t={t} />
    </AbsoluteFill>
  );
};

// ---------- Section D: 2024 change ----------
const mapKeysD: Key[] = [
  {t: 42.0, c: {tx: 0, ty: 0, tz: 0.0, dist: 30, pitch: 89.5, yaw: 0, fov: 34}},
  {t: 43.6, c: {tx: 0, ty: 0, tz: 0.6, dist: 27, pitch: 62, yaw: 0, fov: 34}},
  {t: 52.2, c: {tx: 0.0, ty: 0, tz: 0.6, dist: 24, pitch: 64, yaw: 0, fov: 34}},
];
const Change2024: React.FC<{t: number}> = ({t}) => {
  const cam = camAt(mapKeysD, t);
  const flip = 48.7;
  const unified = ramp(t, 49.2, 0.9);
  const ft = clamp((t - flip) / 0.35);
  return (
    <AbsoluteFill>
      <MapScene cam={cam} width={W} height={H} regMix={ramp(t, 42.4, 0.8) * 0.95} unified={unified}
        overlay={({project}) => {
          const pa = project(P.ast.lon, P.ast.lat, 0.03), pk = project(P.akt.lon, P.akt.lat, 0.03);
          return (
            <>
              <Dot p={pa} /><Dot p={pk} />
              <Lbl p={pa} dy={-24} size={30}>Астана</Lbl>
              <Lbl p={pk} dy={-24} size={30}>Ақтау</Lbl>
              <div style={{position: 'absolute', left: pa[0] - 120, top: pa[1] - 150, opacity: ramp(t, 44.6)}}>
                <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 60, color: '#fff', background: 'rgba(10,14,22,0.8)', borderRadius: 16, padding: '6px 18px', border: '2px solid #ffb347', transform: `scaleY(${1 - Math.sin(ft * Math.PI) * 0.8})`}}>
                  {t < flip + 0.17 ? '00:00' : '23:00'}
                </div>
                <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 24, color: '#ffe2b0', textShadow: shadow, marginTop: 4}}>{t < flip + 0.17 ? '1 наурыз' : '← 29 ақпан'}</div>
              </div>
              <div style={{position: 'absolute', left: pk[0] - 60, top: pk[1] + 30, opacity: ramp(t, 44.6)}}>
                <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 60, color: '#fff', background: 'rgba(10,14,22,0.8)', borderRadius: 16, padding: '6px 18px', border: `2px solid ${t > 50.5 ? '#7ff0ff' : '#2aa3b8'}`, boxShadow: t > 50.5 && t < 52 ? '0 0 30px #7ff0ff' : undefined}}>23:00</div>
                <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 24, color: '#c8f6ff', textShadow: shadow, marginTop: 4}}>29 ақпан · өзгермейді</div>
              </div>
            </>
          );
        }} />
      {vignette}
      <Txt y={240} size={40} weight={800} o={ramp(t, 42.5)}>2024 · 29 ақпаннан 1 наурызға қараған түн</Txt>
      <div style={{position: 'absolute', left: 0, width: W, top: 310, display: 'flex', justifyContent: 'center', gap: 24, opacity: ramp(t, 43.0)}}>
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 32, color: '#fff', background: 'rgba(33,158,184,0.85)', padding: '8px 20px', borderRadius: 12}}>UTC+5</div>
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 32, color: '#fff', background: 'rgba(245,153,46,0.85)', padding: '8px 20px', borderRadius: 12, opacity: 1 - unified}}>UTC+6</div>
      </div>
      <Txt y={380} size={30} weight={600} o={unified} color="#c8f6ff">Бүкіл ел · ортақ UTC+5</Txt>
    </AbsoluteFill>
  );
};

const AstanaSunset: React.FC<{t: number}> = ({t}) => {
  const swap = 54.3;
  const k = ramp(t, swap, 0.5);
  return (
    <AbsoluteFill>
      <VillageScene kind="astana" time={hm(16, 9)} width={W} height={H} cam={vcam(232, 0, 45, 0, 5000, 60, 50)} exposure={1.5} />
      {vignette}
      <Txt y={250} size={38} weight={700} color="#ffe9c2">22 желтоқсан 2026 · Астана</Txt>
      <Txt y={320} size={30} weight={600} color="#dfe8f5">Күн батуы · Күннің орны өзгермейді</Txt>
      <div style={{position: 'absolute', left: 0, width: W, top: 1050, textAlign: 'center'}}>
        <div style={{opacity: 1 - k, position: 'absolute', width: W, fontFamily: FONT, fontWeight: 800, fontSize: 52, color: '#ffcf8a', textShadow: shadow}}>Бұрынғы UTC+6 есебімен — 17:09</div>
        <div style={{opacity: k, position: 'absolute', width: W, fontFamily: FONT, fontWeight: 800, fontSize: 52, color: '#fff', textShadow: shadow}}>Қазіргі UTC+5 есебімен — 16:09</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Section E: sunsets across the map ----------
const TK: [number, number][] = [[56.8, hm(15, 20)], [58.2, hm(15, 30)], [59.8, hm(16, 9)], [61.0, hm(16, 20)], [63.6, hm(18, 1)], [64.6, hm(18, 12)]];
const localAt = (t: number) => {
  if (t <= TK[0][0]) return TK[0][1];
  for (let i = 0; i < TK.length - 1; i++) if (t <= TK[i + 1][0]) return TK[i][1] + ((TK[i + 1][1] - TK[i][1]) * (t - TK[i][0])) / (TK[i + 1][0] - TK[i][0]);
  return TK[TK.length - 1][1];
};
const CITIES = [
  {k: 'osk', set: hm(15, 30), txt: '15:30', side: 'r'},
  {k: 'ast', set: hm(16, 9), txt: '16:09', side: 'l'},
  {k: 'alm', set: hm(16, 20), txt: '16:20', side: 'l'},
  {k: 'akt', set: hm(18, 1), txt: '18:01', side: 'l'},
];
const mapKeysE: Key[] = [
  {t: 56.6, c: {tx: 0.6, ty: 0, tz: 0.25, dist: 24, pitch: 58, yaw: 8, fov: 34}},
  {t: 61.5, c: {tx: 0, ty: 0, tz: 0.3, dist: 25, pitch: 58, yaw: 0, fov: 34}},
  {t: 64.6, c: {tx: -2.8, ty: 0, tz: 0.9, dist: 12, pitch: 40, yaw: -10, fov: 34}},
];
const SunsetMap: React.FC<{t: number}> = ({t}) => {
  const local = localAt(t);
  const cam = camAt(mapKeysE, t);
  return (
    <AbsoluteFill>
      <MapScene cam={cam} width={W} height={H} utc={local - 300}
        overlay={({project}) => (
          <>
            {(() => {
              const pz = project(P.zhez.lon, P.zhez.lat, 0.03);
              return (
                <>
                  <div style={{position: 'absolute', left: pz[0] - 9, top: pz[1] - 9, width: 18, height: 18, background: '#fff', border: '3px solid #333', borderRadius: 4, opacity: 0.85}} />
                  <Lbl p={pz} dx={16} dy={-2} size={26} o={0.85}>Жезқазған</Lbl>
                </>
              );
            })()}
            {CITIES.map((c) => {
              const p = (P as any)[c.k];
              const pp = project(p.lon, p.lat, 0.03);
              const on = local >= c.set - 0.5;
              const o = clamp((local - (c.set - 6)) / 6);
              return (
                <React.Fragment key={c.k}>
                  <Dot p={pp} color={on ? '#ffcf6e' : '#fff'} r={on ? 12 : 8} o={0.4 + 0.6 * o} />
                  <Lbl p={pp} o={o} anchor={c.side === 'r' ? 'r' : 'l'} dx={c.side === 'r' ? -18 : 18} size={40}>{p.name} — {c.txt}</Lbl>
                </React.Fragment>
              );
            })}
          </>
        )} />
      {vignette}
      <Txt y={240} size={38} weight={700} color="#ffe9c2">22 желтоқсан 2026 · күн батуы</Txt>
      <Pill x={540} y={340} size={64}>{fmt(local)}</Pill>
      <Txt y={410} size={24} weight={600} color="#dfe8f5">UTC+5 · ымырт шығыстан батысқа жылжиды</Txt>
    </AbsoluteFill>
  );
};

const AktauSea: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill>
    <VillageScene kind="aktau" time={hm(17, 58) + (t - 64.2) * 1.4} width={W} height={H} cam={vcam(236, 200, 18, 0, 4000, 0, 48)} />
    {vignette}
    <Txt y={250} size={44} weight={800}>Ақтау · Каспий</Txt>
    <Txt y={315} size={34} weight={700} color="#ffe9c2">Күн батуы ≈18:01</Txt>
  </AbsoluteFill>
);

const SplitReturn: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill>
    <div style={{position: 'absolute', left: 0, top: 0}}>
      <VillageScene kind="arshaty" time={hm(15, 17)} width={W} height={960} cam={vcam(232, 0, 30, 0, 8000, 1200, 45)}
        overlay={({project, sun, cam}) => <ArshatyHorizon project={project} sun={sun} cam={cam} o={0.8} />} />
    </div>
    <div style={{position: 'absolute', left: 0, top: 960}}>
      <VillageScene kind="saikyn" time={hm(17, 59)} width={W} height={960} cam={vcam(212, 40, 1.8, -380, 900, 10, 50)} />
    </div>
    <div style={{position: 'absolute', left: 0, top: 957, width: W, height: 6, background: 'rgba(255,255,255,0.85)'}} />
    {vignette}
    <Txt y={300} size={46} weight={800}>Аршаты · батуы ≈15:17</Txt>
    <Txt y={1640} size={46} weight={800}>Сайқын · батуы ≈17:59</Txt>
    <Pill x={540} y={960} size={40} bg="rgba(120,70,10,0.85)" o={ramp(t, 66.6)}>Күн батуының есептік айырмасы ≈2 сағ 42 мин</Pill>
  </AbsoluteFill>
);

// ---------- Section F: finale ----------
const Finale: React.FC<{t: number}> = ({t}) => {
  const altai = t < 74.6;
  const cta = ramp(t, 77.0, 0.5);
  return (
    <AbsoluteFill>
      {altai ? (
        <VillageScene kind="arshaty" time={hm(15, 12) + (t - 71) * 4} width={W} height={H} cam={vcam(232, 0, 30, 0, 8000, 1500, 52)} />
      ) : (
        <VillageScene kind="saikyn" time={hm(17, 58) + (t - 74.6) * 5} width={W} height={H} cam={vcam(215, 40, 1.8, -380, 900, 30, 52)} />
      )}
      {vignette}
      <Txt y={250} size={36} weight={700} o={1 - cta} color="#ffe9c2">{altai ? 'Алтай · соңғы жарық' : 'Сайқын даласы · ымырт'}</Txt>
      <div style={{position: 'absolute', left: 0, width: W, top: 700, textAlign: 'center', opacity: cta, transform: `scale(${0.92 + 0.08 * cta})`}}>
        <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 76, color: '#fff', textShadow: shadow}}>@qanagat_nurbol</div>
        <div style={{display: 'inline-block', marginTop: 34, fontFamily: FONT, fontWeight: 800, fontSize: 64, color: '#fff', background: '#e0322f', borderRadius: 22, padding: '14px 54px', boxShadow: '0 8px 30px rgba(0,0,0,0.5)'}}>Жазылыңыз</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- timeline ----------
const fade = (t: number, a: number, b: number, d = 0.5) => win(t, a, b, d);

export const Main: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const S = (a: number, b: number, el: React.ReactNode, d = 0.5) =>
    t >= a && t < b ? <AbsoluteFill style={{opacity: a === 0 ? (t < b - d ? 1 : fade(t, a, b, d)) : fade(t, a, b, d)}}>{el}</AbsoluteFill> : null;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {S(8.6, 24.6, <FourDirs t={t} />, 0.4)}
      {S(0, 9.4, <Hook t={t} />, 0.8)}
      {S(24.2, 42.4, <LonLat t={t} />, 0.4)}
      {S(42.0, 52.6, <Change2024 t={t} />, 0.4)}
      {S(52.2, 57.2, <AstanaSunset t={t} />, 0.4)}
      {S(56.8, 64.6, <SunsetMap t={t} />, 0.4)}
      {S(64.2, 66.8, <AktauSea t={t} />, 0.4)}
      {S(66.4, 71.4, <SplitReturn t={t} />, 0.4)}
      {S(71.0, 81, <Finale t={t} />, 0.4)}
      <Logo />
      <Subtitles t={t} />
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
