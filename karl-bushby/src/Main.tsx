import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import React from 'react';
import {AbsoluteFill, Composition, registerRoot} from 'remotion';
import {Globe} from './Globe';
import {KzBanner, Banners, Calendar, Cards, Grade, Hud, Legend, Logo, MapLabels, Stats, Subtitles, UsInset, clamp, useT} from './Overlays';
import {EndCard, FinalStats, Hook, Home} from './Scenes';
import {Cover} from './Cover';
import {CoverIG} from './CoverIG';

const Main: React.FC = () => {
  const t = useT();
  // globe hidden during the home photos and behind the opening "then/now" split
  const globeO = t > 70.2 && t < 75.9 ? 0 : 1;
  const dim = t > 77.5 && t < 81.5 ? 0.25 : 0;
  return (
    <AbsoluteFill style={{background: '#02040a'}}>
      <Globe opacity={globeO} />
      <AbsoluteFill style={{background: '#000', opacity: dim}} />
      <Grade />
      <MapLabels />
      <Cards />
      <Stats />
      <Banners />
      <Calendar />
      <UsInset />
      <KzBanner />
      <Legend />
      <Hook />
      <Home />
      <FinalStats />
      <EndCard />
      <Hud />
      <Subtitles />
      <Logo />
    </AbsoluteFill>
  );
};

const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={2700} fps={30} width={1080} height={1920} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="CoverIG" component={CoverIG} durationInFrames={1} fps={30} width={1080} height={1440} />
  </>
);

registerRoot(Root);
