import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Subtitles} from './lib/Subtitles';
import {C, FONT_BODY, FONT_HEAD} from './lib/theme';
import {lerp} from './lib/ui';

// 6 s outro appended after the 90 s film (starts at t = 90 s)
export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const o = lerp(f, 0, 18, 0, 1);
  const nick = lerp(f, 14, 32, 0, 1);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Img src={staticFile('outro_bg.jpg')} style={{width: 1080, height: 1920, filter: `blur(${lerp(f, 0, 30, 0, 34)}px) brightness(${lerp(f, 0, 30, 1, 0.32)})`, transform: 'scale(1.05)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 860, textAlign: 'center', opacity: nick, transform: `translateY(${(1 - nick) * 20}px)`}}>
        <div style={{fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 64, color: C.white, letterSpacing: 1, textShadow: '0 3px 18px rgba(0,0,0,0.8)'}}>@qanagat_nurbol</div>
        <div style={{width: 120 * nick, height: 4, background: C.gold, margin: '22px auto 0', borderRadius: 2}} />
        <div style={{fontFamily: FONT_BODY, fontWeight: 500, fontSize: 30, color: 'rgba(255,255,255,0.85)', marginTop: 22, opacity: lerp(f, 30, 45, 0, 1)}}>
          Тіркеліңіз · Лайк басыңыз · Пікір қалдырыңыз
        </div>
      </div>
      <AbsoluteFill style={{opacity: o}}><Subtitles offset={90} /></AbsoluteFill>
    </AbsoluteFill>
  );
};
