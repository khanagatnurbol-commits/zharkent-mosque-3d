import React, {useMemo} from 'react';
import * as THREE from 'three';
import {seeded} from '../lib/three-utils';

/** Procedural steppe ground texture (deterministic) */
export const useSteppeTexture = (warm = 0) =>
  useMemo(() => {
    const N = 1024, cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const ctx = cv.getContext('2d')!;
    const r = seeded(11);
    ctx.fillStyle = warm ? '#9a8152' : '#8d8152';
    ctx.fillRect(0, 0, N, N);
    for (let i = 0; i < 26000; i++) {
      const x = r() * N, y = r() * N, s = 1 + r() * 3.5;
      const t = r();
      ctx.fillStyle = t < 0.4 ? 'rgba(120,112,64,0.55)' : t < 0.7 ? 'rgba(176,150,96,0.5)' : t < 0.9 ? 'rgba(92,92,52,0.5)' : 'rgba(205,185,140,0.45)';
      ctx.fillRect(x, y, s, s * (1 + r() * 2));
    }
    for (let i = 0; i < 90; i++) {
      const x = r() * N, y = r() * N, rad = 20 + r() * 80;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, r() < 0.5 ? 'rgba(70,70,40,0.25)' : 'rgba(200,175,120,0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(warm ? 400 : 60, warm ? 400 : 60);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [warm]);

const robeGeo = new THREE.LatheGeometry([new THREE.Vector2(0.0, 0), new THREE.Vector2(0.34, 0), new THREE.Vector2(0.27, 0.8), new THREE.Vector2(0.21, 1.42), new THREE.Vector2(0.0, 1.46)], 14);
const headGeo = new THREE.SphereGeometry(0.13, 14, 10);
const hatGeo = new THREE.ConeGeometry(0.16, 0.26, 12);
const armGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.62, 6);
const basketGeo = new THREE.CylinderGeometry(0.22, 0.17, 0.25, 10);

const ROBES = ['#6b4a2f', '#4f4130', '#7a5c3a', '#5d3b2a', '#3f3a2c', '#806246'];

/** A simple human figure (~1.65 m) – deliberately plain, documentary-reconstruction style */
export const Person: React.FC<{x: number; z: number; rot: number; phase: number; carry?: boolean; seed: number; bend?: number}> = ({x, z, rot, phase, carry, seed, bend = 0}) => {
  const c = ROBES[seed % ROBES.length];
  const sw = Math.sin(phase) * 0.5;
  return (
    <group position={[x, Math.abs(Math.sin(phase)) * 0.04, z]} rotation={[0, rot, 0]}>
      <group rotation={[bend, 0, 0]}>
        <mesh geometry={robeGeo} castShadow><meshStandardMaterial color={c} roughness={1} /></mesh>
        <mesh geometry={headGeo} position={[0, 1.56, 0]} castShadow><meshStandardMaterial color="#b98a62" roughness={0.9} /></mesh>
        <mesh geometry={hatGeo} position={[0, 1.72, 0]} castShadow><meshStandardMaterial color={seed % 2 ? '#3a2c20' : '#d8cdb5'} roughness={1} /></mesh>
        <mesh geometry={armGeo} position={[0.27, 1.1, 0]} rotation={[carry ? -0.9 : sw, 0, 0.15]} castShadow><meshStandardMaterial color={c} /></mesh>
        <mesh geometry={armGeo} position={[-0.27, 1.1, 0]} rotation={[carry ? -0.9 : -sw, 0, -0.15]} castShadow><meshStandardMaterial color={c} /></mesh>
        {carry && <mesh geometry={basketGeo} position={[0, 1.05, 0.38]} castShadow><meshStandardMaterial color="#8c6a3c" roughness={1} /></mesh>}
      </group>
    </group>
  );
};

export const Stake: React.FC<{x: number; z: number}> = ({x, z}) => (
  <mesh position={[x, 0.6, z]} castShadow>
    <cylinderGeometry args={[0.04, 0.05, 1.2, 6]} />
    <meshStandardMaterial color="#5a4128" roughness={1} />
  </mesh>
);

export const Rope: React.FC<{pts: [number, number, number][]; opacity?: number}> = ({pts, opacity = 1}) => {
  const g = useMemo(() => new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), [JSON.stringify(pts)]);
  // @ts-ignore
  return <line geometry={g}><lineBasicMaterial color="#e9dcc0" transparent opacity={opacity} /></line>;
};
