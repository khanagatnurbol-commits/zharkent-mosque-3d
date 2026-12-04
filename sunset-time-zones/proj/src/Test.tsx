import React from 'react';
import {AbsoluteFill} from 'remotion';
import {VillageScene, Kind} from './VillageScene';
export const Test: React.FC<{kind: Kind; time: number; pos: number[]; tgt: number[]; fov: number; h: number; abs?: boolean}> = (p) => (
  <AbsoluteFill style={{background: '#000'}}>
    <VillageScene kind={p.kind} time={p.time} width={1080} height={p.h}
      cam={(t) => {
        const gy = p.abs ? 0 : t.at(p.pos[0], p.pos[2]);
        const ty = p.abs ? 0 : t.at(p.tgt[0], p.tgt[2]);
        return {pos: [p.pos[0], gy + p.pos[1], p.pos[2]], target: [p.tgt[0], ty + p.tgt[1], p.tgt[2]], fov: p.fov};
      }}
      overlay={({project, sun}) => {
        const d = sun.dir, az = sun.az * Math.PI / 180;
        const [x, y] = project([Math.sin(az) * 60000, 0 + (p.abs ? 0 : 0), -Math.cos(az) * 60000]);
        return <div style={{position: 'absolute', left: 10, top: 10, color: '#0f0', font: '28px monospace'}}>alt {sun.alt.toFixed(2)} az {sun.az.toFixed(1)} hz@{x.toFixed(0)},{y.toFixed(0)}</div>;
      }} />
  </AbsoluteFill>
);
