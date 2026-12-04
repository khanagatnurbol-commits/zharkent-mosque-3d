import React from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import './theme';
import {clamp, prog} from './theme';
import {MapStage} from './MapStage';
import {camAt, currentIndex, P, project, FIN0, segStart, FLY} from './camera';
import {PersonOverlay} from './Person';
import {IntroOverlay, FinaleOverlay, Dot} from './IntroFinale';
import {Logo, Subtitles} from './ui';

export const Main: React.FC = () => {
  const f = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = f / fps;
  const cam = camAt(t);
  const i = currentIndex(t);
  const globeO = 1 - prog(t, 4.0, 0.9);
  const mapO = prog(t, 3.9, 1.0);
  const active = i >= 0 ? P[i].region : null;
  const activeK = i >= 0 ? prog(t - segStart(i), FLY * 0.6, 0.4) * (1 - prog(t, (i < 34 ? segStart(i + 1) : FIN0) - 0.1, 0.3)) : 0;
  const finDim = t >= FIN0 ? 1 - 0.55 * prog(t, FIN0 + 0.2, 0.6) * (1 - prog(t, FIN0 + 4.5, 1.5)) : 1;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #0b2a5e 0%, #041027 55%, #020815 100%)'}}>
      <MapStage cam={cam} active={active} activeK={activeK} opacity={mapO * finDim} t={t} />
      {/* бұрын көрсетілген нүктелер сақталады */}
      {i >= 0 && P.slice(0, i).map((p, j) => {
        const q = project(p.x + p.dx, p.y + p.dy, cam);
        return <Dot key={j} x={q.x} y={q.y} r={7} o={0.95} glow={1} />;
      })}
      {globeO > 0 && <Sequence durationInFrames={Math.ceil(5 * fps)}><AbsoluteFill style={{opacity: globeO}}>
        <OffthreadVideo src={staticFile('videos/globe_intro.mp4')} muted /></AbsoluteFill></Sequence>}
      {/* төменгі бөлікті оқылатын ету */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(2,8,21,0.85) 0%, rgba(2,8,21,0) 17%, rgba(2,8,21,0) 52%, rgba(2,8,21,0.82) 62%, rgba(2,8,21,0.95) 100%)', opacity: mapO}} />
      <IntroOverlay t={t} cam={cam} />
      {i >= 0 && <PersonOverlay i={i} t={t} cam={cam} />}
      <FinaleOverlay t={t} cam={cam} dur={durationInFrames / fps} />
      <Logo t={t} />
      <Subtitles t={t} />
    </AbsoluteFill>
  );
};
