import React from 'react';
import {Img, staticFile, useCurrentFrame} from 'remotion';
import {C, FONT_BODY, FONT_HEAD} from './lib/theme';
import {lerp, useIn} from './lib/ui';

/** Small "real photo" inset card shown next to a geoglyph */
export const PhotoCard: React.FC<{src: string; title: string; credit: string; start: number; end: number; x: number; y: number; w: number; h: number; zoom?: number}> = ({
  src, title, credit, start, end, x, y, w, h, zoom = 1.08,
}) => {
  const f = useCurrentFrame();
  const p = useIn(start, 20);
  const o = Math.min(p, lerp(f, end - 10, end, 1, 0));
  if (f < start - 1 || f > end + 1) return null;
  const k = lerp(f, start, end, 1, zoom, (t) => t);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, opacity: o, transform: `translateY(${(1 - p) * 24}px) scale(${0.94 + 0.06 * p})`, transformOrigin: 'top right'}}>
      <div style={{width: w, height: h, borderRadius: 16, overflow: 'hidden', border: '3px solid rgba(255,255,255,0.92)', boxShadow: '0 10px 30px rgba(0,0,0,0.6)', background: '#111'}}>
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${k})`}} />
      </div>
      <div style={{marginTop: 8, display: 'flex', alignItems: 'center', gap: 8}}>
        <div style={{width: 10, height: 10, borderRadius: 5, background: '#4CE08A', boxShadow: '0 0 10px #4CE08A', flexShrink: 0}} />
        <div style={{fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 21, color: C.white, letterSpacing: 1, textShadow: '0 2px 8px #000'}}>{title}</div>
      </div>
      <div style={{fontFamily: FONT_BODY, fontWeight: 500, fontSize: 17, color: 'rgba(255,255,255,0.82)', marginTop: 2, textShadow: '0 2px 6px #000, 0 0 2px #000'}}>{credit}</div>
    </div>
  );
};
