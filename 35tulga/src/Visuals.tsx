import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT, clamp} from './theme';

// Желбіреген ту: суретті тік жолақтарға бөліп, синуспен толқыту
export const WavingFlag: React.FC<{src: string; w: number; h: number; t: number; strips?: number}> = ({src, w, h, t, strips = 36}) => {
  const sw = w / strips;
  return (
    <div style={{position: 'relative', width: w, height: h * 1.15}}>
      {Array.from({length: strips}).map((_, i) => {
        const ph = i / strips;
        const dy = Math.sin(t * 4.2 - ph * 7) * 10 * ph;
        const shade = 0.82 + 0.18 * Math.cos(t * 4.2 - ph * 7);
        return (
          <div key={i} style={{position: 'absolute', left: i * sw, top: h * 0.07 + dy, width: sw + 1, height: h, overflow: 'hidden', filter: `brightness(${shade})`}}>
            <Img src={staticFile(src)} style={{position: 'absolute', left: -i * sw, top: 0, width: w, height: h}} />
          </div>
        );
      })}
    </div>
  );
};

// Ноталар: Әнұран тақырыбына арналған графика
export const Notes: React.FC<{w: number; h: number; t: number}> = ({w, h, t}) => (
  <div style={{width: w, height: h, position: 'relative', background: 'linear-gradient(135deg,#0b2a5e,#041027)', overflow: 'hidden'}}>
    {[0, 1, 2, 3, 4].map((i) => (
      <div key={i} style={{position: 'absolute', left: 20, right: 20, top: h * 0.3 + i * 16, height: 2, background: 'rgba(255,223,126,0.6)'}} />
    ))}
    {Array.from({length: 9}).map((_, i) => {
      const x = 50 + i * ((w - 90) / 9), y = h * 0.3 + ((i * 37) % 64) - 6 + Math.sin(t * 2 + i) * 3;
      return <div key={i} style={{position: 'absolute', left: x, top: y, fontSize: 44, color: C.gold2, fontFamily: 'serif', opacity: clamp(t * 2 - i * 0.15), textShadow: '0 0 10px rgba(255,200,80,0.7)'}}>{i % 3 === 0 ? '♫' : '♩'}</div>;
    })}
  </div>
);

// Алтын медаль (3D)
export const Medal: React.FC<{size: number; t: number; label: string}> = ({size, t, label}) => (
  <div style={{width: size, height: size * 1.3, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <div style={{width: size * 0.36, height: size * 0.42, background: 'linear-gradient(90deg,#00afca 0 33%,#ffd23f 33% 66%,#00afca 66%)', clipPath: 'polygon(0 0,100% 0,70% 100%,30% 100%)'}} />
    <div style={{width: size * 0.82, height: size * 0.82, marginTop: -6, borderRadius: '50%', transform: `scaleX(${Math.cos((Math.sin(t * 1.4) * 28 * Math.PI) / 180)})`,
      background: 'radial-gradient(circle at 35% 30%,#fff6c9,#f5c542 35%,#b9800f 75%,#7a4f05)', boxShadow: '0 10px 30px rgba(0,0,0,0.5), inset 0 0 0 6px rgba(255,240,180,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: FONT, fontWeight: 900, color: '#6b4300', fontSize: size * 0.1, padding: 12, lineHeight: 1.1}}>{label}</div>
  </div>
);

// Құжат/тақырып карточкасы (шынайы фото жоқ жерде — ойдан фото емес, ақпараттық графика)
export const DocCard: React.FC<{w: number; h: number; t: number; title: string; sub?: string; big?: string}> = ({w, h, t, title, sub, big}) => (
  <div style={{width: w, height: h, position: 'relative', overflow: 'hidden', background: 'linear-gradient(160deg,#f6ecd2,#e2cf9f)', padding: 18, boxSizing: 'border-box', fontFamily: FONT}}>
    <div style={{position: 'absolute', inset: 8, border: '2px solid rgba(120,80,10,0.5)', borderRadius: 6}} />
    {big && <div style={{fontWeight: 900, fontSize: 44, color: '#0b3c8c', textAlign: 'center', marginTop: 6}}>{big}</div>}
    <div style={{fontWeight: 800, fontSize: 19, color: '#3b2a05', textAlign: 'center', marginTop: big ? 6 : 26, lineHeight: 1.25}}>{title}</div>
    {sub && <div style={{fontWeight: 600, fontSize: 16, color: '#6b4c10', textAlign: 'center', marginTop: 8}}>{sub}</div>}
    {[0, 1, 2].map((i) => <div key={i} style={{height: 4, margin: '10px 30px 0', background: 'rgba(80,60,20,0.18)', width: `${clamp(t * 1.5 - i * 0.3) * 80}%`}} />)}
  </div>
);
export const Formula: React.FC<{w: number; h: number; t: number}> = ({w, h, t}) => (
  <div style={{width: w, height: h, background: 'linear-gradient(135deg,#06203f,#0b3c6c)', color: '#dff4ff', fontFamily: 'serif', fontStyle: 'italic', position: 'relative', overflow: 'hidden'}}>
    {['[x, y] = xy − yx', 'a∘(b∘c) − (a∘b)∘c', '∂²f / ∂x∂y', 'Σ (−1)ⁱ dᵢ', 'H²(L, M)'].map((s, i) => (
      <div key={i} style={{position: 'absolute', left: 20 + (i % 2) * 60, top: 18 + i * 40, fontSize: 30, opacity: clamp(t * 2 - i * 0.25), textShadow: '0 0 12px rgba(127,216,255,0.6)'}}>{s}</div>
    ))}
  </div>
);
