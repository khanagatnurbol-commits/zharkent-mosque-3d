import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {C, FONT_BODY, FONT_HEAD, SAFE} from './theme';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = Easing.bezier(0.45, 0, 0.2, 1);
export const lerp = (f: number, a: number, b: number, from: number, to: number, e: (t: number) => number = ease): number =>
  a > b ? lerp(f, b, a, to, from, (t) => 1 - e(1 - t)) : a === b ? (f < a ? from : to) : interpolate(f, [a, b], [from, to], {...clamp, easing: e});

export const useIn = (start: number, dur = 18) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - start, fps, config: {damping: 200}, durationInFrames: dur});
};

/** Small source badge: "Шынайы спутниктік сурет" / "3D реконструкция" etc. */
export const Tag: React.FC<{text: string; sub?: string; kind?: 'real' | 'recon' | 'info'; start?: number; end?: number}> = ({
  text, sub, kind = 'real', start = 0, end = 99999,
}) => {
  const f = useCurrentFrame();
  const o = Math.min(lerp(f, start, start + 12, 0, 1), lerp(f, end - 10, end, 1, 0));
  const dot = kind === 'real' ? '#4CE08A' : kind === 'recon' ? C.gold : C.blue;
  return (
    <div style={{position: 'absolute', left: SAFE.left, top: SAFE.top - 40, opacity: o, transform: `translateY(${(1 - o) * -10}px)`}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 14, padding: '12px 20px', borderRadius: 10,
        background: 'rgba(5,10,20,0.66)', border: `1.5px solid ${dot}88`, backdropFilter: 'blur(6px)'}}>
        <div style={{width: 14, height: 14, borderRadius: 7, background: dot, boxShadow: `0 0 12px ${dot}`}} />
        <div style={{fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 27, letterSpacing: 1.5, color: C.white}}>{text}</div>
      </div>
      {sub && <div style={{fontFamily: FONT_BODY, fontWeight: 500, fontSize: 23, color: 'rgba(255,255,255,0.82)', marginTop: 8, marginLeft: 4,
        textShadow: '0 2px 8px rgba(0,0,0,0.9)'}}>{sub}</div>}
    </div>
  );
};

export const Vignette: React.FC<{strength?: number}> = ({strength = 0.55}) => (
  <AbsoluteFill style={{pointerEvents: 'none', background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${strength}) 100%)`}} />
);

/** Top/bottom gradient so text stays legible on bright imagery. */
export const Scrims: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.6) 100%)'}} />
);

export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: 0.07, mixBlendMode: 'overlay'}}>
      <svg width="1080" height="1920">
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 30} /></filter>
        <rect width="1080" height="1920" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};

export const Heading: React.FC<{title: string; kicker?: string; start: number; end?: number; y?: number; size?: number}> = ({
  title, kicker, start, end = 99999, y = 330, size = 66,
}) => {
  const f = useCurrentFrame();
  const p = useIn(start, 22);
  const o = Math.min(p, lerp(f, end - 10, end, 1, 0));
  return (
    <div style={{position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: y, opacity: o}}>
      {kicker && <div style={{fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 26, letterSpacing: 6, color: C.gold, marginBottom: 10,
        transform: `translateX(${(1 - p) * -30}px)`, textShadow: '0 2px 12px rgba(0,0,0,0.9)'}}>{kicker}</div>}
      <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: size, lineHeight: 1.04, color: C.white,
        transform: `translateY(${(1 - p) * 26}px)`, textShadow: '0 4px 24px rgba(0,0,0,0.85)'}}>{title}</div>
      <div style={{height: 5, width: 160 * p, background: C.gold, marginTop: 18, borderRadius: 3}} />
    </div>
  );
};

/** Animated stat: big gold number + caption. */
export const Stat: React.FC<{value: number; decimals?: number; unit?: string; label: string; start: number; end?: number; x?: number; y: number; size?: number; prefix?: string}> = ({
  value, decimals = 0, unit = '', label, start, end = 99999, x = SAFE.left, y, size = 78, prefix = '',
}) => {
  const f = useCurrentFrame();
  const p = useIn(start, 20);
  const o = Math.min(p, lerp(f, end - 10, end, 1, 0));
  const v = lerp(f, start, start + 26, 0, value, Easing.out(Easing.cubic));
  const txt = v.toFixed(decimals).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: o, transform: `translateX(${(1 - p) * -40}px)`}}>
      <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: size, color: C.gold, lineHeight: 1, textShadow: '0 3px 18px rgba(0,0,0,0.9)'}}>
        {prefix}{txt}<span style={{fontSize: size * 0.5, marginLeft: 8}}>{unit}</span>
      </div>
      <div style={{fontFamily: FONT_BODY, fontWeight: 700, fontSize: 28, color: C.white, marginTop: 4, textShadow: '0 2px 10px rgba(0,0,0,0.95)'}}>{label}</div>
    </div>
  );
};

export const Fade: React.FC<{from: number; to: number; inDur?: number; outDur?: number; children: React.ReactNode}> = ({from, to, inDur = 12, outDur = 12, children}) => {
  const f = useCurrentFrame();
  const o = Math.min(lerp(f, from, from + inDur, 0, 1), lerp(f, to - outDur, to, 1, 0));
  if (f < from - 1 || f > to + 1) return null;
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};
