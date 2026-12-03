import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame, Easing} from 'remotion';
import {drawEarth, useGeo, useTextures} from './geo';
import {kzProjection, MapView, Stars} from './MapView';
import {WavingFlag} from './Gfx';
import {C, FONT} from './theme';
import {PHOTOS} from './photos';
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const GlobeZoom: React.FC<{end: number}> = ({end}) => {
  const f = useCurrentFrame();
  const geo = useGeo();
  const tex = useTextures();
  const cv = useRef<HTMLCanvasElement>(null);
  const target = useMemo(() => (geo ? kzProjection(geo.kaz) : null), [geo]);
  const e = Easing.inOut(Easing.cubic)(Math.min(1, f / end));
  const ez = Easing.in(Easing.quad)(Math.min(1, f / end));
  useLayoutEffect(() => {
    if (!tex || !target || !cv.current) return;
    const lon = interpolate(e, [0, 1], [-25, 67]);
    const lat = interpolate(e, [0, 1], [18, 48]);
    const R = interpolate(ez, [0, 1], [400, target.scale()]);
    const tx = interpolate(e, [0, 1], [540, target.translate()[0]]);
    const ty = interpolate(e, [0, 1], [1060, target.translate()[1]]);
    drawEarth(cv.current.getContext('2d')!, 1080, 1920, tex, lon, lat, R, tx, ty, {shade: true, grade: 0.3, dim: interpolate(e, [0.7, 1], [1, 0.75], cl)});
  }, [f, tex, target, e, ez]);
  const R = target ? interpolate(ez, [0, 1], [400, target.scale()]) : 400;
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 55%, #0b2150 0%, #020611 70%)`}}>
      <Stars />
      <div style={{position: 'absolute', left: 540 - R - 40, top: 1060 - R - 40, width: 2 * R + 80, height: 2 * R + 80, borderRadius: '50%', boxShadow: '0 0 90px 30px rgba(70,160,255,0.35)', opacity: interpolate(f, [end * 0.6, end], [1, 0], cl)}} />
      <canvas ref={cv} width={1080} height={1920} style={{position: 'absolute', inset: 0}} />
    </AbsoluteFill>
  );
};
export const Intro: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const G = 150;
  const mapOp = interpolate(f, [G - 12, G + 4], [0, 1], cl);
  const t1 = interpolate(f, [18, 34], [0, 1], {...cl, easing: Easing.out(Easing.back(1.4))});
  const yr = Math.round(interpolate(f, [34, 100], [1991, 2026], {...cl, easing: Easing.inOut(Easing.quad)}));
  const t2 = interpolate(f, [100, 116], [0, 1], {...cl, easing: Easing.out(Easing.cubic)});
  const flagOp = interpolate(f, [G + 30, G + 46], [0, 1], cl);
  return (
    <AbsoluteFill>
      <GlobeZoom end={G} />
      <AbsoluteFill style={{opacity: mapOp}}>
        <Sequence from={G - 12} layout="none"><MapView shot={{kind: 'map', view: 'kz'}} dur={dur - G + 12} /></Sequence>
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 540 - 140, top: 880, opacity: flagOp, transform: `scale(${0.7 + 0.3 * flagOp})`}}>
        <div style={{position: 'absolute', left: -8, top: 20, width: 7, height: 240, background: '#d9c07a', borderRadius: 4}} />
        <WavingFlag w={280} x={0} y={0} amp={0.6} />
      </div>
      <div style={{position: 'absolute', top: 400, width: 1080, textAlign: 'center', fontFamily: FONT, color: '#fff', opacity: t1, transform: `scale(${t1})`}}>
        <div style={{fontWeight: 900, fontSize: 120, letterSpacing: 2, textShadow: '0 0 40px rgba(31,182,232,0.6)'}}>
          1991 <span style={{color: C.gold}}>→</span> <span style={{color: C.gold}}>{yr}</span>
        </div>
      </div>
      <div style={{position: 'absolute', top: 560, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 56, color: C.gold2, opacity: t2, transform: `translateY(${(1 - t2) * 30}px)`, textShadow: '0 4px 24px rgba(0,0,0,0.9)', lineHeight: 1.2}}>
        35 ЖЫЛ.<br />35 ТАРИХИ ОҚИҒА.
      </div>
    </AbsoluteFill>
  );
};
const MONT = ['out1', 'out2', 'e26', 'out3', 'out4'];
export const Outro: React.FC<{dur: number; amanatAt: number}> = ({dur, amanatAt}) => {
  const f = useCurrentFrame();
  const ids = MONT.filter((k) => PHOTOS[k]);
  const seg = Math.max(1, Math.floor((amanatAt - 10) / Math.max(1, ids.length)));
  const i = Math.min(ids.length - 1, Math.floor(f / seg));
  const local = f - i * seg;
  const flagPhase = f >= amanatAt - 10;
  const a = (s: number) => interpolate(f, [s, s + 14], [0, 1], {...cl, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{background: C.navy}}>
      {!flagPhase && ids[i] && (
        <AbsoluteFill style={{opacity: interpolate(local, [0, 6], [0.3, 1], cl)}}>
          <Img src={staticFile('photos/' + PHOTOS[ids[i]].file)} style={{width: 1080, height: 1920, objectFit: 'cover', transform: `scale(${1.05 + local / seg * 0.12})`}} />
          <div style={{position: 'absolute', bottom: 430, right: 40, fontFamily: FONT, fontSize: 18, color: 'rgba(255,255,255,0.7)'}}>Фото: {PHOTOS[ids[i]].credit}</div>
        </AbsoluteFill>
      )}
      {flagPhase && <FlagBg f={f - amanatAt + 10} />}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(6,18,43,0.85) 0%, rgba(6,18,43,0.2) 45%, rgba(6,18,43,0.75) 100%)'}} />
      <GoldTitles a1={a(0)} a2={a(30)} a3={a(amanatAt)} />
    </AbsoluteFill>
  );
};
const FlagBg: React.FC<{f: number}> = ({f}) => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 50% 60%, #12346f, ${C.navy})`}}>
    <div style={{position: 'absolute', left: 64, top: 860, width: 16, height: 640, background: 'linear-gradient(90deg,#8a7440,#f2d98e,#8a7440)', borderRadius: 8}} />
    <div style={{opacity: interpolate(f, [0, 10], [0, 1], cl)}}><WavingFlag w={920} x={78} y={840} amp={1.2} /></div>
  </AbsoluteFill>
);
export const GoldTitles: React.FC<{a1: number; a2: number; a3: number; small?: boolean}> = ({a1, a2, a3}) => (
  <div style={{position: 'absolute', top: 400, width: 1080, textAlign: 'center', fontFamily: FONT, color: C.gold, textShadow: '0 4px 30px rgba(0,0,0,0.9), 0 0 30px rgba(232,192,96,0.35)'}}>
    <div style={{fontWeight: 900, fontSize: 68, lineHeight: 1.1, opacity: a1, transform: `scale(${0.85 + 0.15 * a1})`}}>ТӘУЕЛСІЗДІККЕ<br />35 ЖЫЛ</div>
    <div style={{fontWeight: 800, fontSize: 58, marginTop: 14, color: '#fff', opacity: a2}}>1991–2026</div>
    <div style={{fontWeight: 900, fontSize: 46, marginTop: 22, lineHeight: 1.2, opacity: a3, transform: `translateY(${(1 - a3) * 20}px)`, padding: '0 140px'}}>ТӘУЕЛСІЗДІК –<br />ҰРПАҚҚА АМАНАТ</div>
  </div>
);
const Icon: React.FC<{d: React.ReactNode; label: string; op: number}> = ({d, label, op}) => (
  <div style={{textAlign: 'center', opacity: op, transform: `translateY(${(1 - op) * 20}px)`}}>
    <div style={{width: 110, height: 110, borderRadius: 55, background: 'rgba(6,18,43,0.85)', border: `3px solid ${C.gold}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto'}}>
      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">{d}</svg>
    </div>
    <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 26, color: '#fff', marginTop: 10}}>{label}</div>
  </div>
);
export const CTA: React.FC<{dur: number; marks: number[]}> = ({marks}) => {
  const f = useCurrentFrame();
  const a = (s: number) => interpolate(f, [s, s + 12], [0, 1], {...cl, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{background: C.navy}}>
      <FlagBg f={20 + f} />
      <AbsoluteFill style={{background: 'rgba(6,18,43,0.72)'}} />
      <GoldTitles a1={1} a2={1} a3={1} />
      <div style={{position: 'absolute', top: 960, width: 1080, textAlign: 'center', opacity: a(4)}}>
        <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 64, color: '#fff', background: 'linear-gradient(90deg,#0a6fa8,#1fb6e8)', padding: '14px 40px', borderRadius: 60, boxShadow: '0 10px 40px rgba(31,182,232,0.45)'}}>@qanagat_nurbol</span>
      </div>
      <div style={{position: 'absolute', top: 1110, left: 260, width: 560, display: 'flex', justifyContent: 'space-between'}}>
        <Icon op={a(marks[0])} label="Бөлісу" d={<><path d="M4 12v7h16v-7" /><path d="M12 3v12M7 8l5-5 5 5" /></>} />
        <Icon op={a(marks[1])} label="Пікір" d={<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />} />
      </div>
    </AbsoluteFill>
  );
};
