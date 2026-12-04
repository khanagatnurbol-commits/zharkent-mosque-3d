import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Box, H, W, interp, makeCamera, overlap, project} from './geo';
import {BANNERS, CARDS, KM, LABELS, PINS, STATS, TOTAL_KM_CLAIMED, YEAR} from './timeline';
import subsData from '../public/subs.json';
import usa from '../public/usa.json';

export const GOLD = '#ffc93c';
export const RED = '#ff3b30';
const FONT = 'Montserrat, sans-serif';
const ROUTE_TOTAL = 34326;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const fadeIO = (t: number, a: number, b: number, f = 0.3) => clamp(Math.min((t - a) / f, (b - t) / f));
const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const useT = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return f / fps;
};

// ------------ Safe-area boxes (used for collision avoidance) ------------
export const LOGO_BOX: Box = {x: 420, y: 226, w: 240, h: 76};
export const YEAR_BOX: Box = {x: 60, y: 326, w: 270, h: 96};
export const KM_BOX: Box = {x: 650, y: 326, w: 270, h: 96};
export const SUB_BOX: Box = {x: 60, y: 1296, w: 860, h: 196};
export const LEGEND_BOX: Box = {x: 60, y: 1234, w: 860, h: 44};
export const cardBox = (c: (typeof CARDS)[number]): Box => ({x: c.side === 'left' ? 60 : 400, y: c.y ?? 456, w: 520, h: 210});
export const STATS_BOX: Box = {x: 60, y: 1060, w: 860, h: 160};
export const BANNER_BOX: Box = {x: 60, y: 1070, w: 860, h: 140};

export const reservedBoxes = (t: number): Box[] => {
  const b: Box[] = [LOGO_BOX];
  if (t > 11.2 && t < 69.6) b.push(YEAR_BOX, KM_BOX, LEGEND_BOX);
  b.push(SUB_BOX);
  for (const c of CARDS) if (t > c.t0 - 0.1 && t < c.t1 + 0.1) b.push(cardBox(c));
  for (const s of STATS) if (t > s.t0 && t < s.t1) b.push(STATS_BOX);
  for (const s of BANNERS) if (t > s.t0 && t < s.t1) b.push(BANNER_BOX);
  if (t > 54.9 && t < 56.9) b.push({x: 60, y: 456, w: 860, h: 220});
  if (t > 47.8 && t < 50.6) b.push({x: 240, y: 520, w: 600, h: 300});
  if (t > 50.6 && t < 53.0) b.push({x: 60, y: 456, w: 860, h: 470});
  return b;
};

// ------------ Logo ------------
export const Logo: React.FC = () => (
  <Img src={staticFile('logo.png')} style={{position: 'absolute', left: LOGO_BOX.x, top: LOGO_BOX.y, width: LOGO_BOX.w, height: LOGO_BOX.h, objectFit: 'contain', filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.7))'}} />
);

// ------------ HUD: year + km ------------
const hudStyle: React.CSSProperties = {
  position: 'absolute', background: 'rgba(6,12,24,0.62)', border: '1px solid rgba(255,255,255,0.18)', borderRadius: 18,
  backdropFilter: 'blur(8px)', fontFamily: FONT, color: 'white', padding: '10px 18px', boxSizing: 'border-box',
};
export const Hud: React.FC = () => {
  const t = useT();
  const o = fadeIO(t, 11.3, 69.55, 0.4);
  if (o <= 0) return null;
  const y = interp(YEAR, t, false);
  const km = interp(KM, t, false) * (TOTAL_KM_CLAIMED / ROUTE_TOTAL);
  const moving = Math.abs(interp(KM, t + 0.1, false) - interp(KM, t, false)) > 0.5;
  return (
    <div style={{opacity: o}}>
      <div style={{...hudStyle, left: YEAR_BOX.x, top: YEAR_BOX.y, width: YEAR_BOX.w, height: YEAR_BOX.h}}>
        <div style={{fontSize: 18, letterSpacing: 3, opacity: 0.75, fontWeight: 700}}>ЖЫЛ</div>
        <div style={{fontSize: 48, fontWeight: 900, color: GOLD, lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>{Math.floor(y)}</div>
      </div>
      <div style={{...hudStyle, left: KM_BOX.x, top: KM_BOX.y, width: KM_BOX.w, height: KM_BOX.h, textAlign: 'right'}}>
        <div style={{fontSize: 18, letterSpacing: 3, opacity: 0.75, fontWeight: 700}}>ШАҚЫРЫМ {moving ? '▲' : '■'}</div>
        <div style={{fontSize: 44, fontWeight: 900, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums'}}>≈{fmt(Math.round(km / 10) * 10)}</div>
      </div>
    </div>
  );
};

// ------------ Legend ------------
export const Legend: React.FC = () => {
  const t = useT();
  const o = fadeIO(t, 11.6, 69.55, 0.4) || fadeIO(t, 76.2, 81.3, 0.4);
  if (o <= 0) return null;
  const item = (c: string, s: string, dash = false) => (
    <span style={{display: 'inline-flex', alignItems: 'center', gap: 8, marginRight: 20}}>
      <span style={{width: 30, height: 0, borderTop: `5px ${dash ? 'dashed' : 'solid'} ${c}`}} />
      {s}
    </span>
  );
  return (
    <div style={{position: 'absolute', left: LEGEND_BOX.x, top: LEGEND_BOX.y, width: LEGEND_BOX.w, height: LEGEND_BOX.h, opacity: o * 0.92, fontFamily: FONT, fontSize: 20, fontWeight: 600, color: 'rgba(255,255,255,0.85)', display: 'flex', alignItems: 'center', textShadow: '0 1px 4px #000'}}>
      {item(RED, 'құрлық')}
      {item('#22d3ee', 'жүзу')}
      {item('#bfe6ff', 'мұз')}
      <span style={{opacity: 0.7}}>· жуықталған бағыт</span>
    </div>
  );
};

// ------------ Map labels & pins with collision avoidance ------------
export const MapLabels: React.FC = () => {
  const t = useT();
  const cam = React.useMemo(() => makeCamera(t), [t]);
  const reserved = reservedBoxes(t);
  const placed: Box[] = [];
  const out: React.ReactNode[] = [];
  const active = LABELS.filter((l) => t > l.t0 && t < l.t1).sort((a, b) => (b.prio ?? 1) - (a.prio ?? 1));
  for (const l of active) {
    const p = project(cam, l.lon, l.lat);
    if (!p || p.facing < 0.15) continue;
    const fs = l.kind === 'country' ? 30 : l.kind === 'city' ? 24 : 24;
    const tw = l.text.length * fs * 0.68 + (l.flag ? 46 : 0) + (l.kind === 'city' ? 22 : 0);
    const box: Box = {x: p.x - (l.kind === 'city' ? 8 : tw / 2), y: p.y - fs * 0.7, w: tw, h: fs * 1.4};
    if (box.x < 40 || box.x + box.w > W - 160 || box.y < 440 || box.y + box.h > 1230) continue;
    if (reserved.some((r) => overlap(r, box)) || placed.some((r) => overlap(r, box, 4))) continue;
    placed.push(box);
    const o = fadeIO(t, l.t0, l.t1, 0.35);
    const s = 0.85 + 0.15 * clamp((t - l.t0) / 0.35);
    const color = l.kind === 'sea' ? '#9fdcff' : l.kind === 'region' ? '#ffd88a' : 'white';
    out.push(
      <div key={l.text + l.t0} style={{position: 'absolute', left: box.x, top: box.y, height: box.h, display: 'flex', alignItems: 'center', gap: 10, opacity: o, transform: `scale(${s})`, transformOrigin: 'left center', fontFamily: FONT, fontSize: fs, fontWeight: l.kind === 'country' ? 800 : 700, letterSpacing: l.kind === 'region' || l.kind === 'sea' ? 3 : 1, fontStyle: l.kind === 'sea' ? 'italic' : 'normal', color, whiteSpace: 'nowrap', textShadow: '0 2px 8px rgba(0,0,0,0.95), 0 0 2px #000'}}>
        {l.kind === 'city' && <span style={{width: 12, height: 12, borderRadius: 6, background: 'white', border: '3px solid rgba(0,0,0,0.6)', boxSizing: 'content-box'}} />}
        {l.flag && <Img src={staticFile(`flags/${l.flag}.svg`)} style={{width: 38, height: 28, borderRadius: 4, boxShadow: '0 1px 6px rgba(0,0,0,0.7)', objectFit: 'cover'}} />}
        {l.text}
      </div>,
    );
  }
  // pins
  for (const p of PINS) {
    const dt = t - p.t;
    if (dt < 0 || dt > 2.2) continue;
    const q = project(cam, p.lon, p.lat);
    if (!q) continue;
    const r = 10 + dt * 60;
    out.push(<div key={'pin' + p.t} style={{position: 'absolute', left: q.x - r, top: q.y - r, width: r * 2, height: r * 2, borderRadius: r, border: `3px solid ${GOLD}`, opacity: clamp(1 - dt / 2.2)}} />);
  }
  return <>{out}</>;
};

// ------------ Icons ------------
const Icon: React.FC<{name?: string}> = ({name}) => {
  const s = {width: 64, height: 64, fill: 'none', stroke: GOLD, strokeWidth: 3.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  switch (name) {
    case 'bars':
      return (<svg viewBox="0 0 64 64" {...s}><rect x="8" y="10" width="48" height="44" rx="4" /><path d="M20 10v44M32 10v44M44 10v44M8 26h48" /></svg>);
    case 'heli':
      return (<svg viewBox="0 0 64 64" {...s}><path d="M8 14h48M32 14v8M14 30c0-5 6-8 14-8h8c8 0 12 6 12 12s-4 8-10 8H22c-5 0-8-5-8-12zM48 32h10M22 42v6M38 42v6M16 50h30" /></svg>);
    case 'ice':
      return (<svg viewBox="0 0 64 64" {...s}><path d="M6 40l14-8 10 4 12-10 16 6M6 52l18-6 8 4 14-6 12 4M26 20l4 6-3 6M40 14l-2 8" /></svg>);
    case 'waves':
      return (<svg viewBox="0 0 64 64" {...s}><path d="M4 26c6-6 10-6 14 0s10 6 14 0 10-6 14 0 10 6 14 0M4 40c6-6 10-6 14 0s10 6 14 0 10-6 14 0 10 6 14 0M4 54c6-6 10-6 14 0s10 6 14 0 10-6 14 0 10 6 14 0" /></svg>);
    case 'jungle':
      return (<svg viewBox="0 0 64 64" {...s}><path d="M32 58V30M32 30c-4-10-14-14-24-12 8 2 14 6 16 14M32 30c4-10 14-14 24-12-8 2-14 6-16 14M32 38c-6-6-14-6-20-2M32 38c6-6 14-6 20-2M6 58h52" /></svg>);
    case 'medal':
      return (<svg viewBox="0 0 64 64" {...s}><path d="M22 6l10 18 10-18M24 6h16" /><circle cx="32" cy="40" r="14" /><path d="M32 32l2.6 5.4 5.9.8-4.3 4.1 1 5.8L32 45.4l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" /></svg>);
    case 'boot':
      return (<svg viewBox="0 0 64 64" {...s}><path d="M18 6h16v26l18 8c4 2 6 5 6 9v5H8V40c4 0 10-2 10-8z" /><path d="M8 54h50M22 16h12M22 24h12" /></svg>);
    case 'bridge':
      return (<svg viewBox="0 0 64 64" {...s}><path d="M4 40h56M14 40V14M50 40V14M14 16c8 12 28 12 36 0M14 16c-4 8-6 16-10 24M50 16c4 8 6 16 10 24M4 52c6-4 10-4 14 0s10 4 14 0 10-4 14 0 8 4 14 0" /></svg>);
    default:
      return (<svg viewBox="0 0 64 64" {...s}><path d="M14 58V8M14 10h34l-8 10 8 10H14" /></svg>);
  }
};

// ------------ Fact cards anchored to map points ------------
export const Cards: React.FC = () => {
  const t = useT();
  const cam = React.useMemo(() => makeCamera(t), [t]);
  return (
    <>
      {CARDS.filter((c) => t > c.t0 - 0.05 && t < c.t1 + 0.05).map((c) => {
        const b = cardBox(c);
        const o = fadeIO(t, c.t0, c.t1, 0.28);
        const rise = (1 - clamp((t - c.t0) / 0.35)) * 30;
        const p = c.lon !== undefined ? project(cam, c.lon, c.lat!) : null;
        const ax = c.side === 'left' ? b.x + b.w * 0.6 : b.x + b.w * 0.4;
        const ay = b.y + b.h;
        return (
          <React.Fragment key={c.head}>
            {p && (
              <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: o}}>
                <line x1={ax} y1={ay} x2={p.x} y2={p.y} stroke={GOLD} strokeWidth={2.5} strokeDasharray={`${clamp((t - c.t0) / 0.5) * 1200} 1200`} />
                <circle cx={p.x} cy={p.y} r={9} fill={GOLD} stroke="#000" strokeWidth={2} />
                <circle cx={ax} cy={ay} r={5} fill={GOLD} />
              </svg>
            )}
            <div style={{position: 'absolute', left: b.x, top: b.y + rise, width: b.w, minHeight: b.h, boxSizing: 'border-box', opacity: o, background: 'linear-gradient(160deg, rgba(14,20,34,0.92), rgba(6,10,18,0.88))', border: '1px solid rgba(255,201,60,0.45)', borderRadius: 22, padding: '22px 26px', display: 'flex', gap: 20, fontFamily: FONT, color: 'white', boxShadow: '0 18px 50px rgba(0,0,0,0.6)'}}>
              <div style={{flex: '0 0 64px'}}><Icon name={c.icon} /></div>
              <div>
                <div style={{fontSize: 30, fontWeight: 900, color: GOLD, letterSpacing: 1, lineHeight: 1.1}}>{c.head}</div>
                <div style={{fontSize: 27, fontWeight: 600, lineHeight: 1.3, marginTop: 10, opacity: 0.95}}>{c.body}</div>
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

// ------------ Stat chips ------------
export const Stats: React.FC = () => {
  const t = useT();
  const s = STATS.find((x) => t > x.t0 && t < x.t1);
  if (!s) return null;
  const o = fadeIO(t, s.t0, s.t1, 0.3);
  return (
    <div style={{position: 'absolute', left: STATS_BOX.x, top: STATS_BOX.y, width: STATS_BOX.w, height: STATS_BOX.h, display: 'flex', gap: 18, justifyContent: 'center', opacity: o}}>
      {s.items.map((it) => {
        const k = clamp((t - it.t) / 0.3);
        if (k <= 0) return <div key={it.big} style={{flex: 1}} />;
        return (
          <div key={it.big} style={{flex: 1, background: 'rgba(6,12,24,0.72)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.7 + 0.3 * k})`, opacity: k, fontFamily: FONT}}>
            <div style={{fontSize: it.big.length > 5 ? 46 : 64, fontWeight: 900, color: GOLD, lineHeight: 1}}>{it.big}</div>
            <div style={{fontSize: it.small.length > 14 ? 15 : 20, fontWeight: 800, letterSpacing: 2, color: 'white', marginTop: 8, textAlign: 'center'}}>{it.small}</div>
          </div>
        );
      })}
    </div>
  );
};

// ------------ Alert banners ------------
export const Banners: React.FC = () => {
  const t = useT();
  return (
    <>
      {BANNERS.filter((b) => t > b.t0 && t < b.t1).map((b) => {
        const o = fadeIO(t, b.t0, b.t1, 0.25);
        const k = clamp((t - b.t0) / 0.25);
        return (
          <div key={b.text} style={{position: 'absolute', left: BANNER_BOX.x, top: BANNER_BOX.y, width: BANNER_BOX.w, height: BANNER_BOX.h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: o, transform: `scale(${1.15 - 0.15 * k})`, fontFamily: FONT}}>
            <div style={{background: b.color, color: 'white', fontWeight: 900, fontSize: 44, padding: '12px 28px', borderRadius: 12, letterSpacing: 1, boxShadow: '0 10px 40px rgba(0,0,0,0.6)', whiteSpace: 'nowrap'}}>{b.text}</div>
            {b.sub && <div style={{marginTop: 10, color: 'white', fontWeight: 700, fontSize: 26, textShadow: '0 2px 8px #000'}}>{b.sub}</div>}
          </div>
        );
      })}
    </>
  );
};

// ------------ Calendar (years pass, route frozen) & US protest-walk inset ------------
export const Calendar: React.FC = () => {
  const t = useT();
  const o = fadeIO(t, 47.9, 50.6, 0.3);
  if (o <= 0) return null;
  const y = Math.floor(interp(YEAR, t, false));
  const flip = (t * 7) % 1;
  return (
    <div style={{position: 'absolute', left: 340, top: 530, width: 400, height: 280, opacity: o, fontFamily: FONT}}>
      <div style={{position: 'absolute', inset: 0, background: '#f4efe6', borderRadius: 18, boxShadow: '0 20px 60px rgba(0,0,0,0.7)', overflow: 'hidden'}}>
        <div style={{height: 64, background: RED, color: 'white', fontWeight: 900, fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', letterSpacing: 4}}>КҮНТІЗБЕ</div>
        <div style={{fontSize: 130, fontWeight: 900, color: '#111', textAlign: 'center', lineHeight: '200px', transform: `rotateX(${flip * 60}deg)`, transformOrigin: 'top'}}>{y}</div>
      </div>
    </div>
  );
};

export const UsInset: React.FC = () => {
  const t = useT();
  const o = fadeIO(t, 50.7, 53.0, 0.3);
  if (o <= 0) return null;
  const k = clamp((t - 51.0) / 1.4);
  const [x1, y1] = usa.la, [x2, y2] = usa.dc;
  return (
    <div style={{position: 'absolute', left: 60, top: 456, width: 860, height: 470, opacity: o, background: 'rgba(8,14,26,0.92)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 22, fontFamily: FONT, color: 'white', padding: '20px 26px', boxSizing: 'border-box'}}>
      <div style={{fontSize: 28, fontWeight: 900, color: GOLD}}>2013 | АҚШ · НАРАЗЫЛЫҚ ЖОРЫҒЫ</div>
      <div style={{fontSize: 23, fontWeight: 600, marginTop: 6, opacity: 0.9}}>Ресейге кіру тыйымына қарсы: Лос-Анджелес → Вашингтон, ≈4 800 км</div>
      <svg width={560} height={300} viewBox={`0 0 ${usa.w} ${usa.h}`} style={{position: 'absolute', left: 150, top: 120}}>
        <path d={usa.path} fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.55)" strokeWidth={1.5} />
        <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * k} y2={y1 + (y2 - y1) * k} stroke={RED} strokeWidth={5} strokeDasharray="10 7" />
        <circle cx={x1} cy={y1} r={7} fill={GOLD} />
        <circle cx={x2} cy={y2} r={7} fill={k > 0.98 ? GOLD : 'transparent'} stroke={GOLD} strokeWidth={2} />
      </svg>
      <div style={{position: 'absolute', left: 26, bottom: 18, fontSize: 21, fontWeight: 700, color: '#ffd88a'}}>Бөлек жорық — негізгі маршрут қашықтығына қосылмайды</div>
    </div>
  );
};

// ------------ Subtitles ------------
type Sub = {s: number; e: number; words: {w: string; s: number; g: boolean}[]};
export const Subtitles: React.FC = () => {
  const t = useT();
  const sub = (subsData.subs as Sub[]).find((x) => t >= x.s && t < x.e);
  if (!sub) return null;
  const o = fadeIO(t, sub.s - 0.05, sub.e, 0.12);
  return (
    <div style={{position: 'absolute', left: SUB_BOX.x, top: SUB_BOX.y, width: SUB_BOX.w, height: SUB_BOX.h, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: o}}>
      <div style={{background: 'rgba(0,0,0,0.5)', borderRadius: 18, padding: '14px 24px', maxWidth: SUB_BOX.w, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: sub.words.reduce((a, w) => a + w.w.length + 1, 0) > 34 ? 42 : 48, lineHeight: 1.22, color: 'white', textShadow: '0 2px 10px rgba(0,0,0,0.9)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'}}>
        {sub.words.map((w, i) => {
          const on = t >= w.s - 0.03;
          return (
            <span key={i} style={{color: w.g ? GOLD : 'white', opacity: on ? 1 : 0.45}}>
              {w.w}{i < sub.words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ------------ Vignette / grade ------------
export const Grade: React.FC = () => (
  <>
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.55) 100%)'}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 460, background: 'linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0))'}} />
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 760, background: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.6))'}} />
  </>
);

export {fadeIO, clamp, useT, FONT, fmt, interpolate};

// ------------ Kazakhstan: big flag + name ------------
export const KzBanner: React.FC = () => {
  const t = useT();
  const o = fadeIO(t, 55.0, 56.8, 0.3);
  if (o <= 0) return null;
  const k = clamp((t - 55.0) / 0.4);
  return (
    <div style={{position: 'absolute', left: 60, top: 466, width: 860, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, opacity: o, transform: `scale(${0.85 + 0.15 * k})`}}>
      <Img src={staticFile('flags/kz.svg')} style={{width: 200, height: 150, borderRadius: 10, boxShadow: '0 10px 40px rgba(0,0,0,0.7)', objectFit: 'cover'}} />
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 84, color: 'white', textShadow: '0 4px 18px rgba(0,0,0,0.9)', letterSpacing: 2}}>ҚАЗАҚСТАН</div>
    </div>
  );
};
