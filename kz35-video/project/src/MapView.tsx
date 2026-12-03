import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {interpolate, useCurrentFrame, Easing} from 'remotion';
import {geoOrthographic, geoPath, geoDistance} from 'd3-geo';
import {drawEarth, useGeo, useTextures} from './geo';
import {MapShot, LL, REGION_KK} from './data';
import {C, FONT} from './theme';
const W = 1080, H = 1920;
const asFeature = (o: any) => ({type: 'Feature', properties: {}, geometry: {type: o.t, coordinates: o.g}});
export const kzProjection = (kaz: any) =>
  geoOrthographic().rotate([-67, -48]).fitExtent([[95, 720], [985, 1290]], asFeature(kaz) as any);
const Marker: React.FC<{xy: [number, number]; label: string; main?: boolean; side?: string; t: number; neutral?: boolean}> = ({xy, label, main, side, t, neutral}) => {
  const f = useCurrentFrame();
  const pulse = (f % 40) / 40;
  const col = neutral ? '#d9dde6' : main ? C.gold : C.blue;
  const op = interpolate(t, [0, 1], [0, 1], {extrapolateRight: 'clamp'});
  const s = side || 'r';
  const fs = 30;
  const tw = label.length * fs * 0.62 + 32;
  const lx = s === 'l' ? xy[0] - 22 - tw : s === 'r' ? xy[0] + 22 : xy[0] - tw / 2;
  const ly = s === 't' ? xy[1] - 70 : s === 'b' ? xy[1] + 22 : xy[1] - 24;
  return (
    <g opacity={op}>
      {!neutral && <circle cx={xy[0]} cy={xy[1]} r={10 + pulse * 34} fill="none" stroke={col} strokeWidth={3} opacity={1 - pulse} />}
      <circle cx={xy[0]} cy={xy[1]} r={main ? 11 : 8} fill={col} stroke="#fff" strokeWidth={3} />
      <rect x={lx} y={ly} width={tw} height={48} rx={10} fill="rgba(6,18,43,0.85)" stroke={col} strokeWidth={2} />
      <text x={lx + tw / 2} y={ly + 33} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={fs} textAnchor="middle">{label}</text>
    </g>
  );
};
export const MapView: React.FC<{shot: MapShot; dur: number}> = ({shot, dur}) => {
  const f = useCurrentFrame();
  const geo = useGeo();
  const tex = useTextures();
  const cv = useRef<HTMLCanvasElement>(null);
  const proj = useMemo(() => {
    if (!geo) return null;
    if (shot.view === 'kz') return kzProjection(geo.kaz);
    const c = shot.center || [67, 48];
    return geoOrthographic().rotate([-c[0], -c[1]]).scale(shot.R || 600).translate([540, shot.cy || 1030]).clipAngle(90);
  }, [geo, shot]);
  useLayoutEffect(() => {
    if (!proj || !tex || !cv.current) return;
    const r = proj.rotate();
    const [tx, ty] = proj.translate();
    drawEarth(cv.current.getContext('2d')!, W, H, tex, -r[0], -r[1], proj.scale(), tx, ty, {
      shade: shot.view === 'globe', grade: shot.neutral ? 0.85 : 0.35, dim: shot.view === 'kz' ? 0.62 : 1,
    });
  }, [proj, tex, shot]);
  if (!geo || !proj) return null;
  const path = geoPath(proj as any);
  const kaz = asFeature(geo.kaz);
  const zoom = 1;
  const drawT = interpolate(f, [0, 26], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const regs = (shot.regions || []).map((iso) => geo.regions.find((r: any) => r.iso === iso)).filter(Boolean);
  const xy = (p: LL) => proj(p) as [number, number];
  const visible = (p: LL) => shot.view === 'kz' || geoDistance(p, [-(proj.rotate()[0]), -(proj.rotate()[1])]) < Math.PI / 2 - 0.05;
  const gold = shot.neutral ? '#c9ced8' : C.gold;
  return (
    <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 52%, #0d2a5e 0%, ${C.navy} 70%)`, overflow: 'hidden'}}>
      <Stars />
      <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: '540px 1010px'}}>
        <canvas ref={cv} width={W} height={H} style={{position: 'absolute', inset: 0}} />
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
          <defs>
            <filter id="glow"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          {shot.view === 'globe' && (
            <>
              <circle cx={proj.translate()[0]} cy={proj.translate()[1]} r={proj.scale() + 6} fill="none" stroke="rgba(90,180,255,0.45)" strokeWidth={14} />
              <path d={path({type: 'Sphere'} as any) || ''} fill="none" stroke="rgba(140,210,255,0.5)" strokeWidth={2} />
              {geo.world.map((c: any, i: number) => (
                <path key={i} d={path(asFeature(c) as any) || ''} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1} />
              ))}
            </>
          )}
          {shot.view === 'kz' && (
            <path d={`M0,0H${W}V${H}H0Z ` + (path(kaz as any) || '')} fill="rgba(4,12,32,0.55)" fillRule="evenodd" />
          )}
          {shot.view === 'kz' && geo.world.filter((c: any) => c.n !== 'KAZ').map((c: any, i: number) => (
            <path key={i} d={path(asFeature(c) as any) || ''} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={1.2} />
          ))}
          {shot.view === 'kz' && geo.regions.map((r: any, i: number) => (
            <path key={i} d={path(asFeature(r) as any) || ''} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth={1} />
          ))}
          {regs.map((r: any, i: number) => {
            const op = interpolate(f, [10 + i * 3, 24 + i * 3], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            return <path key={i} d={path(asFeature(r) as any) || ''} fill={shot.neutral ? 'rgba(120,170,230,0.42)' : 'rgba(31,182,232,0.45)'} stroke={shot.neutral ? '#e6ecf5' : C.blue} strokeWidth={2.5} opacity={op} />;
          })}
          <path d={path(kaz as any) || ''} fill="none" stroke={gold} strokeOpacity={0.25} strokeWidth={16} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - drawT} />
          <path d={path(kaz as any) || ''} fill={shot.view === 'globe' ? 'rgba(31,182,232,0.35)' : 'none'} stroke={gold} strokeWidth={shot.view === 'kz' ? 5 : 3}
            pathLength={1} strokeDasharray={1} strokeDashoffset={1 - drawT} />
          {shot.kzru && (() => {
            const t = interpolate(f, [8, Math.min(dur - 10, 70)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
            return geo.kzru.map((l: any, i: number) => (
              <path key={i} d={path(asFeature(l) as any) || ''} fill="none" stroke="#ffffff" strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} />
            ));
          })()}
          {regs.map((r: any, i: number) => {
            const c = path.centroid(asFeature(r) as any);
            const op = interpolate(f, [18 + i * 3, 30 + i * 3], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            const name = REGION_KK[r.iso] || r.n;
            return regs.length > 1 ? (
              <text key={'t' + i} x={c[0]} y={c[1] + 8} opacity={op} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={22} textAnchor="middle" stroke="rgba(0,0,0,0.6)" strokeWidth={4} paintOrder="stroke">{name}</text>
            ) : null;
          })}
          {(shot.arcs || []).map((a, i) => {
            if (!visible(a.from) || !visible(a.to)) return null;
            const p0 = xy(a.from), p1 = xy(a.to);
            const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
            const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
            const cx = mx, cy = my - d * 0.35;
            const t = interpolate(f, [6 + i * 4, 40 + i * 4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
            return (
              <g key={i}>
                <path d={`M${p0[0]},${p0[1]} Q${cx},${cy} ${p1[0]},${p1[1]}`} fill="none" stroke={C.gold} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} />
                <circle cx={p0[0]} cy={p0[1]} r={6} fill={C.gold2} opacity={t > 0 ? 1 : 0} />
              </g>
            );
          })}
          {(shot.markers || []).filter((m) => visible(m.p)).map((m, i) => (
            <Marker key={i} xy={xy(m.p)} label={m.label} main={m.main} side={m.side} neutral={shot.neutral}
              t={interpolate(f, [14 + i * 6, 26 + i * 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
          ))}
          {shot.peace && (() => {
            const c = xy([61, 47]);
            const op = interpolate(f, [30, 50], [0, 0.9], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            const r = 95;
            return (
              <g opacity={op} transform={`translate(${c[0]},${c[1]})`}>
                <circle r={r} fill="none" stroke="#fff" strokeWidth={14} />
                <line x1={0} y1={-r} x2={0} y2={r} stroke="#fff" strokeWidth={14} />
                <line x1={0} y1={0} x2={-r * 0.707} y2={r * 0.707} stroke="#fff" strokeWidth={14} />
                <line x1={0} y1={0} x2={r * 0.707} y2={r * 0.707} stroke="#fff" strokeWidth={14} />
              </g>
            );
          })()}
        </svg>
      </div>
      {shot.caption && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 1268, textAlign: 'center', opacity: interpolate(f, [20, 32], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          <span style={{fontFamily: FONT, fontWeight: 600, fontSize: 30, color: shot.neutral ? '#e6ecf5' : C.gold2, background: 'rgba(6,18,43,0.8)', padding: '8px 22px', borderRadius: 10, border: `1.5px solid ${shot.neutral ? '#9aa4b5' : C.gold}`}}>{shot.caption}</span>
        </div>
      )}
    </div>
  );
};
export const Stars: React.FC = () => {
  const stars = useMemo(() => {
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({length: 260}, () => ({x: rnd() * 1080, y: rnd() * 1920, r: rnd() * 1.6 + 0.3, o: rnd() * 0.7 + 0.2}));
  }, []);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {stars.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#fff" opacity={p.o} />)}
    </svg>
  );
};
