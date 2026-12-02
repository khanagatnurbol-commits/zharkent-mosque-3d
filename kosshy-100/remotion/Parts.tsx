import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, random} from 'remotion';
import {FONT, GOLD, RED, clamp, ease, lerp, WORDS, SEGS, FPS} from './lib';
import hookWords from './hook_words.json';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import '@fontsource/pt-serif/700.css';

export const img = (p: string) => staticFile('k100/img/' + p);

// 2.5D parallax photo: blurred backdrop + sharp photo plane w/ 3D drift; faces untouched (no warping)
export const Photo: React.FC<{src: string; t: number; dur: number; archival?: boolean; dir?: number; fit?: 'contain' | 'cover'; focusY?: number; zoom?: number}> = ({src, t, dur, archival, dir = 1, fit = 'contain', focusY = 50, zoom = 1}) => {
  const k = clamp(t / Math.max(dur, 0.1));
  const sc = lerp(1.0, 1.12, k) * zoom;
  const rx = lerp(4, -3, k), ry = lerp(-7 * dir, 7 * dir, k);
  const tx = lerp(-30 * dir, 30 * dir, k);
  const filt = archival ? 'sepia(0.35) contrast(1.08) brightness(1.03)' : 'saturate(1.08) contrast(1.04)';
  return (
    <AbsoluteFill style={{background: '#0b0b0d', overflow: 'hidden'}}>
      <Img src={src} style={{position: 'absolute', inset: -80, width: 1240, height: 2080, objectFit: 'cover', filter: `blur(38px) brightness(0.45) ${archival ? 'sepia(0.5)' : ''}`, transform: `scale(${lerp(1.15, 1.25, k)}) translateX(${-tx * 0.5}px)`}} />
      <AbsoluteFill style={{perspective: 1400}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: fit === 'cover' ? 0 : 330, height: fit === 'cover' ? 1920 : 900, transform: `translateX(${tx}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${sc})`, transformStyle: 'preserve-3d'}}>
          <Img src={src} style={{width: '100%', height: '100%', objectFit: fit, objectPosition: `50% ${focusY}%`, filter: filt, boxShadow: fit === 'contain' ? '0 40px 120px rgba(0,0,0,.8)' : undefined}} />
        </div>
      </AbsoluteFill>
      {archival && <Grain />}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,.7) 100%)'}} />
    </AbsoluteFill>
  );
};
export const Grain: React.FC = () => {
  const fr = useCurrentFrame();
  const dots = Array.from({length: 26}, (_, i) => ({x: random(`gx${fr}-${i}`) * 1080, y: random(`gy${fr}-${i}`) * 1920, h: 40 + random(`gh${fr}-${i}`) * 400}));
  return <AbsoluteFill style={{pointerEvents: 'none'}}>
    <svg width={1080} height={1920}>{dots.map((d, i) => i < 4 ? <line key={i} x1={d.x} y1={0} x2={d.x + 3} y2={1920} stroke="rgba(255,255,255,.07)" strokeWidth={1.5} /> : <circle key={i} cx={d.x} cy={d.y} r={1 + (i % 3)} fill="rgba(255,255,255,.18)" />)}</svg>
    <AbsoluteFill style={{background: `rgba(255,240,210,${0.03 + 0.02 * Math.sin(fr * 1.7)})`}} />
  </AbsoluteFill>;
};

const appear = (t: number, d = 0.5) => ease(clamp(t / d));

export const Card: React.FC<{t: number; title: string; sub?: string; lines?: string[]; y?: number; accent?: string; big?: boolean; warn?: boolean}> = ({t, title, sub, lines = [], y = 960, accent = GOLD, big, warn}) => {
  const a = appear(t, 0.45);
  return <div style={{position: 'absolute', left: 70, right: 170, top: y, opacity: a, transform: `translateY(${(1 - a) * 40}px)`}}>
    <div style={{background: warn ? 'rgba(60,8,8,.78)' : 'rgba(8,14,24,.72)', borderLeft: `10px solid ${warn ? RED : accent}`, borderRadius: 18, padding: '26px 32px', backdropFilter: 'blur(8px)', boxShadow: '0 20px 60px rgba(0,0,0,.5)'}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: big ? 66 : 52, color: 'white', lineHeight: 1.08}}>{title}</div>
      {sub && <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 36, color: warn ? '#ff9b9b' : accent, marginTop: 10}}>{sub}</div>}
      {lines.map((l, i) => <div key={i} style={{fontFamily: FONT, fontWeight: 500, fontSize: 31, color: '#e9eef5', marginTop: 8, opacity: appear(t - 0.25 - i * 0.2)}}>{l}</div>)}
    </div>
  </div>;
};
export const Caption: React.FC<{text: string}> = ({text}) => <div style={{position: 'absolute', left: 70, right: 170, top: 1238, fontFamily: FONT, fontWeight: 500, fontSize: 22, color: 'rgba(255,255,255,.78)', textShadow: '0 2px 6px #000', lineHeight: 1.25}}>{text}</div>;
export const Tag: React.FC<{text: string; color?: string; y?: number}> = ({text, color = RED, y = 235}) => <div style={{position: 'absolute', left: 70, top: y, background: color, color: 'white', fontFamily: FONT, fontWeight: 800, fontSize: 26, padding: '8px 18px', borderRadius: 8, letterSpacing: 1}}>{text}</div>;
export const BigYear: React.FC<{t: number; text: string; sub?: string; y?: number}> = ({t, text, sub, y = 300}) => {
  const a = appear(t, 0.35);
  return <div style={{position: 'absolute', left: 0, right: 90, top: y, textAlign: 'center', opacity: a, transform: `scale(${lerp(1.3, 1, a)})`}}>
    <div style={{fontFamily: FONT, fontWeight: 900, fontSize: text.length > 5 ? 120 : 190, color: GOLD, textShadow: '0 10px 40px rgba(0,0,0,.8)', letterSpacing: -4}}>{text}</div>
    {sub && <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 44, color: 'white', textShadow: '0 4px 16px #000'}}>{sub}</div>}
  </div>;
};

// word-synced subtitles: chunked phrases
const SUBSEGS = [{words: hookWords as typeof WORDS}, ...SEGS.map((s) => ({words: s.words.filter((w) => !(w.start >= 1.95 && w.start < 5.3))}))];
const CHUNKS = (() => {
  const out: {words: typeof WORDS; start: number; end: number}[] = [];
  for (const s of SUBSEGS) {
    let cur: typeof WORDS = []; let len = 0;
    s.words.forEach((w, i) => {
      cur.push(w); len += w.text.length + 1;
      const endP = /[.!?,;]$/.test(w.text) && len > 18;
      if (len > 30 || endP || i === s.words.length - 1) { out.push({words: cur, start: cur[0].start, end: cur[cur.length - 1].end}); cur = []; len = 0; }
    });
  }
  return out;
})();
export const Subtitles: React.FC<{t: number}> = ({t}) => {
  const ch = CHUNKS.find((c, i) => t >= c.start - 0.05 && t < (CHUNKS[i + 1]?.start ?? c.end + 1) - 0.05);
  if (!ch || t > ch.end + 0.6) return null;
  return <div style={{position: 'absolute', left: 60, right: 160, top: 1300, height: 200, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: '4px 14px'}}>
    {ch.words.map((w, i) => { const on = t >= w.start && t < (ch.words[i + 1]?.start ?? w.end + 0.2); const said = t >= w.start;
      return <span key={i} style={{fontFamily: FONT, fontWeight: 900, fontSize: 54, lineHeight: 1.2, color: on ? '#14181f' : said ? 'white' : 'rgba(255,255,255,.55)', background: on ? GOLD : 'transparent', borderRadius: 10, padding: '0 8px', textShadow: on ? 'none' : '0 3px 10px #000, 0 0 3px #000'}}>{w.text}</span>; })}
  </div>;
};
export const Logo: React.FC<{big?: boolean; t: number}> = ({big}) => <div style={{position: 'absolute', left: 0, right: 0, top: big ? 520 : 52, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
  <Img src={img('logo/qosshy_media_logo.png')} style={{width: big ? 900 : 470, mixBlendMode: 'screen', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.6))'}} />
</div>;

export const PopChart: React.FC<{t: number; times: number[]}> = ({t, times}) => {
  const data = [{y: '1989', v: 2196}, {y: '1999', v: 1742}, {y: '2009', v: 4527}];
  return <AbsoluteFill style={{background: 'linear-gradient(180deg,#0b1626,#13263d)'}}>
    <div style={{position: 'absolute', left: 70, top: 250, fontFamily: FONT, fontWeight: 900, fontSize: 58, color: 'white'}}>Халық саны</div>
    <div style={{position: 'absolute', left: 70, top: 325, fontFamily: FONT, fontWeight: 600, fontSize: 30, color: GOLD}}>Қосшы (Кощи) ауылы · санақ деректері</div>
    {data.map((d, i) => { const g = ease(clamp((t - times[i]) / 0.8)); const H = (d.v / 4527) * 640 * g; return <div key={i} style={{position: 'absolute', left: 110 + i * 280, bottom: 720, width: 200}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 50, color: 'white', textAlign: 'center', opacity: g, marginBottom: 10}}>{Math.round(d.v * g).toLocaleString('ru-RU')}</div>
      <div style={{height: H, background: `linear-gradient(180deg, ${GOLD}, #b9852a)`, borderRadius: '14px 14px 0 0', boxShadow: '0 0 40px rgba(242,193,78,.35)'}} />
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 44, color: '#cfe3ff', textAlign: 'center', marginTop: 14}}>{d.y}</div></div>; })}
    <Caption text="Дереккөз: КСРО санағы 1989; ҚР санақтары 1999, 2009 (ҚР Статистика агенттігі; ru.wikipedia «Косшы»)" />
  </AbsoluteFill>;
};
