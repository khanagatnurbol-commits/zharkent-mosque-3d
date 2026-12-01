import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Terrain} from './Terrain';
import {SHOTS, PATHS} from './shots';
export const SKY = {
  dawn: 'linear-gradient(180deg,#30476b 0%,#9a7f8e 35%,#f2b98a 52%,#f7d6b0 60%)',
  day: 'linear-gradient(180deg,#5d86b3 0%,#a9bfd3 40%,#d6dde2 58%)',
  fog: 'linear-gradient(180deg,#8d9399 0%,#b9b9b3 45%,#c8c6be 60%)',
  gold: 'linear-gradient(180deg,#46527a 0%,#c08a63 38%,#f0c58f 52%,#f5dcb4 60%)',
  sunset: 'linear-gradient(180deg,#222c4d 0%,#83536a 32%,#e08a5a 48%,#f2c08a 58%)',
};
export const ShotComp = ({id}) => {
  const s = SHOTS[id];
  const paths = [];
  if (s.trench) paths.push({pts: PATHS.trench, color: '#f2c14e', width: 0.06, t: id === 'gorge' ? [0.2, 0.8] : null});
  if (s.arrows) PATHS[s.arrows].forEach((a) => paths.push({...a, width: 0.09, head: true}));
  return (
    <AbsoluteFill style={{background: SKY[s.sky]}}>
      <Terrain keys={s.keys} sun={s.sun} fog={s.fog} density={s.density} light={s.light} paths={paths} />
    </AbsoluteFill>
  );
};
