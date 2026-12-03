import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import {C, FONT} from './theme';
import subs from '../public/subs.json';
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const Logo: React.FC = () => (
  <div style={{position: 'absolute', top: 175, left: 540 - 240, width: 480, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: 'drop-shadow(0 4px 14px rgba(0,0,0,0.6))'}}>
    <Img src={staticFile('logo.png')} style={{maxWidth: 480, maxHeight: 110, objectFit: 'contain'}} />
  </div>
);
export const X0 = 130, X1 = 950;
export const yearX = (y: number) => X0 + ((y - 1991) / 35) * (X1 - X0);
export const Timeline: React.FC<{year: number; years: number[]; op: number}> = ({year, years, op}) => {
  const x = yearX(year);
  return (
    <div style={{position: 'absolute', top: 300, left: 0, width: 1080, height: 60, opacity: op}}>
      <svg width={1080} height={60} style={{position: 'absolute'}}>
        <line x1={X0} x2={X1} y1={30} y2={30} stroke="rgba(232,192,96,0.35)" strokeWidth={2} />
        <line x1={X0} x2={x} y1={30} y2={30} stroke={C.gold} strokeWidth={3} />
        {years.map((y, i) => <circle key={i} cx={yearX(y)} cy={30} r={3.2} fill={y <= year + 0.01 ? C.gold : 'rgba(232,192,96,0.4)'} />)}
        <circle cx={x} cy={30} r={9} fill={C.gold2} stroke="#fff" strokeWidth={2} />
        <text x={X0 - 12} y={38} fill="rgba(255,255,255,0.85)" fontFamily={FONT} fontWeight={700} fontSize={22} textAnchor="end">1991</text>
        <text x={X1 + 12} y={38} fill="rgba(255,255,255,0.85)" fontFamily={FONT} fontWeight={700} fontSize={22}>2026</text>
      </svg>
    </div>
  );
};
export const Header: React.FC<{n: number; date: string; title: string; local: number; somber?: boolean}> = ({n, date, title, local, somber}) => {
  const a = interpolate(local, [0, 9], [0, 1], {...cl, easing: Easing.out(Easing.cubic)});
  const b = interpolate(local, [3, 13], [0, 1], {...cl, easing: Easing.out(Easing.cubic)});
  const acc = somber ? '#d5dae4' : C.gold;
  return (
    <div style={{position: 'absolute', top: 375, left: 160, width: 760, textAlign: 'center', fontFamily: FONT}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, opacity: a, transform: `translateY(${(1 - a) * -20}px)`}}>
        <div style={{fontWeight: 900, fontSize: 64, color: acc, lineHeight: 1}}>{String(n).padStart(2, '0')}<span style={{fontSize: 34, color: 'rgba(255,255,255,0.8)'}}>/35</span></div>
        <div style={{fontWeight: 700, fontSize: 32, color: '#fff', background: somber ? 'rgba(80,90,110,0.9)' : 'rgba(0,140,200,0.9)', padding: '6px 18px', borderRadius: 10}}>{date}</div>
      </div>
      <div style={{marginTop: 16, fontWeight: 800, fontSize: title.length > 34 ? 42 : 48, lineHeight: 1.15, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,0.85)', opacity: b, transform: `translateY(${(1 - b) * 24}px)`}}>{title}</div>
    </div>
  );
};
type Cue = {s: number; e: number; w: {t: string; s: number; e: number}[]; br: number};
export const Subtitles: React.FC<{t: number}> = ({t}) => {
  const cues = subs as Cue[];
  const c = cues.find((q, i) => t >= q.s - 0.05 && t < (cues[i + 1] ? Math.min(cues[i + 1].s - 0.05, q.e + 0.6) : q.e + 0.6));
  if (!c) return null;
  const op = interpolate(t, [c.s - 0.05, c.s + 0.12], [0, 1], cl);
  const line = (ws: Cue['w']) => ws.map((w, i) => (
    <span key={i} style={{color: t >= w.s ? '#fff' : 'rgba(255,255,255,0.55)', transition: 'none'}}>{w.t}{i < ws.length - 1 ? ' ' : ''}</span>
  ));
  return (
    <div style={{position: 'absolute', top: 1365, left: 120, width: 840, textAlign: 'center', opacity: op}}>
      <div style={{display: 'inline-block', background: 'rgba(6,18,43,0.78)', borderRadius: 16, padding: '12px 24px', borderBottom: `3px solid ${C.gold}`, fontFamily: FONT, fontWeight: 700, fontSize: 44, lineHeight: 1.25}}>
        <div>{line(c.w.slice(0, c.br))}</div>
        {c.br < c.w.length && <div>{line(c.w.slice(c.br))}</div>}
      </div>
    </div>
  );
};
export const Vignette: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.5) 100%)'}} />
);
export const TopShade: React.FC = () => (
  <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 700, background: 'linear-gradient(180deg, rgba(6,18,43,0.85) 0%, rgba(6,18,43,0.55) 60%, transparent 100%)'}} />
);
