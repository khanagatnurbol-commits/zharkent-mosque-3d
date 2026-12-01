import React from 'react';
import {Composition, Still} from 'remotion';
import {Main} from './Main';
import {Thumbnail} from './Thumbnail';
import {Outro} from './Outro';
import {Insets} from './Insets';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={2700} fps={30} width={1080} height={1920} />
    <Composition id="Outro" component={Outro} durationInFrames={195} fps={30} width={1080} height={1920} />
    <Composition id="Insets" component={Insets} durationInFrames={2700} fps={30} width={1080} height={1920} />
    <Still id="Thumb" component={Thumbnail} width={1080} height={1920} />
  </>
);
