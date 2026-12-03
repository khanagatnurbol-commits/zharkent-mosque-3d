import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {C, CameraRig, CamKey, Text3D, RoomEnv, Dust, CamSpace, prog, sec, FPS, easeOut, rand} from '../common';
import {Effects} from '../Effects';
import {useDocTexture} from '../textures';
import {Scales} from './S5Court';
import map from '../../public/kz_map.json';

const MapGhost: React.FC<{t: number}> = ({t}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    map.kaz[0].forEach(([x, y]: number[], i: number) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.5, bevelEnabled: false});
    g.center();
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={[0, 1.0, -14]} rotation={[-0.25, Math.sin(t * 0.3) * 0.15, 0]} scale={0.62}>
      <meshPhysicalMaterial color="#1d3a66" emissive="#2a5bb0" emissiveIntensity={0.5} metalness={0.4} roughness={0.35} transparent opacity={0.75} />
    </mesh>
  );
};

const Docs: React.FC<{t: number}> = ({t}) => {
  const a = useDocTexture('plain', 4), b = useDocTexture('finance', 9);
  return (
    <group>
      {new Array(10).fill(0).map((_, i) => (
        <mesh key={i} position={[(rand(i) - 0.5) * 9, -3 + rand(i + 3) * 8 + t * 0.25, -6 - rand(i + 6) * 6]} rotation={[rand(i + 1) + t * 0.2, rand(i + 2) * 3 + t * 0.15, 0]} scale={[0.75, 1, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial map={i % 2 ? a : b} emissiveMap={i % 2 ? a : b} emissive="#ffffff" emissiveIntensity={0.25} side={THREE.DoubleSide} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
};

export const S7Outro: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const keys: CamKey[] = [
    {f: 0, p: [0, 0.4, 9], t: [0, 0.6, 0], fov: 40},
    {f: sec(4.5), p: [0, 0.6, 7.8], t: [0, 0.7, 0], fov: 40},
  ];
  const lines: {s: string; c: string; size: number; y: number}[] = [
    {s: 'ЖАЛҒАН ЖҰМЫСҚА', c: C.white, size: 0.4, y: 2.6},
    {s: 'ОРНАЛАСТЫРУ:', c: C.white, size: 0.4, y: 1.95},
    {s: 'МИЛЛИОНДАҒАН', c: C.red, size: 0.44, y: 1.05},
    {s: 'ШЫҒЫН', c: C.red, size: 0.7, y: 0.2},
  ];
  return (
    <>
      <color attach="background" args={['#061633']} />
      <fog attach="fog" args={['#061633', 8, 30]} />
      <RoomEnv intensity={0.4} />
      <CameraRig keys={keys} drift={0.03} />
      <hemisphereLight args={['#8fb0f0', '#061633', 0.7]} />
      <directionalLight position={[3, 6, 8]} intensity={1.6} />
      <MapGhost t={t} />
      <Docs t={t} />
      <Scales position={[2.6, -3.4, -4]} tilt={Math.sin(t) * 0.05} scale={1.6} />
      <CamSpace distance={12}>
        {lines.map((l, i) => {
          const k = prog(f, sec(0.15 + i * 0.18), sec(0.75 + i * 0.18), easeOut);
          return k > 0 ? (
            <group key={i} position={[0, l.y - (1 - k) * 0.4, 0]} rotation={[(1 - k) * -1.0, 0, 0]} scale={[1, k, 1]}>
              <Text3D text={l.s} size={l.size} depth={0.25} color={l.c} side={l.c === C.red ? C.redDark : '#8aa3c8'} emissive={l.c === C.red ? '#ff1030' : '#ffffff'} emissiveIntensity={l.c === C.red ? 0.4 : 0.08} />
            </group>
          ) : null;
        })}
        <pointLight position={[0, 2, 4]} intensity={6} distance={12} />
      </CamSpace>
      <Dust count={300} spread={[16, 12, 10]} center={[0, 1, -4]} size={0.04} opacity={0.4} />
      <Effects dist={12} focus={[0, 0, 0]} bokeh={2.5} range={3} bloom={0.9} />
    </>
  );
};
