import React from 'react';
import {AbsoluteFill, Freeze} from 'remotion';
import {FontGate} from './FontGate';
import {SceneCanvas} from './Video';
import {S1City} from './scenes/S1City';
import {C} from './common';

/** Social cover: city + 3D loss figure, headline and reconstruction badge */
export const Thumbnail: React.FC = () => (
  <FontGate>
    <AbsoluteFill style={{background: '#061020'}}>
      <Freeze frame={200}>
        <SceneCanvas>
          <S1City />
        </SceneCanvas>
      </Freeze>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(3,8,18,0.75) 0%, rgba(3,8,18,0) 30%, rgba(3,8,18,0) 55%, rgba(3,8,18,0.92) 100%)'}} />
      <div style={{position: 'absolute', top: 240, left: 60, right: 60, fontFamily: 'Montserrat', fontWeight: 800, fontSize: 40, color: C.white, display: 'flex', gap: 14, alignItems: 'center'}}>
        <span style={{background: C.red, padding: '8px 16px', borderRadius: 6, fontSize: 32}}>ШЫМКЕНТ</span>
        <span style={{fontSize: 28, fontWeight: 700, opacity: 0.9, border: '1.5px solid rgba(255,255,255,0.4)', padding: '8px 14px', borderRadius: 6}}>3D реконструкция</span>
      </div>
      <div style={{position: 'absolute', left: 60, right: 60, top: 1230, fontFamily: 'Montserrat', textTransform: 'uppercase'}}>
        <div style={{fontWeight: 900, fontSize: 84, lineHeight: 1.05, color: C.white, textShadow: '0 4px 20px rgba(0,0,0,0.8)'}}>Жалған жұмысқа орналастыру</div>
        <div style={{marginTop: 26, fontWeight: 800, fontSize: 52, color: C.red, textShadow: '0 4px 20px rgba(0,0,0,0.8)'}}>Мемлекетке шығын</div>
      </div>
    </AbsoluteFill>
  </FontGate>
);
