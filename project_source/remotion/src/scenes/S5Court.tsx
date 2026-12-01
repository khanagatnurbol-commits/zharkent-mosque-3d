import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {C, CameraRig, CamKey, Text3D, Dust, RoomEnv, LightShaft, CamSpace, prog, sec, FPS, easeOut} from '../common';
import {Effects} from '../Effects';
import {useDocTexture} from '../textures';

const wood = (c = '#5a3a22') => <meshStandardMaterial color={c} roughness={0.45} metalness={0.05} />;
const gold = <meshPhysicalMaterial color="#d4a94f" metalness={1} roughness={0.22} clearcoat={0.6} />;

/** Scales of justice; tilt animates gently */
export const Scales: React.FC<{position?: [number, number, number]; tilt?: number; scale?: number}> = ({position = [0, 0, 0], tilt = 0, scale = 1}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.04, 0]} castShadow><cylinderGeometry args={[0.32, 0.38, 0.08, 40]} />{gold}</mesh>
    <mesh position={[0, 0.7, 0]} castShadow><cylinderGeometry args={[0.035, 0.05, 1.3, 16]} />{gold}</mesh>
    <mesh position={[0, 1.4, 0]} castShadow><sphereGeometry args={[0.07, 16, 12]} />{gold}</mesh>
    <group position={[0, 1.36, 0]} rotation={[0, 0, tilt]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.025, 0.025, 1.4, 12]} />{gold}</mesh>
      {[-0.68, 0.68].map((x) => (
        <group key={x} position={[x, 0, 0]} rotation={[0, 0, -tilt]}>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.12, -0.3, Math.sin(a) * 0.12]} rotation={[Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38]}>
                <cylinderGeometry args={[0.006, 0.006, 0.62, 6]} />
                {gold}
              </mesh>
            );
          })}
          <mesh position={[0, -0.62, 0]} castShadow><sphereGeometry args={[0.25, 32, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38]} />{gold}</mesh>
        </group>
      ))}
    </group>
  </group>
);

const Gavel: React.FC<{f: number}> = ({f}) => {
  // three knocks at local 0.55, 0.85, 1.12 s (synced to SFX)
  const hits = [0.55, 0.85, 1.12].map(sec);
  let ang = 0.0;
  for (const h of hits) {
    const d = f - h;
    if (d > -6 && d <= 0) ang = Math.max(ang, 0.9 * (1 - (d + 6) / 6) + 0.0);
    if (d > 0 && d < 6) ang = Math.max(ang, 0.9 * (d / 6) * 0.6);
  }
  if (f < hits[0] - 6) ang = 0.6;
  return (
    <group position={[0.9, 1.21, 0.35]} rotation={[0, -0.5, 0]}>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow><cylinderGeometry args={[0.16, 0.18, 0.06, 32]} />{wood('#3a2414')}</mesh>
      <group position={[0.55, 0.1, 0]} rotation={[0, 0, ang]}>
        <mesh position={[-0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.025, 0.03, 0.6, 12]} />{wood('#4a2c18')}</mesh>
        <mesh position={[-0.58, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.07, 0.07, 0.26, 24]} />{wood('#4a2c18')}</mesh>
        <mesh position={[-0.58, 0.02, 0.13]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.075, 0.075, 0.025, 24]} />{gold}</mesh>
        <mesh position={[-0.58, 0.02, -0.13]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.075, 0.075, 0.025, 24]} />{gold}</mesh>
      </group>
    </group>
  );
};

const Courtroom: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} />{wood('#3b2a1e')}</mesh>
    {/* back wall: wood panelling */}
    <mesh position={[0, 4, -3]} receiveShadow><boxGeometry args={[16, 8, 0.2]} />{wood('#4b3020')}</mesh>
    {[-6, -4, -2, 0, 2, 4, 6].map((x) => (
      <mesh key={x} position={[x, 3.2, -2.86]} castShadow><boxGeometry args={[0.12, 6.4, 0.1]} />{wood('#2e1c11')}</mesh>
    ))}
    {/* generic round emblem placeholder (not an official state symbol) */}
    <mesh position={[0, 4.6, -2.84]}><circleGeometry args={[0.9, 48]} /><meshPhysicalMaterial color="#b88f3e" metalness={1} roughness={0.3} /></mesh>
    <mesh position={[0, 4.6, -2.82]}><ringGeometry args={[0.55, 0.7, 48]} /><meshStandardMaterial color="#1f3f7a" metalness={0.5} roughness={0.4} /></mesh>
    {/* judge bench */}
    <mesh position={[0, 0.6, -0.6]} castShadow receiveShadow><boxGeometry args={[6, 1.2, 1.4]} />{wood('#5a3a22')}</mesh>
    <mesh position={[0, 1.22, -0.55]} castShadow receiveShadow><boxGeometry args={[6.2, 0.06, 1.6]} />{wood('#6b4529')}</mesh>
    {[-2.4, -1.2, 0, 1.2, 2.4].map((x) => (
      <mesh key={x} position={[x, 0.6, 0.16]}><boxGeometry args={[1.0, 0.9, 0.04]} />{wood('#4a2f1b')}</mesh>
    ))}
    {/* judge chair (empty: conditional reconstruction) */}
    <mesh position={[0, 1.9, -1.9]} castShadow><boxGeometry args={[1.0, 2.2, 0.25]} /><meshStandardMaterial color="#2a1a14" roughness={0.6} /></mesh>
    {/* side benches */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 4.5, 0.45, 2.5]} castShadow receiveShadow><boxGeometry args={[2.8, 0.9, 0.9]} />{wood('#563622')}</mesh>
    ))}
    {/* tall windows on the left wall */}
    {[-1.5, 1.5].map((z) => (
      <mesh key={z} position={[-7.9, 3.6, z]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.6, 4.2]} /><meshStandardMaterial color="#ffe9c9" emissive="#ffdcae" emissiveIntensity={1.0} /></mesh>
    ))}
    <mesh position={[-8, 4, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[20, 8]} />{wood('#3e281a')}</mesh>
  </group>
);

const Verdict: React.FC<{f: number}> = ({f}) => {
  const tex = useDocTexture('court', 3);
  const k = prog(f, sec(1.3), sec(2.2), easeOut);
  return (
    <mesh position={[-0.9, 1.26 + (1 - k) * 0.6, 0.1]} rotation={[-Math.PI / 2 + (1 - k) * 1.2, 0, 0.25]} scale={[0.55, 0.73, 1]} receiveShadow>
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial map={tex} roughness={0.8} />
    </mesh>
  );
};

/** Two sentence figures appear in turn: 6 ЖЫЛ, then 3 ЖЫЛ (deferral) */
const Figures: React.FC<{f: number}> = ({f}) => {
  const a1 = sec(1.06), a2 = sec(5.34);
  const v1 = prog(f, a1 - 3, a1 + 9, easeOut) * (1 - prog(f, a2 - 12, a2 - 4) * 0.2);
  const v2 = prog(f, a2 - 3, a2 + 9, easeOut);
  const y1 = 1.7;
  return (
    <CamSpace distance={3}>
     <group scale={3 / 11}>
      {v1 > 0 ? (
        <group position={[0, y1, 0]} scale={v1} rotation={[0, (1 - v1) * 0.7, 0]}>
          <Text3D text="6 ЖЫЛ" size={1.0} depth={0.38} color="#e9edf3" side="#6f84a6" metalness={0.5} roughness={0.35} />
        </group>
      ) : null}
      {v2 > 0 ? (
        <group position={[0, 0.45, 0]} scale={v2} rotation={[0, (1 - v2) * -0.7, 0]}>
          <Text3D text="3 ЖЫЛ" size={0.85} depth={0.32} color={C.yellow} side="#a3832a" metalness={0.5} roughness={0.35} />
        </group>
      ) : null}
     </group>
    </CamSpace>
  );
};

export const S5Court: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const keys: CamKey[] = [
    {f: 0, p: [2.2, 2.6, 8.5], t: [0.3, 1.6, -0.3], fov: 42},
    {f: sec(1.6), p: [1.4, 2.3, 6.4], t: [0.2, 1.7, -0.3], fov: 40},
    {f: sec(6.0), p: [0.3, 2.1, 4.8], t: [-0.1, 1.9, -0.4], fov: 38},
    {f: sec(9.6), p: [0.0, 2.05, 4.1], t: [-0.1, 1.95, -0.4], fov: 38},
  ];
  const tilt = Math.sin(t * 1.1) * 0.06 + 0.04;
  return (
    <>
      <color attach="background" args={['#120c08']} />
      <fog attach="fog" args={['#120c08', 6, 22]} />
      <RoomEnv intensity={0.35} />
      <CameraRig keys={keys} drift={0.03} />
      <ambientLight intensity={0.15} color="#ffd9b0" />
      <directionalLight position={[-8, 6, 1]} intensity={2.4} color="#ffe2b8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0004} />
      <spotLight position={[0, 5, 3]} angle={0.5} penumbra={0.9} intensity={30} color="#fff1dc" castShadow target-position={[0, 1.2, -0.4]} />
      <pointLight position={[0, 2.5, 1.5]} intensity={2} distance={6} color="#a9c4ff" />
      <LightShaft position={[-5.5, 3.2, -1.5]} rotation={[0, 0, 1.05]} length={7} radius={1.4} color="#ffdcb0" opacity={0.12} />
      <LightShaft position={[-5.5, 3.2, 1.5]} rotation={[0, 0, 1.05]} length={7} radius={1.4} color="#ffdcb0" opacity={0.1} />
      <Courtroom />
      <Scales position={[-0.1, 1.25, -0.4]} tilt={tilt} />
      <Gavel f={f} />
      <Verdict f={f} />
      <Figures f={f} />
      <Dust count={400} spread={[12, 5, 8]} center={[-2, 2.5, 0]} size={0.025} color="#ffe2b8" opacity={0.6} />
      <Effects focus={[-0.1, 1.9, -0.4]} bokeh={2.4} range={1.8} bloom={0.75} />
    </>
  );
};
