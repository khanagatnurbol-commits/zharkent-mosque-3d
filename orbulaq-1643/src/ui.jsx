import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, interpolate, Easing, random} from 'remotion';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import '@fontsource/noto-sans/800.css';
import '@fontsource/noto-sans/900.css';
import '@fontsource/cormorant/600.css';
import '@fontsource/cormorant/700.css';
import '@fontsource/pt-serif/400-italic.css';
import '@fontsource/pt-serif/700.css';

import {BRAND} from './brand';
export const FPS = 30;
export const F = (s) => Math.round(s * FPS);
export const GOLD = '#F2C14E';
export const GOLD2 = '#FFE08A';
export const RED = '#E0533F';
export const BLUE = '#5BB0FF';
export const SANS = '"Noto Sans", sans-serif';
export const SERIF = 'Cormorant, "PT Serif", serif';
export const shadow = '0 3px 14px rgba(0,0,0,.75), 0 0 2px rgba(0,0,0,.9)';

// Layout guards (1080×1920 design space). Logo zone: y 110–270. Info zone: y 300–1150. Name cards: 1150–1260. Captions: 1290–1450.
export const ZONE = {logoTop: 125, logoW: 150, infoTop: 310, infoBottom: 1150, capTop: 1300};

// t = seconds relative to the enclosing Sequence
export const useT = () => useCurrentFrame() / FPS;
export const fadeIn = (t, at, d = 0.5) => interpolate(t, [at, at + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
export const fadeOut = (t, at, d = 0.5) => interpolate(t, [at, at + d], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
export const win = (t, a, b, d = 0.45) => Math.min(fadeIn(t, a, d), fadeOut(t, b - d, d));

export const fmt = (n, dec = 0) => {
  const s = n.toFixed(dec).split('.');
  if (Math.abs(n) >= 10000) s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return s.join(',');
};

export const CountUp = ({to, at, dur = 1.4, dec = 0, style, suffix = ''}) => {
  const t = useT();
  const v = interpolate(t, [at, at + dur], [0, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return <span style={style}>{fmt(v, dec)}{suffix}</span>;
};

export const BigStat = ({at, until = 999, top, children, sub, color = '#fff', size = 150}) => {
  const t = useT();
  const o = win(t, at, until);
  const y = interpolate(fadeIn(t, at, 0.6), [0, 1], [40, 0]);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top, textAlign: 'center', opacity: o, transform: `translateY(${y}px)`}}>
      <div style={{fontFamily: SANS, fontWeight: 900, fontSize: size, lineHeight: 1, color, textShadow: shadow, letterSpacing: -2}}>{children}</div>
      {sub && <div style={{fontFamily: SANS, fontWeight: 800, fontSize: size * 0.3, letterSpacing: 6, color: '#fff', marginTop: 10, textShadow: shadow}}>{sub}</div>}
    </div>
  );
};

export const Title = ({at, until = 999, top, text, size = 96, color = GOLD2, spacing = 8}) => {
  const t = useT();
  const o = win(t, at, until, 0.8);
  const blur = interpolate(fadeIn(t, at, 0.9), [0, 1], [12, 0]);
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top, textAlign: 'center', opacity: o, filter: `blur(${blur}px)`,
      fontFamily: SERIF, fontWeight: 700, fontSize: size, letterSpacing: spacing, fontVariantNumeric: 'lining-nums', fontFeatureSettings: '"lnum"', color, textShadow: '0 4px 30px rgba(0,0,0,.8)', lineHeight: 1.05}}>
      {text}
    </div>
  );
};

export const Chip = ({at, until = 999, top, left, right, children, color = 'rgba(10,12,16,.62)', border = 'rgba(242,193,78,.55)', size = 30, align = 'center'}) => {
  const t = useT();
  const o = win(t, at, until);
  const x = interpolate(fadeIn(t, at), [0, 1], [-20, 0]);
  const pos = left !== undefined || right !== undefined ? {left, right} : {left: 0, right: 0, display: 'flex', justifyContent: 'center'};
  return (
    <div style={{position: 'absolute', top, ...pos, opacity: o, transform: `translateX(${x}px)`}}>
      <div style={{display: 'inline-block', padding: '12px 22px', background: color, border: `2px solid ${border}`, borderRadius: 14,
        fontFamily: SANS, fontWeight: 700, fontSize: size, color: '#fff', textAlign: align, lineHeight: 1.25, backdropFilter: 'blur(6px)', maxWidth: 820}}>
        {children}
      </div>
    </div>
  );
};

export const NameCard = ({at, until, name, role}) => {
  const t = useT();
  const o = win(t, at, until);
  const w = interpolate(fadeIn(t, at, 0.7), [0, 1], [0, 1]);
  return (
    <div style={{position: 'absolute', left: 90, right: 200, top: 1140, opacity: o}}>
      <div style={{height: 4, width: `${w * 100}%`, background: `linear-gradient(90deg,${GOLD},transparent)`}} />
      <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 44, color: '#fff', letterSpacing: 2, marginTop: 10, textShadow: shadow}}>{name}</div>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 28, color: GOLD2, marginTop: 2, textShadow: shadow}}>{role}</div>
    </div>
  );
};

export const Badge = ({text, sub, at = 0, until = 999, top = 300}) => {
  const t = useT();
  return (
    <div style={{position: 'absolute', top, left: 60, opacity: win(t, at, until)}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: 'rgba(0,0,0,.55)', border: '1.5px solid rgba(255,255,255,.35)', borderRadius: 8}}>
        <div style={{width: 10, height: 10, borderRadius: 5, background: RED}} />
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: '#fff'}}>{text}</div>
      </div>
      {sub && <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 19, color: 'rgba(255,255,255,.8)', marginTop: 6, textShadow: shadow}}>{sub}</div>}
    </div>
  );
};

export const Logo = () => {
  if (!BRAND.logo) return null;
  return (
    <div style={{position: 'absolute', top: ZONE.logoTop, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 50}}>
      <Img src={staticFile(BRAND.logo)} style={{width: ZONE.logoW, height: 'auto', filter: 'drop-shadow(0 2px 10px rgba(0,0,0,.6))'}} />
    </div>
  );
};

// Film look: vignette + grain + gentle grade
export const FilmLook = ({grain = 0.06}) => {
  const f = useCurrentFrame();
  const seed = Math.floor(f % 8);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 40}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,.55) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 58%, rgba(0,0,0,.6) 100%)'}} />
      <svg width="100%" height="100%" style={{position: 'absolute', opacity: grain, mixBlendMode: 'overlay'}}>
        <filter id={`g${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} /></filter>
        <rect width="100%" height="100%" filter={`url(#g${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

// Floating dust / particles in light
export const Dust = ({count = 60, color = '255,236,200', opacity = 0.7, seed = 'd'}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {Array.from({length: count}).map((_, i) => {
        const x0 = random(seed + i) * 1080, y0 = random(seed + 'y' + i) * 1920;
        const s = 1.5 + random(seed + 's' + i) * 4;
        const vx = (random(seed + 'v' + i) - 0.3) * 0.9, vy = -0.25 - random(seed + 'w' + i) * 0.5;
        const x = (x0 + vx * f + 1080) % 1080, y = (y0 + vy * f + 1920) % 1920;
        const a = (0.3 + 0.7 * Math.abs(Math.sin(f / 30 + i))) * opacity;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: s, background: `rgba(${color},${a})`, filter: s > 4 ? 'blur(1.5px)' : 'none'}} />;
      })}
    </AbsoluteFill>
  );
};

// Light rays from a sun position
export const Rays = ({x = 900, y = 700, color = '255,200,140', strength = 0.35}) => {
  const f = useCurrentFrame();
  const r = Math.sin(f / 60) * 3;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen'}}>
      <AbsoluteFill style={{background: `radial-gradient(circle at ${x}px ${y}px, rgba(${color},${strength}) 0%, rgba(${color},${strength * 0.3}) 18%, rgba(0,0,0,0) 45%)`}} />
      <AbsoluteFill style={{background: `repeating-conic-gradient(from ${200 + r}deg at ${x}px ${y}px, rgba(${color},${strength * 0.22}) 0deg 3deg, rgba(0,0,0,0) 3deg 11deg)`,
        WebkitMaskImage: `radial-gradient(circle at ${x}px ${y}px, black 0%, transparent 60%)`, maskImage: `radial-gradient(circle at ${x}px ${y}px, black 0%, transparent 60%)`}} />
    </AbsoluteFill>
  );
};

// Drifting smoke / fog layers
export const Smoke = ({opacity = 0.6, color = '205,203,195'}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {[0, 1, 2, 3, 4].map((i) => {
        const x = ((f * (0.6 + i * 0.25) + i * 400) % 2400) - 900;
        const y = 500 + i * 260 + Math.sin(f / 50 + i) * 40;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: 1500, height: 700, borderRadius: '50%',
          background: `radial-gradient(ellipse, rgba(${color},${opacity * (0.55 - i * 0.05)}) 0%, rgba(${color},0) 70%)`, filter: 'blur(30px)'}} />;
      })}
    </AbsoluteFill>
  );
};

const KEY = /\d|XVII|Жәңгір|Жалаңтөс|Орбұлақ|Белжайлау|Ердене|Батыр|қонтайшы|Самарқанд|Жетісу|сасықтеке|Жоңғар|жоңғар|Салқам|баһадүр|ерлік|бірлік|шеберлік|лайк|тіркеліп|бөлісуді/;

export const groupCaptions = (words, maxChars = 40) => {
  const groups = []; let cur = [], len = 0;
  const restOfSentence = (i) => { let n = 0; for (let j = i; j < words.length; j++) { n += words[j].text.length + 1; if (/[.?!]$/.test(words[j].text)) break; } return n; };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const sentenceBreak = prev && /[.?!]$/.test(prev.text);
    const pause = prev && w.start - prev.end > 0.5;
    const rest = restOfSentence(i);
    const tooLong = len + w.text.length + 1 > maxChars && !(rest <= 20 && len + rest <= 52);
    const comma = /[,:;—]$/.test(prev?.text || '') && len > 24 && rest > 20;
    if (cur.length && (tooLong || sentenceBreak || pause || comma)) { groups.push(cur); cur = []; len = 0; }
    cur.push(w); len += w.text.length + 1;
  });
  if (cur.length) groups.push(cur);
  return groups.map((g) => ({words: g, start: g[0].start, end: g[g.length - 1].end}));
};

export const Captions = ({words, offset = 0}) => {
  const f = useCurrentFrame();
  const t = f / FPS - offset;
  const groups = React.useMemo(() => groupCaptions(words), [words]);
  const gi = groups.findIndex((g, i) => t >= g.start - 0.08 && t < Math.min(g.end + 0.5, groups[i + 1] ? groups[i + 1].start - 0.08 : g.end + 0.8));
  if (gi < 0) return null;
  const g = groups[gi];
  const local = t - (g.start - 0.08);
  const o = interpolate(local, [0, 0.12], [0, 1], {extrapolateRight: 'clamp'});
  const y = interpolate(local, [0, 0.18], [10, 0], {extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 100, right: 200, top: ZONE.capTop, height: 160, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 60, opacity: o, transform: `translateY(${y}px)`}}>
      <div style={{textAlign: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 48, lineHeight: 1.22,
        textShadow: '0 2px 10px rgba(0,0,0,.85), 0 0 3px rgba(0,0,0,.95)'}}>
        {g.words.map((w, i) => {
          const spoken = t >= w.start - 0.03;
          const key = KEY.test(w.text);
          return <span key={i} style={{color: key ? GOLD : '#fff', opacity: spoken ? 1 : 0.62}}>{w.text}{' '}</span>;
        })}
      </div>
    </div>
  );
};

export const Vid = ({children}) => children;
