import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame} from 'remotion';
import {C, CameraRig, CamKey, Text3D, LightShaft, Dust, RoomEnv, prog, sec, FPS, easeOut, rand} from '../common';
import {Effects} from '../Effects';
import {SeatedWoman, FigureSilhouette, Desk, Chair} from '../characters';
import {useCardTexture, useDocTexture} from '../textures';

const Room: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <meshStandardMaterial color="#0e1420" roughness={0.3} metalness={0.3} />
    </mesh>
    {/* back wall with tall windows */}
    <mesh position={[0, 4, -10]} receiveShadow>
      <boxGeometry args={[40, 8, 0.3]} />
      <meshStandardMaterial color="#121822" roughness={0.9} />
    </mesh>
    {[-6, -3, 0, 3, 6, 9].map((x, i) => (
      <mesh key={i} position={[x, 3.6, -9.84]}>
        <planeGeometry args={[2.2, 5]} />
        <meshStandardMaterial color="#9cc4ff" emissive="#6f9fe8" emissiveIntensity={0.55} />
      </mesh>
    ))}
    <mesh position={[-9, 4, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
      <planeGeometry args={[40, 8]} />
      <meshStandardMaterial color="#1b2230" roughness={0.9} />
    </mesh>
    {/* ceiling light panels */}
    {[-4, 0, 4, 8].map((x) =>
      [-6, -2, 2].map((z) => (
        <mesh key={`${x}_${z}`} position={[x, 5.2, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.6, 0.4]} />
          <meshStandardMaterial color="#fff" emissive="#dfe9ff" emissiveIntensity={1.2} side={THREE.DoubleSide} />
        </mesh>
      ))
    )}
  </group>
);

/** Floating holographic panel */
const Panel: React.FC<{tex: THREE.Texture; w: number; h: number; from: THREE.Vector3; to: THREE.Vector3; k: number; rotY?: number; glow?: number}> = ({tex, w, h, from, to, k, rotY = 0, glow = 0.6}) => {
  if (k <= 0) return null;
  const p = new THREE.Vector3().lerpVectors(from, to, k);
  return (
    <mesh position={p} rotation={[0, rotY * k, 0]} scale={[w * k, h * k, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={glow} transparent opacity={0.92 * Math.min(1, k * 1.5)} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

const Holograms: React.FC<{f: number}> = ({f}) => {
  const card1 = useCardTexture('ok', 7);
  const card2 = useCardTexture('ok', 12);
  const card3 = useCardTexture('ok', 23);
  const doc1 = useDocTexture('plain', 2);
  const doc2 = useDocTexture('plain', 5);
  const src = new THREE.Vector3(0, 1.07, -0.75);
  const items = [
    {tex: doc1, w: 0.42, h: 0.56, to: new THREE.Vector3(-0.85, 1.75, -0.9), r: 0.5},
    {tex: card1, w: 0.62, h: 0.39, to: new THREE.Vector3(-0.35, 2.05, -1.1), r: 0.2},
    {tex: card2, w: 0.62, h: 0.39, to: new THREE.Vector3(0.35, 2.15, -1.1), r: -0.15},
    {tex: doc2, w: 0.42, h: 0.56, to: new THREE.Vector3(0.9, 1.75, -0.9), r: -0.5},
    {tex: card3, w: 0.62, h: 0.39, to: new THREE.Vector3(0.0, 1.62, -1.25), r: 0},
  ];
  return (
    <group>
      {items.map((it, i) => {
        const k = prog(f, sec(0.7 + i * 0.25), sec(1.6 + i * 0.25), easeOut) * (1 - prog(f, sec(3.2), sec(3.9)));
        const bob = Math.sin(f / 20 + i) * 0.02;
        return <Panel key={i} tex={it.tex} w={it.w} h={it.h} from={src} to={it.to.clone().add(new THREE.Vector3(0, bob, 0))} k={k} rotY={it.r} />;
      })}
    </group>
  );
};

const ROWS = [9, 9, 9, 8, 8];
const Crowd: React.FC<{f: number}> = ({f}) => {
  let idx = 0;
  const out: React.ReactNode[] = [];
  ROWS.forEach((n, r) => {
    for (let c = 0; c < n; c++) {
      const i = idx++;
      const x = (c - (n - 1) / 2) * 0.62;
      const z = -2.6 - r * 0.85;
      const appear = sec(3.5) + i * 1.0;
      const k = prog(f, appear, appear + 8, easeOut);
      if (k <= 0) continue;
      const pregnant = rand(i * 3.3) > 0.55;
      out.push(
        <group key={i} position={[x, 0, z]} scale={[1, k, 1]}>
          <FigureSilhouette pregnant={pregnant} color={pregnant ? '#5b8ad6' : '#466fb3'} opacity={0.85} emissive={0.18} rotationY={Math.PI} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <ringGeometry args={[0.16, 0.22, 32]} />
            <meshBasicMaterial color="#5f9bff" transparent opacity={0.7 * k} />
          </mesh>
        </group>
      );
    }
  });
  return <group>{out}</group>;
};

/** "43 ӘЙЕЛ" counted up, fixed in camera space */
const CountTitle: React.FC<{f: number}> = ({f}) => {
  const {camera} = useThree();
  const a = sec(3.5), b = sec(4.9);
  const k = prog(f, a, b, easeOut);
  const vis = prog(f, a - 4, a + 8) * (1 - prog(f, sec(8.6), sec(9.0)));
  if (vis <= 0) return null;
  const n = Math.round(43 * k);
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  return (
    <group position={camera.position.clone().add(dir.multiplyScalar(12))} quaternion={camera.quaternion}>
      <group position={[0, 2.55, 0]} scale={vis} rotation={[0, Math.sin(f / 35) * 0.08, 0]}>
        <Text3D text={`${n} ӘЙЕЛ`} size={0.95} depth={0.35} color={C.white} side="#8aa3c8" emissive="#ffffff" emissiveIntensity={0.08} />
      </group>
      <pointLight position={[0, 3.5, 3]} intensity={5 * vis} distance={10} color="#ffffff" />
    </group>
  );
};

/** Empty workstations with employee cards: registered on paper, no actual work */
const EmptyDesks: React.FC<{f: number}> = ({f}) => {
  const ok = [useCardTexture('ok', 3), useCardTexture('ok', 18), useCardTexture('ok', 31), useCardTexture('ok', 40)];
  const bad = [useCardTexture('void', 3), useCardTexture('void', 18), useCardTexture('void', 31), useCardTexture('void', 40)];
  const xs = [3.4, 5.3, 7.2, 9.1];
  return (
    <group>
      {xs.map((x, i) => {
        const k = prog(f, sec(8.6 + i * 0.12), sec(9.4 + i * 0.12), easeOut);
        const flip = f > sec(9.9 + i * 0.15);
        const pop = flip ? 1 + 0.15 * Math.exp(-(f - sec(9.9 + i * 0.15)) * 0.25) : 1;
        return (
          <group key={i}>
            <Desk position={[x, 0, -0.55]} screenOn={false} />
            <Chair position={[x, 0, 0.05]} />
            {k > 0 ? (
              <mesh position={[x, 1.75 + Math.sin(f / 18 + i) * 0.02, -0.5]} scale={[0.95 * k * pop, 0.6 * k * pop, 1]}>
                <planeGeometry args={[1, 1]} />
                <meshStandardMaterial map={flip ? bad[i] : ok[i]} emissiveMap={flip ? bad[i] : ok[i]} emissive="#ffffff" emissiveIntensity={0.7} transparent opacity={0.95} side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

export const S2Office: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const keys: CamKey[] = [
    {f: 0, p: [2.9, 1.5, 4.4], t: [0.1, 1.2, -0.7], fov: 38},
    {f: sec(3.0), p: [2.1, 1.75, 3.5], t: [0.0, 1.5, -0.8], fov: 40},
    {f: sec(5.2), p: [0.6, 5.2, 5.2], t: [0, 0.9, -4.2], fov: 44},
    {f: sec(8.3), p: [-0.4, 4.6, 4.2], t: [0.2, 0.9, -4.6], fov: 44},
    {f: sec(9.4), p: [4.6, 2.5, 5.6], t: [6.4, 1.25, -0.6], fov: 44},
    {f: sec(12.5), p: [5.2, 2.2, 4.8], t: [6.6, 1.3, -0.6], fov: 42},
  ];
  const focus: [number, number, number] = t < 3.2 ? [0, 1.4, -0.9] : t < 8.6 ? [0, 0.9, -4.2] : [6.3, 1.4, -0.6];
  return (
    <>
      <color attach="background" args={['#0b1322']} />
      <fog attach="fog" args={['#070d18', 7, 26]} />
      <RoomEnv intensity={0.12} />
      <CameraRig keys={keys} drift={0.03} />
      <ambientLight intensity={0.12} color="#8fb1ff" />
      <directionalLight position={[-3, 7, -12]} intensity={1.3} color="#a8c8ff" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0005} />
      <spotLight position={[2, 4.5, 2]} angle={0.6} penumbra={0.8} intensity={14} color="#ffe2c4" castShadow target-position={[0, 0.8, -0.5]} />
      <Room />
      <LightShaft position={[-3, 3.2, -6.5]} rotation={[0.75, 0, 0.15]} length={9} radius={2.0} opacity={0.1} />
      <LightShaft position={[3, 3.2, -6.5]} rotation={[0.75, 0, 0.15]} length={9} radius={2.0} opacity={0.08} />
      <LightShaft position={[8, 3.2, -6.5]} rotation={[0.75, 0, 0.15]} length={9} radius={2.0} opacity={0.08} />
      <Dust count={500} spread={[16, 5, 12]} center={[2, 2.5, -3]} size={0.025} opacity={0.6} />
      <Desk position={[0, 0, -0.55]} />
      <Chair position={[0, 0, 0.05]} />
      <SeatedWoman t={t} position={[0, 0, 0.02]} />
      <Holograms f={f} />
      <Crowd f={f} />
      <EmptyDesks f={f} />
      <CountTitle f={f} />
      <Effects focus={focus} bokeh={t < 3.2 ? 3.0 : 1.6} bloom={0.8} range={t < 3.2 ? 1.5 : 4} />
    </>
  );
};
