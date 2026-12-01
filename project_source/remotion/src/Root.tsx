import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import {Thumbnail} from './Thumbnail';
import {W, H, FPS} from './common';
export const Root: React.FC = () => (
  <>
    <Composition id="News" component={Video} durationInFrames={60 * FPS} fps={FPS} width={W} height={H} />
    <Composition id="Thumb" component={Thumbnail} durationInFrames={1} fps={FPS} width={W} height={H} />
  </>
);
