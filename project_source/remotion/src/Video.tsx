import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, Sequence, useCurrentFrame, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {W, H, sec} from './common';
import {FontGate} from './FontGate';
import {Badge, Subtitles, Caption, Grad, Source} from './overlay/Overlay';
import {S1City} from './scenes/S1City';
import {S2Office} from './scenes/S2Office';
import {S3Docs} from './scenes/S3Docs';
import {S4Payments} from './scenes/S4Payments';
import {S5Court} from './scenes/S5Court';
import {S6Map} from './scenes/S6Map';
import {S7Outro} from './scenes/S7Outro';

const XF = 14; // crossfade frames
export const SCENES: {C: React.FC; a: number; b: number}[] = [
  {C: S1City, a: 0, b: 7.0},
  {C: S2Office, a: 7.0, b: 19.0},
  {C: S3Docs, a: 19.0, b: 30.6},
  {C: S4Payments, a: 30.6, b: 37.0},
  {C: S5Court, a: 37.0, b: 46.0},
  {C: S6Map, a: 46.0, b: 56.0},
  {C: S7Outro, a: 56.0, b: 60.0},
];

const Fade: React.FC<{children: React.ReactNode; first: boolean}> = ({children, first}) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, XF], [0, 1], {extrapolateRight: 'clamp'});
  const s = first ? 1 : interpolate(f, [0, XF], [1.04, 1], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{opacity: o, transform: `scale(${s})`}}>{children}</AbsoluteFill>;
};

export const SceneCanvas: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas
    width={W}
    height={H}
    shadows
    dpr={1}
    gl={{antialias: false, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0, powerPreference: 'high-performance'}}
    camera={{fov: 40, near: 0.1, far: 1200, position: [0, 0, 10]}}
  >
    {children}
  </ThreeCanvas>
);

export const SceneOnly: React.FC<{index: number}> = ({index}) => {
  const {C: Comp} = SCENES[index];
  return (
    <SceneCanvas>
      <Comp />
    </SceneCanvas>
  );
};

export const Video: React.FC = () => (
  <FontGate>
    <AbsoluteFill style={{backgroundColor: '#061020'}}>
      {SCENES.map((s, i) => {
        const from = sec(s.a);
        const dur = sec(s.b) - from + (i < SCENES.length - 1 ? XF : 0);
        return (
          <Sequence key={i} from={from} durationInFrames={dur} name={`Scene ${i + 1}`}>
            <Fade first={i === 0}>
              <SceneCanvas>
                <s.C />
              </SceneCanvas>
            </Fade>
          </Sequence>
        );
      })}
      <Grad />
      {/* Scene 1 */}
      <Caption text="Мемлекетке келтірілген шығын" from={1.6} to={6.8} y={1180} red />
      {/* Scene 2 */}
      <Caption text="Жалған жұмысқа орналастыру" from={12.0} to={15.9} y={1180} red />
      <Caption text="Іс жүзінде жұмыс істемеген" from={16.4} to={18.9} y={1180} red />
      {/* Scene 3 */}
      <Caption text="Электрондық цифрлық қолтаңба" from={19.6} to={24.4} y={1180} />
      <Caption text="Жалған еңбек қатынастары" from={24.7} to={29.1} y={1180} red />
      <Caption text="Зейнетақы жарналары" from={29.5} to={30.9} y={1180} />
      {/* Scene 4 */}
      <Caption text="Заңсыз операциялар" from={32.3} to={34.4} y={1180} red />
      {/* Scene 5 */}
      <Caption text="Бас бостандығынан айыру" from={38.2} to={41.6} y={1180} />
      <Caption text="Жазаны өтеу кейінге қалдырылды" from={42.4} to={45.8} y={1180} />
      {/* Scene 6 */}
      <Caption text="Ұқсас жағдай: Павлодар облысы" from={47.8} to={55.7} y={300} />
      <Source />
      <Badge />
      <Subtitles />
    </AbsoluteFill>
  </FontGate>
);
