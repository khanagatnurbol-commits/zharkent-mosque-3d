import React from 'react';
import {Composition} from 'remotion';
import {Test} from './Test';
import {Main} from './Main';
import {Cover} from './Cover';
export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={2400} fps={30} width={1080} height={1920} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="Test" component={Test as any} durationInFrames={30} fps={30} width={1080} height={960}
      defaultProps={{kind: 'arshaty', time: 15 * 60 + 12, pos: [0, 40, 0], tgt: [-3000, 300, 2500], fov: 55, h: 960}} />
  </>
);
