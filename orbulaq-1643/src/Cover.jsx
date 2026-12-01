import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {GOLD, GOLD2, SANS, SERIF, Logo, FilmLook, Rays} from './ui';
export const Cover = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Img src={staticFile('orb/cover_bg.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.12) saturate(1.1)'}} />
    <Rays x={860} y={780} color="255,190,130" strength={0.45} />
    <AbsoluteFill style={{background: 'linear-gradient(180deg,rgba(0,0,0,.15) 0%,rgba(0,0,0,0) 30%,rgba(0,0,0,.35) 60%,rgba(0,0,0,.85) 100%)'}} />
    <FilmLook grain={0.04} />
    <Logo />
    <div style={{position: 'absolute', top: 380, left: 50, right: 50, textAlign: 'center', fontFamily: SANS, fontWeight: 900, lineHeight: 0.98, textShadow: '0 6px 30px rgba(0,0,0,.85), 0 0 4px rgba(0,0,0,.9)'}}>
      <div style={{fontSize: 210, color: GOLD2, letterSpacing: -4}}>600</div>
      <div style={{fontSize: 96, color: '#fff', letterSpacing: 6}}>САРБАЗ</div>
      <div style={{fontSize: 92, color: '#fff', marginTop: 34}}><span style={{color: GOLD2}}>50 МЫҢ</span> ӘСКЕРДІ</div>
      <div style={{fontSize: 92, color: '#fff', marginTop: 10}}>ҚАЛАЙ ТОҚТАТТЫ?</div>
    </div>
    <div style={{position: 'absolute', bottom: 330, left: 0, right: 0, textAlign: 'center'}}>
      <div style={{height: 3, width: 520, margin: '0 auto 26px', background: `linear-gradient(90deg,transparent,${GOLD},transparent)`}} />
      <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 92, letterSpacing: 6, color: GOLD2, textShadow: '0 4px 24px rgba(0,0,0,.9)'}}>ОРБҰЛАҚ — 1643</div>
    </div>
  </AbsoluteFill>
);
