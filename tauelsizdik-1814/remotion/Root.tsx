import React from 'react';
import {Composition, Still} from 'remotion';
import {Video} from './Video';
import {FPS, TOTAL} from './timeline';

export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Video} durationInFrames={Math.ceil(TOTAL * FPS)} fps={FPS} width={1080} height={1920} />
  </>
);
