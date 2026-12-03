import React from 'react';
import {Composition} from 'remotion';
import {Main, TOTAL} from './Main';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
export const Root: React.FC = () => (
  <>
    <Composition id="KZ35" component={Main} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  </>
);
