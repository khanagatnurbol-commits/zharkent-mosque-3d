import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT, clamp, easeOut} from './theme';
import timeline from '../data/timeline.json';

// көлемді алтын мәтін: артқы қабат — экструзия, алдыңғы — градиент
export const Gold3D: React.FC<{text: string; size: number; depth?: number; style?: React.CSSProperties; weight?: number; ls?: number}> = ({text, size, depth = 8, style, weight = 900, ls = 0}) => {
  const sh = Array.from({length: depth}).map((_, i) => `0 ${i + 1}px 0 ${i < depth - 2 ? '#8a5a06' : '#4a2f02'}`).join(',');
  const base: React.CSSProperties = {fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight: 1.05, letterSpacing: ls, whiteSpace: 'pre'};
  return (
    <div style={{position: 'relative', display: 'inline-block', ...style}}>
      <div style={{...base, color: '#8a5a06', textShadow: `${sh}, 0 ${depth + 6}px 18px rgba(0,0,0,0.6)`}}>{text}</div>
      <div style={{...base, position: 'absolute', left: 0, top: 0, background: 'linear-gradient(180deg,#fff4c2 0%,#ffd25a 38%,#f0a91c 62%,#ffe7a0 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'}}>{text}</div>
    </div>
  );
};

export const Logo: React.FC<{t: number}> = ({t}) => (
  <div style={{position: 'absolute', top: 112, left: 0, width: 1080, display: 'flex', justifyContent: 'center', opacity: clamp(t / 0.6)}}>
    <Img src={staticFile('logo/logo.png')} style={{width: 560, filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.6))'}} />
  </div>
);

// субтитр: сөйлем бөліктері (≤ 58 таңба), ағымдағы сөз алтынмен
type W = {line: string; text: string; start: number; end: number};
const chunks: {words: W[]; start: number; end: number}[] = [];
{
  const byLine: Record<string, W[]> = {};
  (timeline.words as W[]).forEach((w) => (byLine[w.line] = byLine[w.line] || []).push(w));
  Object.values(byLine).forEach((ws) => {
    let cur: W[] = [], len = 0;
    const flush = () => { if (cur.length) chunks.push({words: cur, start: cur[0].start, end: cur[cur.length - 1].end}); cur = []; len = 0; };
    ws.forEach((w, i) => {
      if (len + w.text.length > 58 && cur.length) flush();
      cur.push(w); len += w.text.length + 1;
      const endsSentence = /[.!?]$/.test(w.text);
      if (endsSentence && len > 25) flush();
    });
    flush();
  });
}
export const Subtitles: React.FC<{t: number}> = ({t}) => {
  const ch = chunks.find((c, i) => t >= c.start - 0.15 && t < (chunks[i + 1] ? Math.min(chunks[i + 1].start - 0.15, c.end + 0.6) : c.end + 0.6));
  if (!ch) return null;
  const a = easeOut((t - ch.start + 0.15) / 0.25);
  return (
    <div style={{position: 'absolute', left: 60, width: 860, top: 1398, height: 104, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{background: 'rgba(3,12,32,0.72)', border: '1px solid rgba(127,216,255,0.25)', borderRadius: 18, padding: '8px 20px', textAlign: 'center',
        fontFamily: FONT, fontWeight: 700, fontSize: 36, lineHeight: 1.25, color: C.white, opacity: a, transform: `translateY(${(1 - a) * 10}px)`, maxWidth: 860}}>
        {ch.words.map((w, i) => {
          const on = t >= w.start - 0.05;
          const cur = on && t < w.end + 0.1;
          return <span key={i} style={{color: cur ? C.gold2 : on ? '#ffffff' : 'rgba(255,255,255,0.55)'}}>{w.text}{i < ch.words.length - 1 ? ' ' : ''}</span>;
        })}
      </div>
    </div>
  );
};

// аты-жөнді енге сыйғызу
export const fitSize = (text: string, maxW: number, base: number, k = 0.6) => Math.min(base, maxW / (text.length * k));
