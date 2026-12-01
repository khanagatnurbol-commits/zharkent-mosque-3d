import React from 'react';
import {AbsoluteFill} from 'remotion';
import {PhotoCard} from './PhotoCard';

// Transparent overlay layer composited over the rendered film (global frame numbers)
const W = 330, H = 220, X = 1080 - 170 - W, Y = 300;
const CARDS = [
  {src: 'photos/ushtogay.jpg', title: 'ШЫНАЙЫ СУРЕТ', credit: 'WorldView-1 · 2012 · © DigitalGlobe', start: 466, end: 828},
  {src: 'photos/triradial.jpg', title: 'ШЫНАЙЫ СУРЕТ', credit: '2010 · © DigitalGlobe · Google Earth', start: 840, end: 1010},
  {src: 'photos/bigcross.jpg', title: 'ШЫНАЙЫ СУРЕТ', credit: 'WorldView-1 · 2014 · © DigitalGlobe', start: 1022, end: 1157},
  {src: 'photos/smallcross.jpg', title: 'ШЫНАЙЫ СУРЕТ', credit: 'Спутник · Google Earth', start: 1168, end: 1273},
  {src: 'photos/ring.jpg', title: 'ШЫНАЙЫ СУРЕТ', credit: 'QuickBird-2 · 2012 · © DigitalGlobe', start: 1286, end: 1398},
];
export const Insets: React.FC = () => (
  <AbsoluteFill>
    {CARDS.map((c) => <PhotoCard key={c.src} {...c} x={X} y={Y} w={W} h={H} />)}
  </AbsoluteFill>
);
