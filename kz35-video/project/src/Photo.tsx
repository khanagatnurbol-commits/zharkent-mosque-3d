import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import {PHOTOS} from './photos';
import {C, FONT} from './theme';
import {KBCanvas} from './KBCanvas';
export const PhotoCard: React.FC<{id: string; dur: number; somber?: boolean; top?: number; maxH?: number; dir?: number}> = ({id, dur, somber, top = 660, maxH = 660, dir = 1}) => {
  const f = useCurrentFrame();
  const p = PHOTOS[id];
  if (!p) return null;
  const ar = p.w / p.h;
  let w = 960, h = w / ar;
  if (h > maxH) { h = maxH; w = h * ar; }
  w = Math.round(w); h = Math.round(h);
  const t = Math.min(1, f / Math.max(1, dur));
  const e = Easing.inOut(Easing.sin)(t);
  const zoom = 1.03 + 0.09 * e;
  const panX = dir * (-0.35 + 0.7 * e);
  const inT = interpolate(f, [0, 12], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const sweep = interpolate(f, [4, 34], [-60, 160], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const filt = somber ? 'grayscale(0.85) contrast(1.05) brightness(0.9)' : 'saturate(1.08) contrast(1.05)';
  const left = Math.round(540 - w / 2), y = Math.round(top + (maxH - h) / 2);
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: C.navy}}>
      <Img src={staticFile('photos/bg_' + p.file)} style={{position: 'absolute', left: -80, top: -80, width: 1240, height: 2080, objectFit: 'cover', filter: `blur(30px) brightness(0.45) ${somber ? 'grayscale(1)' : 'saturate(1.2)'}`}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(6,18,43,0.92) 0%, rgba(6,18,43,0.35) 32%, rgba(6,18,43,0.25) 60%, rgba(6,18,43,0.9) 100%)'}} />
      <div style={{position: 'absolute', left, top: y, width: w, height: h}}>
        <div style={{width: '100%', height: '100%', opacity: inT, borderRadius: 18, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,0.65), 0 0 0 2px rgba(232,192,96,0.7)', position: 'relative'}}>
          <KBCanvas file={'photos/' + p.file} w={w} h={h} zoom={zoom} panX={panX} filter={filt} />
          <div style={{position: 'absolute', inset: 0, background: `linear-gradient(105deg, transparent ${sweep - 20}%, rgba(255,240,200,0.28) ${sweep}%, transparent ${sweep + 20}%)`}} />
          <div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 120px rgba(0,0,0,0.45)'}} />
        </div>
      </div>
      <div style={{position: 'absolute', left: left + 6, top: y + h + 12, fontFamily: FONT, fontWeight: 500, fontSize: 19, color: 'rgba(255,255,255,0.75)', maxWidth: 760, opacity: inT}}>
        Фото: {p.credit}
      </div>
    </div>
  );
};
