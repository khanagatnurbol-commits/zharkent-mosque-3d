import React from 'react';
import {useCurrentFrame} from 'remotion';
import {CUES} from './subs';
import {C, FONT_BODY, FPS} from './theme';
import {lerp} from './ui';

const KEY = /^(\d[\d\s,.]*|«Наска»|Наска|Торғай|Үштоғай|Ашутас|Бестам|Google|Earth)$/;

export const Subtitles: React.FC<{offset?: number}> = ({offset = 0}) => {
  const f = useCurrentFrame() + offset * FPS;
  const t = f / FPS;
  const cue = CUES.find((c) => t >= c.start - 0.05 && t < c.end + 0.12);
  if (!cue) return null;
  const sf = cue.start * FPS;
  const o = Math.min(lerp(f, sf - 2, sf + 4, 0, 1), lerp(f, cue.end * FPS, cue.end * FPS + 4, 1, 0));
  const words = cue.text.split(' ');
  // progressive emphasis: words already "spoken" are full white
  const prog = (t - cue.start) / Math.max(0.1, cue.end - cue.start);
  return (
    <div style={{position: 'absolute', left: 64, right: 170, top: 1330, display: 'flex', justifyContent: 'flex-start', opacity: o}}>
      <div style={{fontFamily: FONT_BODY, fontWeight: 700, fontSize: 46, lineHeight: 1.28, color: C.white, padding: '14px 24px',
        background: 'rgba(0,0,0,0.5)', borderRadius: 14, textShadow: '0 2px 6px rgba(0,0,0,0.8)', maxWidth: 846}}>
        {words.map((w, i) => {
          const spoken = i / words.length <= prog + 0.08;
          const isNum = /\d/.test(w);
          const key = isNum || KEY.test(w.replace(/[.,?!—]/g, ''));
          return (
            <span key={i} style={{color: isNum ? C.gold : key && spoken ? '#FFE9B0' : C.white, opacity: spoken ? 1 : 0.62}}>
              {w}{i < words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
};
