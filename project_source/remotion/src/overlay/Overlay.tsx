import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate} from 'remotion';
import {C, FPS, prog, easeOut} from '../common';
import timeline from '../timeline.json';

const font = 'Montserrat, sans-serif';

/** Small permanent badge in the top corner */
export const Badge: React.FC = () => (
  <div style={{position: 'absolute', top: 226, right: 56, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', background: 'rgba(6,16,32,0.62)', border: '1.5px solid rgba(255,255,255,0.28)', borderRadius: 8, backdropFilter: 'blur(6px)'}}>
    <div style={{width: 12, height: 12, borderRadius: 6, background: C.red, boxShadow: '0 0 12px #ff2a40'}} />
    <span style={{fontFamily: font, fontWeight: 700, fontSize: 26, letterSpacing: 1.5, color: C.white}}>3D реконструкция</span>
  </div>
);

/** Highlight key numbers in yellow */
const PHRASES = ['193 миллион 800 мың теңге', '43 әйел', 'алты жылға', 'үш жылға', '200 миллион теңгеден'];
const renderHL = (text: string) => {
  for (const ph of PHRASES) {
    const i = text.indexOf(ph);
    if (i >= 0)
      return [text.slice(0, i), <span key="h" style={{color: C.yellow}}>{ph}</span>, text.slice(i + ph.length)];
  }
  return [text];
};

/** Subtitles synchronised to narration cues (max two lines, in safe zone above social-UI area) */
export const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cue = timeline.cues.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const local = (t - cue.start) * FPS;
  const a = interpolate(local, [0, 4], [0, 1], {extrapolateRight: 'clamp'});
  const out = interpolate((cue.end - t) * FPS, [0, 3], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 60, right: 150, top: 1352, height: 168, display: 'flex', alignItems: 'flex-start', justifyContent: 'center'}}>
      <div style={{opacity: Math.min(a, out), transform: `translateY(${(1 - a) * 10}px)`, background: 'rgba(4,10,22,0.72)', borderRadius: 10, padding: '14px 26px', maxWidth: 870, textAlign: 'center', fontFamily: font, fontWeight: 600, fontSize: 44, lineHeight: '62px', color: '#ffffff', textShadow: '0 2px 6px rgba(0,0,0,0.8)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'}}>
        {renderHL(cue.text)}
      </div>
    </div>
  );
};

/** On-screen caption (news lower-third style) */
export const Caption: React.FC<{text: string; from: number; to: number; y?: number; big?: boolean; red?: boolean; sub?: string}> = ({text, from, to, y = 1130, big = false, red = false, sub}) => {
  const frame = useCurrentFrame();
  const f0 = Math.round(from * FPS), f1 = Math.round(to * FPS);
  if (frame < f0 - 1 || frame > f1 + 1) return null;
  const a = prog(frame, f0, f0 + 14, easeOut);
  const o = 1 - prog(frame, f1 - 10, f1);
  const bar = prog(frame, f0, f0 + 18, easeOut);
  return (
    <div style={{position: 'absolute', left: 60, right: 160, top: y, opacity: o, display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
      <div style={{height: 6, width: 120 * bar, background: red ? C.red : C.accent, marginBottom: 12, borderRadius: 3}} />
      <div style={{overflow: 'hidden'}}>
        <div style={{transform: `translateY(${(1 - a) * 100}%)`, fontFamily: font, fontWeight: big ? 800 : 700, fontSize: big ? 58 : 44, lineHeight: 1.15, color: C.white, textTransform: big ? 'uppercase' : 'none', textShadow: '0 3px 14px rgba(0,0,0,0.85)', background: big ? 'none' : 'rgba(6,16,32,0.55)', padding: big ? 0 : '8px 18px', borderLeft: big ? 'none' : `4px solid ${red ? C.red : C.accent}`}}>
          {text}
        </div>
      </div>
      {sub ? <div style={{marginTop: 10, opacity: a, fontFamily: font, fontWeight: 600, fontSize: 34, color: '#c9d3e3', textShadow: '0 2px 10px rgba(0,0,0,0.9)'}}>{sub}</div> : null}
    </div>
  );
};

/** Subtle top/bottom gradients for legibility */
export const Grad: React.FC = () => (
  <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(3,8,18,0.55) 0%, rgba(3,8,18,0) 18%, rgba(3,8,18,0) 55%, rgba(3,8,18,0.7) 100%)'}} />
);

/** Outro source line (final 4 s); top-left area intentionally left empty for agency logo */
export const Source: React.FC = () => {
  const frame = useCurrentFrame();
  const a = prog(frame, Math.round(56.9 * FPS), Math.round(57.5 * FPS), easeOut);
  if (a <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 60, right: 160, top: 1250, opacity: a, display: 'flex', justifyContent: 'center'}}>
      <div style={{fontFamily: font, fontWeight: 600, fontSize: 36, color: '#d6e0f0', padding: '12px 26px', borderTop: '2px solid rgba(255,255,255,0.35)', letterSpacing: 0.5}}>Дереккөз: прокуратура мәліметі</div>
    </div>
  );
};
