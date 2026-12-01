import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import geo from '../../data/geo.json';
import sat from '../../data/sat.json';
import {rings} from '../lib/three-utils';
import {C, FONT_BODY, FONT_HEAD, SAFE} from '../lib/theme';
import {lerp, useIn} from '../lib/ui';

// Five featured geoglyphs (coordinates: see sources.md)
export const SITES = [
  {k: 'ushtogay', name: 'Үштоғай шаршысы', lat: 50.832933, lon: 65.326276, dx: -1, dy: -1},
  {k: 'triradial', name: 'Үш сәулелі таңба', lat: 50.102778, lon: 65.360833, dx: -1, dy: 1},
  {k: 'bigcross', name: 'Үлкен Ашутас айқышы', lat: 50.227727, lon: 66.291979, dx: 1, dy: 1},
  {k: 'smallcross', name: 'Кіші Ашутас айқышы', lat: 50.2277, lon: 66.278, dx: 1, dy: 1},
  {k: 'ring', name: 'Бестам шеңбері', lat: 50.368283, lon: 66.150156, dx: 1, dy: -1},
];

type V = {lat: number; lon: number; ppd: number}; // pixels per degree latitude

export const MapKZ: React.FC<{start: number}> = ({start}) => {
  const f = useCurrentFrame() - start;
  // camera: whole Kazakhstan -> Kostanay -> Turgai area
  const zoom = lerp(f, 40, 105, 0, 1);
  const v: V = {
    lat: lerp(zoom, 0, 1, 48.3, 50.42, (x) => x),
    lon: lerp(zoom, 0, 1, 66.8, 65.78, (x) => x),
    ppd: 22 * Math.pow(330 / 22, zoom),
  };
  const k = Math.cos((50 * Math.PI) / 180);
  const P = (lat: number, lon: number) => ({x: 540 + (lon - v.lon) * k * v.ppd, y: 900 - (lat - v.lat) * v.ppd});
  const path = (g: any) => rings(g).map((r) => 'M' + r.map(([lo, la]: number[]) => {
    const p = P(la, lo);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join('L') + 'Z').join(' ');
  const draw = lerp(f, 0, 30, 0, 1);
  const kost = lerp(f, 22, 40, 0, 1);
  const reg = (sat as any).region;
  const a = P(reg.N, reg.W), b = P(reg.S, reg.E);
  const satO = lerp(f, 70, 100, 0, 0.9);
  const count = Math.round(lerp(f, 8, 48, 0, 127));
  const pc = useIn(start + 6, 20);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #0f2440 0%, #050b18 75%)'}}>
      {/* georeferenced Sentinel-2 mosaic appears as we zoom in */}
      <Img src={staticFile('sat/region.jpg')} style={{position: 'absolute', left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y, opacity: satO}} />
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        <defs>
          <filter id="gl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        {(geo as any).countries.filter((c: any) => c.iso !== 'KAZ').map((c: any) => (
          <path key={c.iso + c.name} d={path(c.geom)} fill="rgba(120,150,190,0.08)" stroke="rgba(160,190,230,0.25)" strokeWidth={1.2} />
        ))}
        <path d={path((geo as any).KAZ)} fill={`rgba(95,180,255,${0.12 * (1 - satO)})`} stroke="#7FD0FF" strokeWidth={3} filter="url(#gl)"
          pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
        <path d={path((geo as any).KOST)} fill={`rgba(242,193,78,${0.28 * kost * (1 - satO * 0.85)})`} stroke={C.gold} strokeWidth={3.5} opacity={kost} filter="url(#gl)" />
        {SITES.map((s, i) => {
          const p = P(s.lat, s.lon);
          const o = lerp(f, 78 + i * 5, 90 + i * 5, 0, 1);
          const pulse = 1 + 0.35 * Math.sin((f - i * 5) / 5);
          return (
            <g key={s.k} opacity={o}>
              <circle cx={p.x} cy={p.y} r={16 * pulse} fill="none" stroke={C.gold} strokeWidth={2} opacity={0.7} />
              <circle cx={p.x} cy={p.y} r={7} fill="#FFE39A" />
            </g>
          );
        })}
      </svg>
      {/* place names, appear when spoken */}
      <Label text="ҚАЗАҚСТАН" x={P(47.6, 70.5).x} y={P(47.6, 70.5).y} o={lerp(f, 6, 18, 0, 1) * lerp(f, 40, 52, 1, 0)} size={44} />
      <Label text="Қостанай облысы" x={P(52.4, 63.2).x} y={P(52.4, 63.2).y} o={kost * lerp(f, 60, 72, 1, 0)} color={C.gold} />
      <Label text="Торғай ойпаты" x={P(51.45, 64.2).x} y={P(51.45, 64.2).y} o={lerp(f, 84, 96, 0, 1)} color="#FFE9B0" size={30} />
      {SITES.filter((s) => s.k !== 'smallcross').map((s, i) => {
        const p = P(s.lat, s.lon);
        const o = lerp(f, 84 + i * 5, 96 + i * 5, 0, 1);
        return <Label key={s.k} text={s.name} x={p.x + s.dx * 24} y={p.y + s.dy * 34} o={o} size={25} anchor={s.dx < 0 ? 'right' : 'left'} />;
      })}
      {/* big counter */}
      <div style={{position: 'absolute', left: SAFE.left, top: 250, opacity: pc, transform: `translateY(${(1 - pc) * 30}px)`}}>
        <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 170, lineHeight: 0.9, color: C.gold, textShadow: '0 6px 30px rgba(0,0,0,0.8)'}}>{count}</div>
        <div style={{fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 46, color: C.white, letterSpacing: 3, textShadow: '0 3px 16px rgba(0,0,0,0.9)'}}>АЛЫП НЫСАН</div>
        <div style={{fontFamily: FONT_BODY, fontWeight: 500, fontSize: 25, color: 'rgba(255,255,255,0.85)', marginTop: 8, textShadow: '0 2px 10px rgba(0,0,0,0.95)'}}>
          Turgay Discovery дерекқорында тіркелген (2023)
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Label: React.FC<{text: string; x: number; y: number; o: number; size?: number; color?: string; anchor?: 'left' | 'right'}> = ({text, x, y, o, size = 34, color = C.white, anchor = 'left'}) => (
  <div style={{position: 'absolute', left: anchor === 'left' ? x : undefined, right: anchor === 'right' ? 1080 - x : undefined, top: y - size * 0.6, opacity: o,
    fontFamily: FONT_HEAD, fontWeight: 800, fontSize: size, color, whiteSpace: 'nowrap', textShadow: '0 2px 10px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,1)'}}>
    {text}
  </div>
);
