import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Globe} from './Globe';

const FONT = 'Montserrat, sans-serif';
const GOLD = '#ffc93c';
const sh = '0 6px 30px rgba(0,0,0,0.95), 0 2px 6px rgba(0,0,0,0.9)';

// Instagram grid shows the centre 3:4 (y 240–1680): keep all key text inside it.
export const Cover: React.FC = () => (
  <AbsoluteFill style={{background: '#02040a', fontFamily: FONT}}>
    {/* globe with the full 28-year route */}
    <div style={{position: 'absolute', inset: 0, transform: 'translateY(-330px) scale(1.5)', transformOrigin: '50% 47%'}}>
      <Globe time={79.5} />
    </div>
    {/* Karl, 2026 (Hullian111, CC BY-SA 4.0) */}
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 1000, overflow: 'hidden', WebkitMaskImage: 'linear-gradient(transparent 0%, black 32%)', maskImage: 'linear-gradient(transparent 0%, black 32%)'}}>
      <Img src={staticFile('photos/portrait.jpg')} style={{position: 'absolute', left: 90, width: 900, top: -40, height: 1352, objectFit: 'cover', objectPosition: '50% 18%', filter: 'contrast(1.08) saturate(1.05)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(#02040a 0%, rgba(2,4,10,0.7) 14%, rgba(2,4,10,0.15) 34%, rgba(2,4,10,0) 45%, rgba(2,4,10,0.2) 70%, rgba(2,4,10,0.92) 100%)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #02040a 0%, rgba(2,4,10,0) 22%, rgba(2,4,10,0) 78%, #02040a 100%)'}} />
    </div>
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.6) 100%)'}} />

    <Img src={staticFile('logo.png')} style={{position: 'absolute', left: 420, top: 140, width: 240, height: 76, objectFit: 'contain'}} />

    {/* title */}
    <div style={{position: 'absolute', left: 50, right: 50, top: 300, textAlign: 'center'}}>
      <div style={{display: 'inline-block', background: GOLD, color: '#111', fontWeight: 900, fontSize: 34, letterSpacing: 4, padding: '8px 22px', borderRadius: 8}}>1998 → 2026</div>
      <div style={{fontWeight: 900, fontSize: 210, lineHeight: 0.95, color: GOLD, textShadow: sh, marginTop: 18, letterSpacing: -2, whiteSpace: 'nowrap'}}>28 ЖЫЛ</div>
      <div style={{fontWeight: 900, fontSize: 82, lineHeight: 1.02, color: 'white', textShadow: sh, letterSpacing: 1}}>БОЙЫ ҮЙІНЕ</div>
      <div style={{fontWeight: 900, fontSize: 82, lineHeight: 1.02, color: 'white', textShadow: sh, letterSpacing: 1}}>ҚАЙТПАҒАН АДАМ</div>
    </div>

    {/* stats strip */}
    <div style={{position: 'absolute', left: 60, right: 60, top: 1430, display: 'flex', justifyContent: 'center', gap: 14}}>
      {[['50 000', 'КМ'], ['4', 'ҚҰРЛЫҚ'], ['🇰🇿', 'ҚАЗАҚСТАН АРҚЫЛЫ']].map(([a, b]) => (
        <div key={b} style={{background: 'rgba(6,12,24,0.8)', border: '1px solid rgba(255,201,60,0.55)', borderRadius: 18, padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap'}}>
          {a === '🇰🇿' ? (
            <Img src={staticFile('flags/kz.svg')} style={{width: 54, height: 40, borderRadius: 5, objectFit: 'cover'}} />
          ) : (
            <span style={{fontWeight: 900, fontSize: 40, color: GOLD}}>{a}</span>
          )}
          <span style={{fontWeight: 800, fontSize: 21, color: 'white', letterSpacing: 1}}>{b}</span>
        </div>
      ))}
    </div>
    <div style={{position: 'absolute', left: 0, right: 0, top: 1560, textAlign: 'center', fontWeight: 800, fontSize: 34, color: 'white', textShadow: sh}}>
      Карл Бушби · Чили → Англия
    </div>
    <div style={{position: 'absolute', left: 0, right: 0, top: 1745, textAlign: 'center', fontWeight: 700, fontSize: 30, color: 'rgba(255,255,255,0.85)'}}>@qanagat_nurbol</div>
  </AbsoluteFill>
);
