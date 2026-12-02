import React from 'react';
import {Img, staticFile} from 'remotion';
import B from './boundaries.json';
import {merc, GOLD, RED, FONT} from './lib';
import TL from './tiles.json';
const HAVE: Record<string, Set<string>> = {s2: new Set((TL as any).s2), osm: new Set((TL as any).osm)};

export type Marker = {lat: number; lon: number; label: string; color?: string; opacity?: number; big?: boolean; sub?: string};
export type MapProps = {
  lat: number; lon: number; zoom: number; tilt: number; bearing?: number;
  show: {kz?: number; akmola?: number; astana?: number; esil?: number; osm?: number};
  markers?: Marker[];
  lines?: {pts: [number, number][]; color: string; width: number; dash?: string; progress?: number; opacity?: number}[];
  W?: number; H?: number;
};
const TILE = 256;
const MAXZ: Record<string, number> = {s2: 14, osm: 13};

const polyPath = (rings: number[][][], cx: number, cy: number, scale: number) =>
  rings.map((r) => 'M' + r.map(([x, y]) => `${((x - cx) * scale).toFixed(1)},${((y - cy) * scale).toFixed(1)}`).join('L') + 'Z').join(' ');
const linePath = (pts: number[][], cx: number, cy: number, scale: number) =>
  'M' + pts.map(([x, y]) => `${((x - cx) * scale).toFixed(1)},${((y - cy) * scale).toFixed(1)}`).join('L');

const Tiles: React.FC<{src: 's2' | 'osm'; z: number; cx: number; cy: number; scale: number; R: number; opacity: number}> = ({src, z, cx, cy, scale, R, opacity}) => {
  const n = 2 ** z; const ts = scale / n; // tile size in px
  const tx = cx * n, ty = cy * n;
  const rx = Math.ceil(R / ts) + 1;
  const out: React.ReactNode[] = [];
  for (let x = Math.floor(tx) - rx; x <= Math.floor(tx) + rx; x++) {
    for (let y = Math.floor(ty) - rx; y <= Math.floor(ty) + rx; y++) {
      if (y < 0 || y >= n) continue;
      const xx = ((x % n) + n) % n;
      if (!HAVE[src].has(`${z}/${xx}_${y}`)) continue;
      out.push(<Img key={`${z}-${x}-${y}`} src={staticFile(`k100/${src}/${z}/${xx}_${y}.${src === 's2' ? 'jpg' : 'png'}`)}
                style={{position: 'absolute', left: (x - tx) * ts, top: (y - ty) * ts, width: ts + 0.6, height: ts + 0.6, opacity}} />);
    }
  }
  return <>{out}</>;
};

export const MapView: React.FC<MapProps> = ({lat, lon, zoom, tilt, bearing = 0, show, markers = [], lines = [], W = 1080, H = 1920}) => {
  const [cx, cy] = merc(lat, lon);
  const scale = TILE * 2 ** zoom; // world px
  const R = 2300; // radius in px of plane to cover
  const zS = Math.min(MAXZ.s2, Math.max(0, Math.round(zoom + 0.3)));
  const zO = Math.min(MAXZ.osm, Math.max(10, Math.round(zoom)));
  const P = (la: number, lo: number) => { const [x, y] = merc(la, lo); return [(x - cx) * scale, (y - cy) * scale]; };
  // tiles exist only for downloaded set; fallback lower zoom underneath
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#0a1420', perspective: 1100, perspectiveOrigin: '50% 30%'}}>
      <div style={{position: 'absolute', left: W / 2, top: H * 0.52, transformStyle: 'preserve-3d', transform: `rotateX(${tilt}deg) rotateZ(${bearing}deg)`}}>
        <div style={{position: 'absolute', filter: 'saturate(1.15) contrast(1.08) brightness(1.02)'}}>
          {zS > 2 && <Tiles src="s2" z={Math.max(0, zS - 2)} cx={cx} cy={cy} scale={scale} R={R} opacity={1} />}
          <Tiles src="s2" z={zS} cx={cx} cy={cy} scale={scale} R={R} opacity={1} />
        </div>
        {(show.osm ?? 0) > 0.01 && <div style={{position: 'absolute', mixBlendMode: 'multiply', filter: 'saturate(1.3)'}}>
          <Tiles src="osm" z={zO} cx={cx} cy={cy} scale={scale} R={R} opacity={show.osm!} />
        </div>}
        <svg style={{position: 'absolute', overflow: 'visible', left: 0, top: 0}} width={1} height={1}>
          <defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
          {(show.kz ?? 0) > 0 && <path d={polyPath(B.kz as any, cx, cy, scale)} fill="rgba(242,193,78,0.10)" stroke={GOLD} strokeWidth={Math.max(3, 0.0)} opacity={show.kz} filter="url(#glow)" />}
          {(show.akmola ?? 0) > 0 && <path d={polyPath(B.akmola as any, cx, cy, scale)} fill="rgba(80,200,255,0.12)" stroke="#7FD8FF" strokeWidth={4} strokeDasharray="14 8" opacity={show.akmola} filter="url(#glow)" />}
          {(show.esil ?? 0) > 0 && (B as any).rivers.Esil.map((r: number[][], i: number) => <path key={i} d={linePath(r, cx, cy, scale)} fill="none" stroke="#5EC8FF" strokeWidth={5} opacity={show.esil} filter="url(#glow)" />)}
          {(show.astana ?? 0) > 0 && <path d={polyPath(B.astana as any, cx, cy, scale)} fill="rgba(0,170,255,0.18)" stroke="#33C3FF" strokeWidth={5} opacity={show.astana} filter="url(#glow)" />}
          {lines.map((l, i) => {
            const pts = l.pts.map(([la, lo]) => P(la, lo));
            let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
            const pr = l.progress ?? 1;
            return <g key={i} opacity={l.opacity ?? 1}>
              <path d={'M' + pts.map((p) => p.join(',')).join('L')} fill="none" stroke={l.color} strokeWidth={l.width} strokeLinecap="round"
                strokeDasharray={l.dash ?? `${len}`} strokeDashoffset={l.dash ? 0 : len * (1 - pr)} filter="url(#glow)"
                style={l.dash ? {clipPath: 'none'} : {}} />
            </g>;
          })}
        </svg>
      </div>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,10,20,.85) 0%, rgba(5,10,20,0) 22%, rgba(5,10,20,0) 62%, rgba(5,10,20,.75) 100%)'}} />
      {markers.map((m, i) => { const [x, y] = P(m.lat, m.lon); const o = m.opacity ?? 1; if (o <= 0.01) return null;
        const b = (bearing * Math.PI) / 180, a = (tilt * Math.PI) / 180;
        const x1 = x * Math.cos(b) - y * Math.sin(b), y1 = x * Math.sin(b) + y * Math.cos(b);
        const y2 = y1 * Math.cos(a), z = y1 * Math.sin(a); const d = 1100, ox = W / 2, oy = H * 0.3;
        const k = d / (d - z); const sx = ox + (W / 2 + x1 - ox) * k, sy = oy + (H * 0.52 + y2 - oy) * k;
        if (k <= 0 || sx < -200 || sx > W + 200 || sy < 150 || sy > H) return null;
        return (
        <div key={i} style={{position: 'absolute', left: sx, top: sy, opacity: o}}>
          <div style={{position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: 14, background: m.color ?? RED, boxShadow: `0 0 30px 10px ${m.color ?? RED}`, border: '4px solid white'}} />
          <div style={{position: 'absolute', left: -400, width: 800, top: m.big ? (m.sub ? -150 : -110) : (m.sub ? -110 : -76), textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: m.big ? 72 : 46, color: 'white', textShadow: '0 4px 18px rgba(0,0,0,.9), 0 0 4px #000', lineHeight: 1.05}}>{m.label}
            {m.sub && <div style={{fontSize: 30, fontWeight: 700, color: GOLD}}>{m.sub}</div>}</div>
        </div>); })}
    </div>
  );
};
