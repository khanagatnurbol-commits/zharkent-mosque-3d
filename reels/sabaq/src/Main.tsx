import React from 'react';
import {AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import WORDS from './words.json';
import OLDW from './words_v1.json';

// --- time remap: scene animations were timed to v1 voice; map them onto the new voice ---
type WW = {w: string; s: number; e: number};
const NW = WORDS as WW[];
const OW = OLDW as WW[];
const ANCH: [number, number][] = [
  ...Array.from({length: 63}, (_, i) => [OW[i].s, NW[i].s] as [number, number]),
  ...Array.from({length: 10}, (_, j) => [OW[71 + j].s, NW[69 + j].s] as [number, number]),
];
const pl = (x: number, pairs: [number, number][]) => {
  if (x <= pairs[0][0]) return pairs[0][1] + (x - pairs[0][0]);
  for (let k = 1; k < pairs.length; k++) {
    const [a0, b0] = pairs[k - 1];
    const [a1, b1] = pairs[k];
    if (x <= a1) return a1 === a0 ? b1 : b0 + ((x - a0) / (a1 - a0)) * (b1 - b0);
  }
  const [a, b] = pairs[pairs.length - 1];
  return b + (x - a);
};
const toNew = (old: number) => pl(old, ANCH);
const toOld = (nw: number) => pl(nw, ANCH.map(([a, b]) => [b, a] as [number, number]));
const OldFrame = React.createContext(0);
const useF = () => React.useContext(OldFrame);
const AUD = NW[66].s; // "мыңдаған" (new timeline)

export const FPS = 30;
export const TOTAL = Math.ceil((33.45 + 1.5) * FPS);


const NAVY = '#0A1630';
const NAVY2 = '#14336B';
const CARD = '#0F2247';
const MINT = '#35E0B5';
const SUN = '#FFC93C';
const ICE = '#EAF1FB';
const WHITE = '#F7FAFF';
const FONT = 'Montserrat, sans-serif';

// scene boundaries (seconds)
const CUTS = [0, 2.4, 4.55, 6.5, 10.25, 20.55, 22.85, 28.35, 99];
const LIGHT = [false, false, true, false, false, true, true, false];
const TAGS = [
  'AI · ДАУЫС',
  'КЛОН · ҚОСУЛЫ',
  'АВТО-МОНТАЖ',
  'CLAUDE CODE · ЧАТ',
  'CLAUDE CODE · ЖҰМЫСТА',
  'ЕҢ ҚЫЗЫҒЫ',
  'НӘТИЖЕ',
  'ТЕГІН САБАҚ',
];

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);
const lerp = (t: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(t, [a, b], [from, to], {...cl, easing: ease});
const pop = (frame: number, atSec: number, damping = 13) =>
  spring({frame: frame - Math.round(atSec * FPS), fps: FPS, config: {damping, stiffness: 170, mass: 0.7}});

const sceneAt = (t: number) => CUTS.findIndex((c, i) => t >= c && t < CUTS[i + 1]);

/* ---------------- background ---------------- */
const Background: React.FC<{t: number; light: boolean}> = ({t, light}) => {
  const bx = Math.sin(t * 0.5) * 120;
  const by = Math.cos(t * 0.4) * 160;
  const base = light
    ? `linear-gradient(170deg, ${ICE} 0%, #DCE7F7 100%)`
    : `linear-gradient(165deg, ${NAVY2} 0%, ${NAVY} 60%, #070F22 100%)`;
  const dot = light ? 'rgba(10,22,48,0.10)' : 'rgba(255,255,255,0.07)';
  return (
    <AbsoluteFill style={{background: base}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${30 + bx / 20}% ${22 + by / 30}%, ${
            light ? 'rgba(53,224,181,0.28)' : 'rgba(53,224,181,0.22)'
          } 0%, transparent 38%), radial-gradient(circle at ${78 - bx / 25}% ${80 - by / 30}%, ${
            light ? 'rgba(255,201,60,0.30)' : 'rgba(80,120,255,0.25)'
          } 0%, transparent 42%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${dot} 2.4px, transparent 2.6px)`,
          backgroundSize: '54px 54px',
          backgroundPosition: `${(t * 8) % 54}px ${(t * 12) % 54}px`,
        }}
      />
    </AbsoluteFill>
  );
};

/* ---------------- top tag ---------------- */
const Tag: React.FC<{t: number; i: number; light: boolean}> = ({t, i, light}) => {
  const f = useF();
  const s = pop(f, CUTS[i] + 0.05, 16);
  const blink = Math.floor(t * 2) % 2 === 0 ? 1 : 0.35;
  return (
    <div
      style={{
        position: 'absolute',
        left: 80,
        top: 220,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '14px 28px',
        borderRadius: 100,
        background: light ? 'rgba(10,22,48,0.08)' : 'rgba(255,255,255,0.08)',
        border: `2px solid ${light ? 'rgba(10,22,48,0.15)' : 'rgba(255,255,255,0.14)'}`,
        transform: `translateY(${(1 - s) * -30}px)`,
        opacity: s,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 30,
        letterSpacing: 3,
        color: light ? NAVY : WHITE,
      }}
    >
      <div style={{width: 16, height: 16, borderRadius: 8, background: MINT, opacity: blink}} />
      {TAGS[i]}
    </div>
  );
};

/* ---------------- captions ---------------- */
type W = {w: string; s: number; e: number};
const DISPLAY: Record<string, string | null> = {
  'Клод': 'Claude',
  'Кодқа': 'Code-қа',
  'пи-ди-эф': 'PDF',
  'екі': '200 000',
  'жүз': null,
  'мың': null,
  '—': null,
};
const HL = new Set(['клондалған', 'монтаждаған', 'Claude', 'Code-қа', 'сценарий', 'анимация', 'субтитр', 'PDF', 'монтажшы', 'ондаған', 'мыңдаған', 'аудитория', '«САБАҚ»', 'емеспін.']);

const CHUNKS: W[][] = (() => {
  const out: W[][] = [];
  let cur: W[] = [];
  for (const x of WORDS as W[]) {
    const d = x.w in DISPLAY ? DISPLAY[x.w] : x.w;
    if (d === null) {
      if (cur.length && x.w !== '—') cur[cur.length - 1].e = x.e;
      continue;
    }
    cur.push({w: d, s: x.s, e: x.e});
    if (cur.length >= 3 || /[.,!?]$/.test(d)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
})();

const Captions: React.FC<{t: number; light: boolean}> = ({t, light}) => {
  const f = useCurrentFrame();
  const idx = CHUNKS.findIndex((c, i) => t >= c[0].s - 0.05 && t < (CHUNKS[i + 1]?.[0].s ?? c[c.length - 1].e + 1.2) - 0.05);
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  const enter = pop(f, chunk[0].s - 0.05, 15);
  return (
    <div
      style={{
        position: 'absolute',
        left: 80,
        width: 540,
        top: 1290,
        height: 210,
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'center',
        gap: '6px 18px',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: 58,
        lineHeight: 1.18,
        transform: `translateY(${(1 - enter) * 24}px)`,
        opacity: enter,
      }}
    >
      {chunk.map((x, i) => {
        const said = t >= x.s - 0.03;
        const active = said && t < x.e + 0.1;
        const hl = HL.has(x.w);
        const ps = pop(f, x.s - 0.03, 12);
        const color = hl ? (light ? NAVY : NAVY) : light ? NAVY : WHITE;
        return (
          <span
            key={i}
            style={{
              position: 'relative',
              padding: hl ? '0 14px' : 0,
              borderRadius: 14,
              background: hl && said ? (light ? MINT : MINT) : 'transparent',
              color: hl && said ? color : light ? NAVY : WHITE,
              opacity: said ? 1 : 0.28,
              transform: `scale(${said ? 0.9 + 0.1 * ps : 1}) translateY(${active ? -4 : 0}px)`,
              display: 'inline-block',
              textShadow: light || (hl && said) ? 'none' : '0 4px 20px rgba(0,0,0,0.35)',
            }}
          >
            {x.w}
          </span>
        );
      })}
    </div>
  );
};

/* ---------------- shared bits ---------------- */
const Card: React.FC<{style?: React.CSSProperties; children: React.ReactNode; light?: boolean}> = ({style, children, light}) => (
  <div
    style={{
      position: 'absolute',
      borderRadius: 40,
      background: light ? '#FFFFFF' : CARD,
      border: light ? '2px solid rgba(10,22,48,0.08)' : '2px solid rgba(53,224,181,0.25)',
      boxShadow: light ? '0 40px 80px rgba(10,22,48,0.18)' : '0 40px 90px rgba(0,0,0,0.45)',
      fontFamily: FONT,
      ...style,
    }}
  >
    {children}
  </div>
);

const Check: React.FC<{size: number; p: number; color?: string}> = ({size, p, color = NAVY}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={color} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={24} strokeDashoffset={24 * (1 - p)} />
  </svg>
);

/* ---------------- scenes ---------------- */
const S1: React.FC<{t: number}> = ({t}) => {
  const f = useF();
  const a = pop(f, 0.0);
  const b = pop(f, 1.5, 10);
  const strike = lerp(t, 1.68, 1.95);
  const stamp = pop(f, 1.75, 9);
  return (
    <AbsoluteFill style={{fontFamily: FONT}}>
      <div style={{position: 'absolute', left: 80, top: 430, fontSize: 64, fontWeight: 700, color: 'rgba(247,250,255,0.75)', opacity: a, transform: `translateX(${(1 - a) * -40}px)`}}>
        Бұл видеода сөйлеп тұрған
      </div>
      <div style={{position: 'absolute', left: 70, top: 520, fontSize: 330, fontWeight: 900, color: WHITE, letterSpacing: -8, opacity: b, transform: `scale(${0.7 + 0.3 * b})`, transformOrigin: 'left center', lineHeight: 1}}>
        МЕН
        <div style={{position: 'absolute', left: -10, top: '52%', height: 34, width: `${strike * 104}%`, background: MINT, borderRadius: 20, transform: 'rotate(-8deg)', boxShadow: '0 0 40px rgba(53,224,181,0.6)'}} />
      </div>
      <div style={{position: 'absolute', left: 300, top: 900, padding: '18px 44px', borderRadius: 24, background: SUN, color: NAVY, fontSize: 96, fontWeight: 900, transform: `rotate(-6deg) scale(${stamp * 1})`, opacity: stamp, boxShadow: '0 30px 60px rgba(0,0,0,0.4)'}}>
        ЕМЕСПІН
      </div>
    </AbsoluteFill>
  );
};

const S2: React.FC<{t: number}> = ({t}) => {
  const f = useF();
  const c = pop(f, 2.45, 14);
  const on = lerp(t, 3.2, 3.45);
  const pct = Math.round(lerp(t, 3.3, 4.2) * 98);
  const bars = 34;
  return (
    <AbsoluteFill>
      <Card style={{left: 80, top: 430, width: 840, height: 640, transform: `translateY(${(1 - c) * 120}px) scale(${0.9 + 0.1 * c})`, opacity: c}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '44px 48px 0'}}>
          <div>
            <div style={{color: 'rgba(247,250,255,0.6)', fontSize: 28, fontWeight: 700, letterSpacing: 3}}>ДАУЫС МОДЕЛІ</div>
            <div style={{color: WHITE, fontSize: 52, fontWeight: 800, marginTop: 6}}>Nurik · клон</div>
          </div>
          <div style={{width: 150, height: 84, borderRadius: 50, background: on > 0.5 ? MINT : 'rgba(255,255,255,0.15)', position: 'relative'}}>
            <div style={{position: 'absolute', top: 9, left: 9 + on * 66, width: 66, height: 66, borderRadius: 40, background: WHITE, boxShadow: '0 6px 14px rgba(0,0,0,0.3)'}} />
          </div>
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 9, height: 260, padding: '0 48px', marginTop: 30}}>
          {Array.from({length: bars}).map((_, i) => {
            const amp = on * (0.25 + 0.75 * Math.abs(Math.sin(t * 9 + i * 0.7) * Math.cos(t * 3.3 + i * 0.31)));
            const h = 14 + amp * 230;
            return <div key={i} style={{flex: 1, height: h, borderRadius: 10, background: `linear-gradient(180deg, ${SUN}, ${MINT})`, opacity: 0.35 + on * 0.65}} />;
          })}
        </div>
        <div style={{padding: '24px 48px', display: 'flex', alignItems: 'baseline', gap: 18}}>
          <div style={{fontSize: 96, fontWeight: 900, color: MINT}}>{pct}%</div>
          <div style={{fontSize: 34, fontWeight: 700, color: 'rgba(247,250,255,0.7)'}}>ұқсастық</div>
        </div>
      </Card>
    </AbsoluteFill>
  );
};

const S3: React.FC<{t: number}> = ({t}) => {
  const f = useF();
  const c = pop(f, 4.6, 14);
  const tracks = [
    {color: MINT, clips: [[0, 0.3], [0.33, 0.62], [0.65, 1]]},
    {color: SUN, clips: [[0.05, 0.45], [0.5, 0.95]]},
    {color: '#6C8CFF', clips: [[0, 0.55], [0.58, 0.9]]},
  ];
  const head = lerp(t, 4.7, 6.4, 0.02, 0.98);
  const badge = pop(f, 5.9, 10);
  return (
    <AbsoluteFill>
      <Card light style={{left: 80, top: 440, width: 840, height: 560, padding: 44, boxSizing: 'border-box', transform: `scale(${0.9 + 0.1 * c})`, opacity: c}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div style={{fontSize: 40, fontWeight: 800, color: NAVY}}>Таймлайн</div>
          <div style={{padding: '10px 24px', borderRadius: 40, background: NAVY, color: MINT, fontSize: 26, fontWeight: 800, letterSpacing: 2}}>АВТО</div>
        </div>
        <div style={{position: 'relative', marginTop: 40}}>
          {tracks.map((tr, ti) => (
            <div key={ti} style={{position: 'relative', height: 96, marginBottom: 22, borderRadius: 18, background: 'rgba(10,22,48,0.06)'}}>
              {tr.clips.map(([a, b], ci) => {
                const at = 4.75 + ti * 0.22 + ci * 0.3;
                const p = pop(f, at, 13);
                return (
                  <div key={ci} style={{position: 'absolute', top: 10, bottom: 10, left: `${a * 100}%`, width: `${(b - a) * 100 - 1}%`, borderRadius: 12, background: tr.color, transform: `translateX(${(1 - p) * 400}px)`, opacity: p}} />
                );
              })}
            </div>
          ))}
          <div style={{position: 'absolute', top: -14, bottom: 8, left: `${head * 100}%`, width: 6, background: '#FF4D6D', borderRadius: 3}} />
        </div>
      </Card>
      <div style={{position: 'absolute', left: 120, top: 1040, display: 'flex', alignItems: 'baseline', gap: 20, fontFamily: FONT, transform: `scale(${badge})`, transformOrigin: 'left center', opacity: badge}}>
        <div style={{fontSize: 150, fontWeight: 900, color: NAVY, lineHeight: 1}}>0</div>
        <div style={{fontSize: 44, fontWeight: 800, color: NAVY}}>минут қолмен</div>
      </div>
    </AbsoluteFill>
  );
};

const PROMPT = 'Жаркент мешіті туралы 30 секундтық видео жаса';
const S4: React.FC<{t: number}> = ({t}) => {
  const f = useF();
  const c = pop(f, 6.55, 14);
  const typed = Math.floor(lerp(t, 7.2, 9.4) * PROMPT.length);
  const sent = pop(f, 9.7, 12);
  const isSent = t >= 9.7;
  const caret = Math.floor(t * 3) % 2 === 0;
  return (
    <AbsoluteFill>
      <Card style={{left: 80, top: 420, width: 840, height: 820, overflow: 'hidden', transform: `translateY(${(1 - c) * 140}px)`, opacity: c}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '30px 40px', borderBottom: '2px solid rgba(255,255,255,0.08)'}}>
          {['#FF5F57', '#FEBC2E', '#28C840'].map((col) => (
            <div key={col} style={{width: 22, height: 22, borderRadius: 11, background: col}} />
          ))}
          <div style={{marginLeft: 20, color: 'rgba(247,250,255,0.75)', fontSize: 30, fontWeight: 700}}>Claude Code</div>
        </div>
        {isSent && (
          <div style={{position: 'absolute', right: 40, top: 150, maxWidth: 620, padding: '26px 32px', borderRadius: '32px 32px 8px 32px', background: MINT, color: NAVY, fontSize: 38, fontWeight: 700, lineHeight: 1.3, transform: `translateY(${(1 - sent) * 380}px) scale(${0.8 + 0.2 * sent})`, transformOrigin: 'right bottom'}}>
            {PROMPT}
          </div>
        )}
        {t > 10.0 && (
          <div style={{position: 'absolute', left: 40, top: 420, display: 'flex', gap: 14, alignItems: 'center', color: 'rgba(247,250,255,0.7)', fontSize: 32, fontWeight: 600}}>
            <div style={{display: 'flex', gap: 8}}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{width: 16, height: 16, borderRadius: 8, background: MINT, opacity: 0.3 + 0.7 * Math.abs(Math.sin(t * 6 - i * 0.8))}} />
              ))}
            </div>
            жұмыс басталды…
          </div>
        )}
        <div style={{position: 'absolute', left: 32, right: 32, bottom: 32, minHeight: 120, borderRadius: 28, background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', padding: '20px 28px', boxSizing: 'border-box', gap: 20}}>
          <div style={{flex: 1, color: WHITE, fontSize: 36, fontWeight: 600, lineHeight: 1.3}}>
            {!isSent && PROMPT.slice(0, typed)}
            {!isSent && caret && <span style={{color: MINT}}>|</span>}
            {isSent && <span style={{color: 'rgba(247,250,255,0.35)'}}>Хабарлама…</span>}
          </div>
          <div style={{width: 76, height: 76, borderRadius: 38, background: typed > 0 ? MINT : 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + 0.25 * Math.max(0, 1 - Math.abs(t - 9.7) * 4)})`}}>
            <svg width={38} height={38} viewBox="0 0 24 24">
              <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke={NAVY} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </Card>
    </AbsoluteFill>
  );
};

const STEPS: [string, number][] = [
  ['Сценарий', 10.84],
  ['Клон дауыс', 12.24],
  ['Анимация', 13.6],
  ['Монтаж', 14.36],
  ['Субтитр', 15.48],
  ['Сток кадр', 16.16],
];
const S5: React.FC<{t: number}> = ({t}) => {
  const f = useF();
  const c = pop(f, 10.3, 14);
  const pdf = pop(f, 18.9, 11);
  const done = STEPS.filter(([, at]) => t > at + 0.7).length;
  const total = lerp(t, 10.84, 17.0);
  const shift = lerp(t, 18.8, 19.3);
  return (
    <AbsoluteFill>
      <Card style={{left: 80, top: 400, width: 840, height: 860, padding: '40px 44px', boxSizing: 'border-box', transform: `translateY(${(1 - c) * 140}px) scale(${1 - shift * 0.08})`, transformOrigin: 'left top', opacity: c}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <div style={{color: WHITE, fontSize: 44, fontWeight: 800}}>Видео жасалуда</div>
          <div style={{color: MINT, fontSize: 44, fontWeight: 900}}>{Math.round(total * 100)}%</div>
        </div>
        <div style={{height: 14, borderRadius: 7, background: 'rgba(255,255,255,0.1)', marginTop: 20, overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${total * 100}%`, background: `linear-gradient(90deg, ${MINT}, ${SUN})`}} />
        </div>
        <div style={{marginTop: 30}}>
          {STEPS.map(([name, at], i) => {
            const active = t >= at;
            const fin = t > at + 0.7;
            const ap = pop(f, at, 13);
            const ck = lerp(t, at + 0.7, at + 1.0);
            return (
              <div key={name} style={{display: 'flex', alignItems: 'center', gap: 28, height: 104, borderBottom: i < 5 ? '2px solid rgba(255,255,255,0.06)' : 'none', opacity: active ? 1 : 0.35, transform: `translateX(${active ? (1 - ap) * 30 : 0}px)`}}>
                <div style={{width: 64, height: 64, borderRadius: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', background: fin ? MINT : 'transparent', border: fin ? 'none' : '4px solid rgba(255,255,255,0.25)', boxSizing: 'border-box', position: 'relative'}}>
                  {active && !fin && (
                    <svg width={64} height={64} viewBox="0 0 64 64" style={{position: 'absolute', left: -4, top: -4, transform: `rotate(${t * 520}deg)`}}>
                      <circle cx={32} cy={32} r={28} fill="none" stroke={SUN} strokeWidth={5} strokeDasharray="50 200" strokeLinecap="round" />
                    </svg>
                  )}
                  {fin && <Check size={40} p={ck} />}
                </div>
                <div style={{color: WHITE, fontSize: 46, fontWeight: 700, flex: 1}}>{name}</div>
                <div style={{color: fin ? MINT : 'rgba(247,250,255,0.4)', fontSize: 28, fontWeight: 700, letterSpacing: 2}}>{fin ? 'ДАЙЫН' : active ? 'ЖҰМЫСТА' : 'КЕЗЕКТЕ'}</div>
              </div>
            );
          })}
        </div>
        <div style={{display: 'none'}}>{done}</div>
      </Card>
      {t > 18.8 && (
        <div style={{position: 'absolute', left: 520, top: 740, width: 380, height: 500, borderRadius: 28, background: SUN, boxShadow: '0 40px 80px rgba(0,0,0,0.5)', transform: `rotate(${7 * pdf}deg) translateX(${(1 - pdf) * 600}px)`, fontFamily: FONT, padding: 36, boxSizing: 'border-box', color: NAVY}}>
          <div style={{display: 'inline-block', padding: '8px 18px', borderRadius: 30, background: NAVY, color: SUN, fontSize: 24, fontWeight: 800, letterSpacing: 2}}>+ БОНУС</div>
          <div style={{fontSize: 110, fontWeight: 900, lineHeight: 1, marginTop: 26}}>PDF</div>
          <div style={{fontSize: 54, fontWeight: 900}}>гайд</div>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{height: 14, borderRadius: 7, background: 'rgba(10,22,48,0.2)', marginTop: 20, width: `${90 - i * 15}%`}} />
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};

const S6: React.FC<{t: number}> = ({t}) => {
  const f = useF();
  const a = pop(f, 20.6);
  const b = pop(f, 21.85, 11);
  const c = pop(f, 22.2, 9);
  const bar = lerp(t, 21.9, 22.4);
  return (
    <AbsoluteFill style={{fontFamily: FONT, color: NAVY}}>
      <div style={{position: 'absolute', left: 80, top: 450, fontSize: 70, fontWeight: 800, opacity: a, transform: `translateY(${(1 - a) * 30}px)`}}>
        Ең қызығы — мен
      </div>
      <div style={{position: 'absolute', left: 74, top: 560, fontSize: 132, fontWeight: 900, letterSpacing: -4, opacity: b, transform: `scale(${0.8 + 0.2 * b})`, transformOrigin: 'left center'}}>
        МОНТАЖШЫ
      </div>
      <div style={{position: 'absolute', left: 80, top: 760, display: 'inline-flex', alignItems: 'center', gap: 24, padding: '20px 40px', borderRadius: 30, background: NAVY, color: MINT, fontSize: 92, fontWeight: 900, transform: `scale(${c}) rotate(${-3 * c}deg)`, transformOrigin: 'left center', opacity: c}}>
        ЕМЕСПІН
      </div>
      <Card light style={{left: 80, top: 1000, width: 760, height: 200, padding: '30px 40px', boxSizing: 'border-box', opacity: b}}>
        <div style={{fontSize: 30, fontWeight: 700, color: 'rgba(10,22,48,0.6)'}}>Монтаж тәжірибесі</div>
        <div style={{display: 'flex', alignItems: 'center', gap: 24, marginTop: 20}}>
          <div style={{flex: 1, height: 26, borderRadius: 13, background: 'rgba(10,22,48,0.08)', overflow: 'hidden'}}>
            <div style={{width: `${(1 - bar) * 60 + 2}%`, height: '100%', background: '#FF4D6D', borderRadius: 13}} />
          </div>
          <div style={{fontSize: 44, fontWeight: 900}}>0 жыл</div>
        </div>
      </Card>
    </AbsoluteFill>
  );
};

const THUMBS = Array.from({length: 12}).map((_, i) => i);
const S7: React.FC<{t: number}> = ({t}) => {
  const f = useF();
  const h1 = pop(f, 23.65);
  const h2 = pop(f, 24.15, 10);
  const pick = lerp(t, 25.6, 26.1);
  const audOld = toOld(AUD - 0.1);
  const cnt = pop(f, audOld, 11);
  const HERO = 5;
  return (
    <AbsoluteFill style={{fontFamily: FONT, color: NAVY}}>
      <div style={{position: 'absolute', left: 80, top: 380, fontSize: 64, fontWeight: 800, opacity: h1, transform: `translateY(${(1 - h1) * 30}px)`}}>Қазір күніне</div>
      <div style={{position: 'absolute', left: 74, top: 450, fontSize: 138, fontWeight: 900, letterSpacing: -4, lineHeight: 1.02, opacity: h2, transform: `scale(${0.8 + 0.2 * h2})`, transformOrigin: 'left top'}}>
        <span style={{background: `linear-gradient(90deg, #12B98F, ${NAVY2})`, WebkitBackgroundClip: 'text', color: 'transparent'}}>ОНДАҒАН</span>
        <br />
        ВИДЕО
      </div>
      <div style={{position: 'absolute', left: 80, top: 780, width: 760, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18}}>
        {THUMBS.map((i) => {
          const p = pop(f, 24.3 + i * 0.09, 12);
          const hero = i === HERO;
          const cols = [NAVY, NAVY2, '#1E4A8F', '#0E2A55'];
          return (
            <div key={i} style={{height: 140, borderRadius: 20, background: hero ? MINT : cols[i % 4], transform: `scale(${p * (hero ? 1 + pick * 0.12 : 1)})`, opacity: (hero ? 1 : 1 - pick * 0.6) * (1 - cnt * 0.75), display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: hero && pick > 0 ? `0 20px 50px rgba(53,224,181,${0.6 * pick})` : 'none', zIndex: hero ? 2 : 1}}>
              <svg width={44} height={44} viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" fill={hero ? NAVY : 'rgba(255,255,255,0.75)'} />
              </svg>
            </div>
          );
        })}
      </div>
      {t > audOld - 0.05 && (
        <div style={{position: 'absolute', zIndex: 10, left: 100, top: 900, width: 700, padding: '34px 40px', boxSizing: 'border-box', borderRadius: 36, background: NAVY, color: WHITE, transform: `scale(${cnt})`, boxShadow: '0 40px 80px rgba(10,22,48,0.45)'}}>
          <div style={{display: 'flex', alignItems: 'center', height: 96}}>
            {Array.from({length: 9}).map((_, i) => {
              const ap = pop(f, audOld + 0.1 + i * 0.07, 10);
              const cols = [MINT, SUN, '#6C8CFF', '#FF8FA3'];
              return (
                <div key={i} style={{width: 92, height: 92, borderRadius: 46, marginLeft: i ? -26 : 0, background: cols[i % 4], border: `6px solid ${NAVY}`, boxSizing: 'border-box', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden', transform: `scale(${ap})`}}>
                  <svg width={66} height={66} viewBox="0 0 24 24"><circle cx={12} cy={9} r={4.2} fill="rgba(10,22,48,0.55)" /><path d="M3.5 24c0-5 3.8-8.2 8.5-8.2s8.5 3.2 8.5 8.2z" fill="rgba(10,22,48,0.55)" /></svg>
                </div>
              );
            })}
          </div>
          <div style={{fontSize: 84, fontWeight: 900, lineHeight: 1, marginTop: 26, color: MINT}}>+ мыңдаған</div>
          <div style={{fontSize: 52, fontWeight: 800, marginTop: 8}}>аудитория</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const S8: React.FC<{t: number}> = ({t}) => {
  const f = useF();
  const q = pop(f, 28.4);
  const big = pop(f, 30.75, 12);
  const word = pop(f, 31.65, 8);
  const phone = pop(f, 28.6, 14);
  const typed = Math.floor(lerp(t, 31.7, 32.15) * 5);
  const sent = t > 32.35;
  const sp = pop(f, 32.35, 12);
  const more = Math.max(0, Math.floor((t - 32.6) * 6));
  const caret = Math.floor(t * 3) % 2 === 0;
  return (
    <AbsoluteFill style={{fontFamily: FONT}}>
      <div style={{position: 'absolute', left: 80, top: 330, color: 'rgba(247,250,255,0.8)', fontSize: 52, fontWeight: 700, opacity: q * (1 - big * 0.0)}}>Қалай орнату керек?</div>
      <div style={{position: 'absolute', left: 80, top: 410, color: WHITE, fontSize: 70, fontWeight: 900, opacity: big, transform: `translateY(${(1 - big) * 30}px)`}}>КОММЕНТАРИЙГЕ</div>
      <div style={{position: 'absolute', left: 70, top: 480, fontSize: 148, fontWeight: 900, color: SUN, letterSpacing: -3, transform: `scale(${word})`, transformOrigin: 'left center', textShadow: '0 20px 60px rgba(255,201,60,0.35)'}}>«САБАҚ»</div>
      <div style={{position: 'absolute', left: 290, top: 730, width: 430, height: 560, borderRadius: 60, background: '#05080F', border: '10px solid #2A3550', boxShadow: '0 50px 100px rgba(0,0,0,0.55)', overflow: 'hidden', transform: `translateY(${(1 - phone) * 600}px) rotate(${-4 + 4 * phone}deg)`}}>
        <div style={{position: 'absolute', top: 18, left: '50%', marginLeft: -60, width: 120, height: 30, borderRadius: 20, background: '#000'}} />
        <div style={{position: 'absolute', top: 70, left: 26, right: 26, color: 'rgba(247,250,255,0.6)', fontSize: 24, fontWeight: 700}}>Комментарийлер · {1248 + (sent ? 1 : 0) + more}</div>
        <div style={{position: 'absolute', top: 120, left: 22, right: 22}}>
          {[...(sent ? ['сен'] : []), ...Array.from({length: Math.min(more, 3)}).map(() => 'x'), 'a', 'b', 'c'].slice(0, 4).map((k, i) => {
            const mine = k === 'сен';
            const isS = mine || k === 'x';
            return (
              <div key={i + k} style={{display: 'flex', gap: 14, alignItems: 'center', marginBottom: 18, transform: mine ? `scale(${sp})` : 'none', transformOrigin: 'left center'}}>
                <div style={{width: 48, height: 48, borderRadius: 24, background: mine ? MINT : isS ? SUN : '#334466'}} />
                <div style={{flex: 1}}>
                  <div style={{fontSize: 20, color: 'rgba(247,250,255,0.5)', fontWeight: 600}}>{mine ? 'сен' : 'қолданушы'}</div>
                  {isS ? (
                    <div style={{fontSize: 30, fontWeight: 900, color: mine ? MINT : SUN}}>САБАҚ</div>
                  ) : (
                    <div style={{height: 14, width: 160 + i * 20, borderRadius: 7, background: 'rgba(255,255,255,0.15)', marginTop: 8}} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{position: 'absolute', left: 18, right: 18, bottom: 22, height: 80, borderRadius: 40, background: '#141C2E', display: 'flex', alignItems: 'center', padding: '0 12px 0 28px', gap: 12}}>
          <div style={{flex: 1, fontSize: 34, fontWeight: 900, color: SUN}}>
            {!sent && 'САБАҚ'.slice(0, typed)}
            {!sent && caret && <span style={{color: MINT, fontWeight: 400}}>|</span>}
          </div>
          <div style={{width: 58, height: 58, borderRadius: 29, background: typed > 0 && !sent ? MINT : '#2A3550', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <svg width={30} height={30} viewBox="0 0 24 24">
              <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke={NAVY} strokeWidth={3} strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};


/* ---------------- avatar ---------------- */
const POSES: [number, number][] = [
  ...([[0, 0], [2.4, 1], [4.55, 2], [6.5, 3], [10.25, 4], [18.9, 6], [20.55, 0], [22.85, 4]] as [number, number][]).map(([a, p]) => [toNew(a), p] as [number, number]),
  [NW[63].s, 0],
  [AUD, 5],
  [toNew(28.35), 7],
];
const Avatar: React.FC<{t: number; light: boolean}> = ({t, light}) => {
  const f = useCurrentFrame();
  const k = POSES.filter(([at]) => t >= at).length - 1;
  const [at, pose] = POSES[k];
  const p = spring({frame: f - Math.round(at * FPS), fps: FPS, config: {damping: 11, stiffness: 190, mass: 0.6}});
  const first = spring({frame: f, fps: FPS, config: {damping: 14}});
  const bob = Math.sin(t * 1.7) * 5;
  const rot = Math.sin(t * 1.2) * 0.8;
  const W = 470;
  const H = Math.round((W * 1012) / 750);
  const bulb = pose === 6 ? spring({frame: f - Math.round((at + 0.15) * FPS), fps: FPS, config: {damping: 9}}) : 0;
  return (
    <div style={{position: 'absolute', right: -6, bottom: 0, width: W, height: H, transform: `translateY(${(1 - first) * 300 + (1 - p) * 40 + bob}px) rotate(${rot}deg)`, transformOrigin: 'bottom center'}}>
      <img
        src={staticFile(`pose${pose}.png`)}
        style={{width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'bottom', transform: `scale(${0.9 + 0.1 * p})`, transformOrigin: 'bottom center',
          filter: light ? 'drop-shadow(0 20px 40px rgba(10,22,48,0.35))' : 'drop-shadow(0 0 36px rgba(53,224,181,0.35)) drop-shadow(0 20px 40px rgba(0,0,0,0.5))'}}
      />
      {pose === 6 && (
        <svg width={120} height={120} viewBox="0 0 24 24" style={{position: 'absolute', left: 10, top: -40, transform: `scale(${bulb}) rotate(${Math.sin(t * 6) * 6}deg)`, filter: 'drop-shadow(0 0 18px rgba(255,201,60,0.9))'}}>
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke={SUN} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (-150 + i * 30) * (Math.PI / 180);
            return <line key={i} x1={12 + Math.cos(a) * 8.5} y1={9 + Math.sin(a) * 8.5} x2={12 + Math.cos(a) * 11} y2={9 + Math.sin(a) * 11} stroke={SUN} strokeWidth={1.6} strokeLinecap="round" />;
          })}
        </svg>
      )}
    </div>
  );
};

const Handle: React.FC<{light: boolean}> = ({light}) => (
  <div style={{position: 'absolute', left: 80, top: 1545, fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 0.5, color: light ? 'rgba(10,22,48,0.75)' : 'rgba(247,250,255,0.8)'}}>
    @qanagat_nurbol
  </div>
);

const SCENES = [S1, S2, S3, S4, S5, S6, S7, S8];

/* ---------------- wipe between scenes ---------------- */
const Wipe: React.FC<{t: number}> = ({t}) => {
  const cut = CUTS.slice(1, -1).find((c) => Math.abs(t - c) < 0.25);
  if (cut === undefined) return null;
  const p = interpolate(t, [cut - 0.25, cut + 0.25], [0, 1], cl);
  const x = interpolate(p, [0, 1], [-1600, 1600], {easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top: -400, bottom: -400, left: 0, width: 900, transform: `translateX(${x}px) skewX(-14deg)`, background: MINT}} />
      <div style={{position: 'absolute', top: -400, bottom: -400, left: 0, width: 260, transform: `translateX(${x - 280}px) skewX(-14deg)`, background: SUN}} />
    </AbsoluteFill>
  );
};

export const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const to = toOld(t);
  const i = Math.max(0, sceneAt(to));
  const light = LIGHT[i];
  const Scene = SCENES[i];
  const enter = spring({frame: Math.round((to - CUTS[i]) * FPS), fps: FPS, config: {damping: 18, stiffness: 160}});
  const fadeOut = interpolate(t, [TOTAL / FPS - 0.6, TOTAL / FPS], [1, 0], cl);
  return (
    <AbsoluteFill style={{background: NAVY}}>
      <Audio src={staticFile('voice.mp3')} />
      <AbsoluteFill style={{opacity: fadeOut}}>
        <Background t={t} light={light} />
        <OldFrame.Provider value={to * FPS}>
          <AbsoluteFill style={{transform: `scale(${1.04 - 0.04 * enter})`}}>
            <Scene t={to} />
          </AbsoluteFill>
          <Tag t={to} i={i} light={light} />
        </OldFrame.Provider>
        <Avatar t={t} light={light} />
        <Captions t={t} light={light} />
        <Handle light={light} />
      </AbsoluteFill>
      <OldFrame.Provider value={to * FPS}>
        <Wipe t={to} />
      </OldFrame.Provider>
    </AbsoluteFill>
  );
};
