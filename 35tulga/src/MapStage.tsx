import React from 'react';
import {AbsoluteFill} from 'remotion';
import mapData from '../assets/maps/regions_video.json';
import {C, STAGE, clamp} from './theme';
import {Cam} from './camera';

// 3D карта: облыс шекаралары (geokz 2024), көлбеу жазықтық + қалыңдық
export const MapStage: React.FC<{cam: Cam; active?: string | null; activeK?: number; opacity?: number; t: number}> = ({cam, active, activeK = 0, opacity = 1, t}) => {
  const W = 620, H = 340;
  const tx = STAGE.x - cam.cx * cam.s, ty = STAGE.y - cam.cy * cam.s;
  const layers = 7;
  return (
    <AbsoluteFill style={{perspective: STAGE.persp, perspectiveOrigin: `${STAGE.x}px ${STAGE.y}px`, opacity}}>
      <AbsoluteFill style={{transform: `rotateX(${cam.tilt}deg)`, transformOrigin: `${STAGE.x}px ${STAGE.y}px`}}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}
          style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${cam.s})`}}>
          <defs>
            <linearGradient id="land" x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0" stopColor="#1a4d9e" />
              <stop offset="1" stopColor="#0c2b62" />
            </linearGradient>
            <linearGradient id="goldfill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffe08a" />
              <stop offset="0.5" stopColor="#f2b829" />
              <stop offset="1" stopColor="#b07a10" />
            </linearGradient>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={2.2 / Math.sqrt(cam.s)} result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {/* қалыңдық (бүйір қабырға) */}
          {Array.from({length: layers}).map((_, i) => (
            <path key={i} d={mapData.outline} fill={i === layers - 1 ? '#020a1c' : '#06204d'}
              transform={`translate(0 ${(layers - i) * 0.9 * (1.62 / cam.s) ** 0.35})`} opacity={0.9} />
          ))}
          {/* сыртқы жарқыл */}
          <path d={mapData.outline} fill="none" stroke={C.sky} strokeOpacity={0.35} strokeWidth={9} vectorEffect="non-scaling-stroke" style={{filter: 'blur(6px)'}} />
          {mapData.regions.map((r: any) => (
            <path key={r.pcode} d={r.path} fill="url(#land)" stroke="#7fc9ff" strokeOpacity={0.55} strokeWidth={1.1}
              vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          ))}
          {/* ендік/бойлық торы әсері */}
          <path d={mapData.outline} fill="none" stroke="#bfe8ff" strokeWidth={2.4} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          {active && mapData.regions.filter((r: any) => r.pcode === active).map((r: any) => (
            <g key={r.pcode} opacity={clamp(activeK)}>
              <path d={r.path} fill="url(#goldfill)" fillOpacity={0.42 + 0.08 * Math.sin(t * 3)} />
              <path d={r.path} fill="none" stroke={C.gold2} strokeWidth={3.2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" filter="url(#glow)" />
            </g>
          ))}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
