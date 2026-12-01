import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import sat from '../../data/sat.json';
import {GLYPHS} from '../lib/glyphs';
import {C} from '../lib/theme';

export type View = {lat: number; lon: number; widthM: number};
const R = 6371000 * (Math.PI / 180);
export const toM = (lat: number, lon: number, lat0: number, lon0: number) => ({
  x: (lon - lon0) * Math.cos((lat0 * Math.PI) / 180) * R,
  y: (lat0 - lat) * R,
});

type Layer = {file: string; W: number; S: number; E: number; N: number; opacity: number};

const crop = (k: string) => {
  const c = (sat as any)[k];
  const h = c.size_m / 2;
  const dLat = h / R, dLon = h / (R * Math.cos((c.lat * Math.PI) / 180));
  return {W: c.lon - dLon, E: c.lon + dLon, S: c.lat - dLat, N: c.lat + dLat};
};
export const LAYERS = {
  region: {file: 'sat/region.jpg', ...(sat as any).region},
  ushtogay: {file: 'sat/ushtogay.jpg', ...crop('ushtogay')},
  ushtogay_mid: {file: 'sat/ushtogay_mid.jpg', ...crop('ushtogay_mid')},
  triradial: {file: 'sat/triradial.jpg', ...crop('triradial')},
  ashutasty: {file: 'sat/ashutasty.jpg', ...crop('ashutasty')},
  ring: {file: 'sat/ring.jpg', ...crop('ring')},
  nazca: {file: 'sat/nazca.jpg', ...crop('nazca')},
};

/** Draws georeferenced image layers for a given camera view (centre + visible width in metres). */
export const SatStack: React.FC<{view: View; layers: Layer[]; rotate?: number; filter?: string; transparent?: boolean; children?: (px: (lat: number, lon: number) => {x: number; y: number}, scale: number) => React.ReactNode}> = ({
  view, layers, rotate = 0, filter, children, transparent,
}) => {
  const scale = 1080 / view.widthM; // px per metre
  const px = (lat: number, lon: number) => {
    const m = toM(lat, lon, view.lat, view.lon);
    return {x: 540 + m.x * scale, y: 960 + m.y * scale};
  };
  return (
    <AbsoluteFill style={{background: transparent ? undefined : '#1b1510', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `rotate(${rotate}deg)`, filter}}>
        {layers.map((l) => {
          if (l.opacity <= 0.001) return null;
          const a = px(l.N, l.W), b = px(l.S, l.E);
          return (
            <Img key={l.file} src={staticFile(l.file)} style={{position: 'absolute', left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y, opacity: l.opacity, objectFit: 'fill',
              WebkitMaskImage: 'radial-gradient(closest-side, #000 78%, transparent 100%)', maskImage: 'radial-gradient(closest-side, #000 78%, transparent 100%)'}} />
          );
        })}
        {children && children(px, scale)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Animated glowing outline of a geoglyph (schematic, at true scale) */
export const GlyphOutline: React.FC<{glyph: string; cx: number; cy: number; scale: number; progress: number; opacity?: number; dots?: boolean}> = ({
  glyph, cx, cy, scale, progress, opacity = 1, dots = true,
}) => {
  const g = GLYPHS[glyph];
  const P = (x: number, z: number) => `${cx + x * scale},${cy + z * scale}`;
  let paths: string[] = [];
  if (glyph === 'ushtogay') {
    const h = 143.5;
    paths = [`M${P(-h, -h)} L${P(h, -h)} L${P(h, h)} L${P(-h, h)} Z`, `M${P(-h, -h)} L${P(h, h)}`, `M${P(h, -h)} L${P(-h, h)}`];
  } else if (glyph === 'bigcross' || glyph === 'smallcross') {
    const h = g.extent / 2;
    paths = [`M${P(-h, 0)} L${P(h, 0)}`, `M${P(0, -h)} L${P(0, h)}`];
  } else if (glyph === 'ring') {
    const r = 85 * scale;
    paths = [`M${cx + r},${cy} A${r},${r} 0 1 1 ${cx - r},${cy} A${r},${r} 0 1 1 ${cx + r},${cy}`];
  } else if (glyph === 'triradial') {
    paths = g.rampart!.map((arm) => 'M' + arm.map((p) => P(p.x, p.z)).join(' L'));
  }
  const sw = Math.max(2.5, Math.min(7, scale * 3));
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, opacity}}>
      <defs>
        <filter id={`glow-${glyph}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g filter={`url(#glow-${glyph})`}>
        {paths.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={C.gold} strokeWidth={glyph === 'triradial' ? Math.max(3, 4 * scale) : sw} strokeLinecap="round"
            pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(1, Math.max(0, progress * 1.15 - i * 0.08))} />
        ))}
        {dots && g.mounds.map((m, i) => {
          const o = Math.min(1, Math.max(0, progress * 1.6 - 0.6 - (i / g.mounds.length) * 0.5));
          return <circle key={i} cx={cx + m.x * scale} cy={cy + m.z * scale} r={Math.max(2.2, m.r * scale)} fill="#FFE39A" opacity={o * 0.9} />;
        })}
      </g>
    </svg>
  );
};
