import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {useT, fadeIn, win, SANS, SERIF, GOLD, GOLD2, RED, BLUE, shadow} from './ui';

export const META = {
  ca: {z: 6, tx0: 40, ty0: 19, w: 2304, h: 2048, img: 'orb/map_ca.jpg'},
  zh: {z: 9, tx0: 364, ty0: 181, w: 2560, h: 1792, img: 'orb/map_zh.jpg'},
};
export const proj = (m, lat, lon) => {
  const n = 2 ** m.z * 256;
  const x = ((lon + 180) / 360) * n - m.tx0 * 256;
  const y = ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n - m.ty0 * 256;
  return [x, y];
};

// A satellite map that pans/zooms from view A to view B. view = {lat, lon, s} (s = screen px per map px).
export const MapView = ({m, from, to, dur, grade = 'none', children, opacity = 1}) => {
  const t = useT();
  const k = interpolate(t, [0, dur], [0, 1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const lat = from.lat + (to.lat - from.lat) * k, lon = from.lon + (to.lon - from.lon) * k;
  const s = Math.exp(Math.log(from.s) + (Math.log(to.s) - Math.log(from.s)) * k);
  const [cx0, cy0] = proj(m, lat, lon);
  const sc = Math.max(s, 1080 / m.w, 1920 / m.h);
  // clamp so the map always covers the frame
  const left = Math.min(0, Math.max(1080 - m.w * sc, 540 - cx0 * sc));
  const top = Math.min(0, Math.max(1920 - m.h * sc, 820 - cy0 * sc));
  const filters = {none: '', sepia: 'sepia(.55) saturate(.8) contrast(1.05) brightness(.78)', dark: 'saturate(.7) brightness(.55)', hist: 'sepia(.35) saturate(.75) brightness(.7) contrast(1.1)'};
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#0b0d10', opacity}}>
      <div style={{position: 'absolute', left, top, width: m.w, height: m.h, transform: `scale(${sc})`, transformOrigin: '0 0'}}>
        <Img src={staticFile(m.img)} style={{width: m.w, height: m.h, filter: filters[grade]}} />
        <svg width={m.w} height={m.h} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          {typeof children === 'function' ? children({p: (la, lo) => proj(m, la, lo), s: sc}) : children}
        </svg>
      </div>
    </AbsoluteFill>
  );
};

export const Region = ({p, s, pts, color, at, until = 999, label, labelAt, size = 30}) => {
  const t = useT();
  const o = win(t, at, until, 0.8);
  const xy = pts.map(([lon, lat]) => p(lat, lon));
  const d = 'M' + xy.map((q) => q.join(',')).join('L') + 'Z';
  const c = xy.reduce((a, q) => [a[0] + q[0] / xy.length, a[1] + q[1] / xy.length], [0, 0]);
  const L = labelAt || c;
  return (
    <g opacity={o}>
      <path d={d} fill={color} fillOpacity={0.28} stroke={color} strokeWidth={3 / s} strokeDasharray={`${10 / s} ${7 / s}`} style={{filter: 'blur(0.4px)'}} />
      {label && <text x={L[0]} y={L[1]} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={size / s} fill="#fff" stroke="rgba(0,0,0,.65)" strokeWidth={5 / s} paintOrder="stroke" letterSpacing={2 / s}>{label.split('\n').map((ln, i) => <tspan key={i} x={L[0]} dy={i ? size * 1.1 / s : 0}>{ln}</tspan>)}</text>}
    </g>
  );
};

export const City = ({p, s, lat, lon, name, at, until = 999, color = GOLD2, size = 26, dx = 16, anchor = 'start', pulse = false}) => {
  const t = useT();
  const o = win(t, at, until);
  const [x, y] = p(lat, lon);
  const r = (pulse ? 10 + 6 * Math.sin(t * 5) : 8) / s;
  return (
    <g opacity={o}>
      {pulse && <circle cx={x} cy={y} r={r * 2.4} fill={color} fillOpacity={0.25} />}
      <circle cx={x} cy={y} r={r} fill={color} stroke="#000" strokeWidth={2 / s} />
      <text x={x + (anchor === 'end' ? -dx : dx) / s} y={y + 9 / s} textAnchor={anchor} fontFamily={SANS} fontWeight={800} fontSize={size / s} fill="#fff" stroke="rgba(0,0,0,.75)" strokeWidth={5 / s} paintOrder="stroke">{name}</text>
    </g>
  );
};

export const Arrow = ({p, s, pts, color, at, dur = 1.6, until = 999, width = 7}) => {
  const t = useT();
  const k = interpolate(t, [at, at + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const o = win(t, at, until, 0.3);
  const xy = pts.map(([lat, lon]) => p(lat, lon));
  // quadratic-ish smooth path
  let d = `M${xy[0].join(',')}`;
  for (let i = 1; i < xy.length; i++) {
    const [x0, y0] = xy[i - 1], [x1, y1] = xy[i];
    d += ` Q${(x0 + x1) / 2 + (y1 - y0) * 0.15},${(y0 + y1) / 2 - (x1 - x0) * 0.15} ${x1},${y1}`;
  }
  const len = 4000;
  const id = `ah${color.replace('#', '')}`;
  return (
    <g opacity={o}>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={color} />
        </marker>
      </defs>
      <path d={d} fill="none" stroke="rgba(0,0,0,.45)" strokeWidth={(width + 5) / s} strokeLinecap="round" pathLength={len} strokeDasharray={`${len * k} ${len}`} />
      <path d={d} fill="none" stroke={color} strokeWidth={width / s} strokeLinecap="round" pathLength={len} strokeDasharray={`${len * k} ${len}`} markerEnd={k > 0.97 ? `url(#${id})` : undefined} />
    </g>
  );
};

export const GeoOutline = ({p, s, url, color = GOLD, at, until = 999}) => {
  const t = useT();
  const [d, setD] = useState(null);
  const [h] = useState(() => delayRender('geo ' + url));
  useEffect(() => {
    fetch(staticFile(url)).then((r) => r.json()).then((g) => {
      const parts = [];
      g.features.forEach((f) => {
        const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        polys.forEach((poly) => poly.forEach((ring) => parts.push('M' + ring.map(([lo, la]) => p(la, lo).map((v) => v.toFixed(1)).join(',')).join('L') + 'Z')));
      });
      setD(parts.join(''));
      continueRender(h);
    });
  }, []);
  const o = win(t, at, until);
  const k = interpolate(t, [at, at + 1.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (!d) return null;
  return (
    <g opacity={o}>
      <path d={d} fill={color} fillOpacity={0.12 * k} stroke={color} strokeWidth={4 / s} pathLength={1000} strokeDasharray={`${1000 * k} 1000`} style={{filter: `drop-shadow(0 0 ${6 / s}px ${color})`}} />
    </g>
  );
};

// Real satellite globe (Sentinel-2 cloudless mosaic, equirectangular)
let globeTex = null;
export const Globe = ({lat0, lon0, lat1, lon1, d0, d1, dur}) => {
  const t = useT();
  const [tex, setTex] = useState(globeTex);
  const [h] = useState(() => (globeTex ? null : delayRender('globe')));
  useEffect(() => {
    if (!globeTex) new THREE.TextureLoader().loadAsync(staticFile('orb/world_equirect.jpg')).then((x) => { x.colorSpace = THREE.SRGBColorSpace; globeTex = x; setTex(x); continueRender(h); });
  }, []);
  const k = interpolate(t, [0, dur], [0, 1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const lat = lat0 + (lat1 - lat0) * k, lon = lon0 + (lon1 - lon0) * k, dist = d0 + (d1 - d0) * k;
  const phi = ((lon + 180) / 360) * Math.PI * 2;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 43%, #0d1a33 0%, #03050a 60%)'}}>
      <ThreeCanvas width={1080} height={1920} camera={{fov: 30, position: [0, 0, dist], near: 0.01, far: 100}}>
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 2, 5]} intensity={2.0} />
        <group rotation={[(lat * Math.PI) / 180, 0, 0]}>
          <mesh rotation={[0, Math.PI / 2 - phi, 0]}>
            <sphereGeometry args={[1, 128, 128]} />
            {tex && <meshStandardMaterial map={tex} roughness={1} />}
          </mesh>
        </group>
        <mesh><sphereGeometry args={[1.025, 64, 64]} /><meshBasicMaterial color="#6fb6ff" transparent opacity={0.12} side={THREE.BackSide} /></mesh>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const MapNote = ({at, until = 999, text, top = 1060}) => {
  const t = useT();
  return <div style={{position: 'absolute', left: 90, right: 200, top, textAlign: 'left', opacity: win(t, at, until), fontFamily: SANS, fontWeight: 600, fontSize: 22, color: 'rgba(255,255,255,.85)', textShadow: shadow}}>{text}</div>;
};
