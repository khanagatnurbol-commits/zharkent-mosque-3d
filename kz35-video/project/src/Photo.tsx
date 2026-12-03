import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import {PHOTOS} from './photos';
import {C, FONT} from './theme';
export const PhotoCard: React.FC<{id: string; dur: number; somber?: boolean; top?: number; maxH?: number; dir?: number}> = ({id, dur, somber, top = 660, maxH = 660, dir = 1}) => {
  const f = useCurrentFrame();
  const p = PHOTOS[id];
  if (!p) return null;
  const src = staticFile('photos/' + p.file);
  const ar = p.w / p.h;
  let w = 960, h = w / ar;
  if (h > maxH) { h = maxH; w = h * ar; }
  const t = f / Math.max(1, dur);
  const rotY = interpolate(t, [0, 1], [-7 * dir, 5 * dir]);
  const rotX = interpolate(t, [0, 1], [4, -2]);
  const kb = interpolate(t, [0, 1], [1.04, 1.16]);
  const pan = interpolate(t, [0, 1], [-2.5 * dir, 2.5 * dir]);
  const inT = interpolate(f, [0, 12], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const sweep = interpolate(f, [4, 34], [-60, 160], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const filt = somber ? 'grayscale(0.85) contrast(1.05) brightness(0.9)' : 'saturate(1.08) contrast(1.05)';
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: C.navy}}>
      <Img src={src} style={{position: 'absolute', inset: -80, width: 1240, height: 2080, objectFit: 'cover', filter: `blur(38px) brightness(0.45) ${somber ? 'grayscale(1)' : 'saturate(1.2)'}`, transform: `scale(${1.1 + t * 0.06})`}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(6,18,43,0.92) 0%, rgba(6,18,43,0.35) 32%, rgba(6,18,43,0.25) 60%, rgba(6,18,43,0.9) 100%)'}} />
      <div style={{position: 'absolute', left: 540 - w / 2, top: top + (maxH - h) / 2, width: w, height: h, perspective: 1600}}>
        <div style={{width: '100%', height: '100%', transform: `rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${0.92 + 0.08 * inT})`, opacity: inT, borderRadius: 18, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,0.65), 0 0 0 2px rgba(232,192,96,0.7)', position: 'relative'}}>
          <Img src={src} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${kb}) translateX(${pan}%)`, filter: filt}} />
          <div style={{position: 'absolute', inset: 0, background: `linear-gradient(105deg, transparent ${sweep - 20}%, rgba(255,240,200,0.28) ${sweep}%, transparent ${sweep + 20}%)`}} />
          <div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 120px rgba(0,0,0,0.45)'}} />
        </div>
      </div>
      <div style={{position: 'absolute', left: 540 - Math.min(w, 960) / 2 + 6, top: top + (maxH + h) / 2 + 12, fontFamily: FONT, fontWeight: 500, fontSize: 19, color: 'rgba(255,255,255,0.75)', maxWidth: 760, opacity: inT}}>
        Фото: {p.credit}
      </div>
    </div>
  );
};
