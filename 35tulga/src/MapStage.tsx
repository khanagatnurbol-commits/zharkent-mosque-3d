import React from 'react';
import {AbsoluteFill} from 'remotion';
import mapData from '../assets/maps/regions_video.json';
import {C, clamp} from './theme';
import {Cam, project} from './camera';

// 3D карта: облыс шекаралары (geokz 2024), көлбеу жазықтық + қалыңдық.
// Көлбеулік CSS 3D арқылы ЕМЕС, әр төбе project() арқылы JS-те есептеледі:
// CSS perspective/rotateX қабаттарын Chrome әр кадрда әртүрлі растрлап, сурет «жыбырлайтын».
type Poly = number[][]; // [[x,y,x,y,...], ...] — әр M...Z бір сақина
const parse = (d: string): Poly => {
  const rings: Poly = [];
  let cur: number[] = [];
  const re = /([MLZ])\s*([-\d.]+)?[\s,]*([-\d.]+)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    if (m[1] === 'M') { if (cur.length) rings.push(cur); cur = [+m[2], +m[3]]; }
    else if (m[1] === 'L') cur.push(+m[2], +m[3]);
    else if (m[1] === 'Z') { if (cur.length) rings.push(cur); cur = []; }
  }
  if (cur.length) rings.push(cur);
  return rings;
};
const OUTLINE = parse(mapData.outline);
const REGIONS = mapData.regions.map((r: any) => ({pcode: r.pcode, poly: parse(r.path)}));

const toD = (poly: Poly, cam: Cam, dy = 0) => {
  let s = '';
  for (const ring of poly) {
    for (let i = 0; i < ring.length; i += 2) {
      const q = project(ring[i], ring[i + 1] + dy, cam);
      s += (i === 0 ? 'M' : 'L') + q.x.toFixed(2) + ' ' + q.y.toFixed(2);
    }
    s += 'Z';
  }
  return s;
};

export const MapStage: React.FC<{cam: Cam; active?: string | null; activeK?: number; opacity?: number; t: number}> = ({cam, active, activeK = 0, opacity = 1, t}) => {
  const layers = 7;
  const outline = toD(OUTLINE, cam);
  const act = active ? REGIONS.find((r) => r.pcode === active) : null;
  const actD = act ? toD(act.poly, cam) : '';
  return (
    <AbsoluteFill style={{opacity}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <linearGradient id="land" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor="#1a4d9e" />
            <stop offset="1" stopColor="#0c2b62" />
          </linearGradient>
          <linearGradient id="goldfill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe08a" />
            <stop offset="0.5" stopColor="#f2b829" />
            <stop offset="1" stopColor="#b07a10" />
          </linearGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={2.2 * Math.sqrt(cam.s)} result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="oglow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={6} /></filter>
        </defs>
        {/* қалыңдық (бүйір қабырға) */}
        {Array.from({length: layers}).map((_, i) => (
          <path key={i} d={toD(OUTLINE, cam, (layers - i) * 0.9 * (1.62 / cam.s) ** 0.35)} fill={i === layers - 1 ? '#020a1c' : '#06204d'} opacity={0.9} />
        ))}
        {/* сыртқы жарқыл */}
        <path d={outline} fill="none" stroke={C.sky} strokeOpacity={0.35} strokeWidth={9} filter="url(#oglow)" />
        {REGIONS.map((r) => (
          <path key={r.pcode} d={toD(r.poly, cam)} fill="url(#land)" stroke="#7fc9ff" strokeOpacity={0.55} strokeWidth={1.1} strokeLinejoin="round" />
        ))}
        <path d={outline} fill="none" stroke="#bfe8ff" strokeWidth={2.4} strokeLinejoin="round" />
        {act && (
          <g opacity={clamp(activeK)}>
            <path d={actD} fill="url(#goldfill)" fillOpacity={0.42 + 0.08 * Math.sin(t * 3)} />
            <path d={actD} fill="none" stroke={C.gold2} strokeWidth={3.2} strokeLinejoin="round" filter="url(#glow)" />
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
