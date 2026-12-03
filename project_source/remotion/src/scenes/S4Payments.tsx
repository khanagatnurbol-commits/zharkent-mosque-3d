import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {C, CameraRig, CamKey, Text3D, Dust, RoomEnv, GridFloor, FlowLine, CamSpace, LightShaft, prog, sec, FPS, easeOut, rand} from '../common';
import {Effects} from '../Effects';
import {useDocTexture, useBankCardTexture} from '../textures';
import {CoinStack} from './S3Docs';

/** Conditional government-style building representing the state social payments system */
const GovBuilding: React.FC<{dim: number}> = ({dim}) => {
  const stone = <meshStandardMaterial color="#c9d0db" roughness={0.6} metalness={0.05} />;
  return (
    <group position={[0, 0, -6]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.12 + i * 0.24, 0.9 - i * 0.25]} receiveShadow castShadow>
          <boxGeometry args={[7.6 - i * 0.3, 0.24, 2.6 - i * 0.2]} />
          {stone}
        </mesh>
      ))}
      <mesh position={[0, 2.6, -0.6]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 4.2, 2.0]} />
        <meshStandardMaterial color="#9aa5b5" roughness={0.7} />
      </mesh>
      {[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x) => (
        <mesh key={x} position={[x, 2.75, 0.75]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 4.0, 24]} />
          {stone}
        </mesh>
      ))}
      <mesh position={[0, 4.95, 0.3]} castShadow>
        <boxGeometry args={[7.4, 0.5, 1.6]} />
        {stone}
      </mesh>
      <mesh position={[0, 5.2 + 0.6, 0.3]} rotation={[0, 0, 0]} scale={[3.9, 0.9, 1]} castShadow>
        <cylinderGeometry args={[1, 1, 1.5, 3, 1, false, -Math.PI / 2, Math.PI * 2]} />
        <meshStandardMaterial color="#b9c2cf" roughness={0.6} />
      </mesh>
      <Text3D text="ӘЛЕУМЕТТІК ТӨЛЕМДЕР" size={0.24} depth={0.05} position={[0, 4.95, 1.12]} color="#203c6b" metalness={0.5} roughness={0.4} castShadow={false} />
      {/* doorway glow */}
      <mesh position={[0, 1.6, 0.42]}>
        <planeGeometry args={[1.4, 2.2]} />
        <meshStandardMaterial color="#3a3020" emissive="#ffc070" emissiveIntensity={0.9 * dim} />
      </mesh>
    </group>
  );
};

const FlyingItem: React.FC<{kind: number; i: number; t: number; red: boolean}> = ({kind, i, t, red}) => {
  const doc = useDocTexture(red ? 'warn' : 'finance', i);
  const card = useBankCardTexture(i % 2);
  const start = rand(i) * 2.2 - 0.6;
  const u = Math.max(0, t - start) / 3.6;
  if (u <= 0 || u > 1) return null;
  const a = rand(i + 5) * Math.PI * 2;
  const pos = new THREE.Vector3(Math.cos(a + u * 3) * (0.6 + u * 2.6), 1.6 + u * (2.0 + rand(i + 2) * 2.5), -5.6 + u * 7.5);
  const rot: [number, number, number] = [u * 4 + i, u * 6 + i * 2, u * 2];
  const s = Math.min(1, u * 5) * (1 - Math.max(0, u - 0.85) / 0.15);
  if (kind === 0)
    return (
      <mesh position={pos} rotation={rot} scale={[0.5 * s, 0.67 * s, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={doc} emissiveMap={doc} emissive="#ffffff" emissiveIntensity={red ? 0.8 : 0.35} side={THREE.DoubleSide} />
      </mesh>
    );
  if (kind === 1)
    return (
      <mesh position={pos} rotation={rot} scale={[0.6 * s, 0.38 * s, 1]}>
        <boxGeometry args={[1, 1, 0.02]} />
        <meshStandardMaterial map={card} metalness={0.4} roughness={0.3} />
      </mesh>
    );
  return (
    <group position={pos} rotation={rot} scale={s}>
      <Text3D text="₸" size={0.4} depth={0.1} color="#e8c77a" metalness={0.9} roughness={0.2} castShadow={false} />
    </group>
  );
};

/** Abstract infographic: payment -> card -> pension contributions returned (red loop) */
const Infographic: React.FC<{f: number; t: number}> = ({f, t}) => {
  const card = useBankCardTexture(1);
  const k1 = prog(f, sec(2.2), sec(2.8), easeOut);
  const kRet = prog(f, sec(2.6), sec(3.6));
  const fade = 1 - prog(f, sec(3.5), sec(4.0));
  if (k1 <= 0 || fade <= 0) return null;
  return (
    <group position={[0, 0, 1.5]} scale={fade}>
      <group position={[-1.1, 2.2, 0]} scale={k1}>
        <Text3D text="₸" size={0.8} depth={0.2} color={C.white} emissive="#ffffff" emissiveIntensity={0.15} />
      </group>
      <mesh position={[1.1, 2.3, 0]} rotation={[0.1, -0.3, 0]} scale={[1.1 * k1, 0.7 * k1, 1]}>
        <boxGeometry args={[1, 1, 0.03]} />
        <meshStandardMaterial map={card} metalness={0.4} roughness={0.3} />
      </mesh>
      <FlowLine from={[-0.6, 2.3, 0]} to={[0.5, 2.3, 0]} lift={0.5} k={prog(f, sec(2.4), sec(2.9))} color="#4f8fff" t={t} radius={0.02} />
      <CoinStack position={[0, 0.2, 0.3]} k={k1} n={6} />
      <FlowLine from={[0.3, 1.0, 0.3]} to={[1.1, 1.9, 0]} lift={0.4} k={prog(f, sec(2.6), sec(3.2))} color="#e8c77a" t={t} radius={0.02} />
      <FlowLine from={[1.4, 1.95, 0]} to={[-0.5, 0.9, 0.5]} lift={-0.9} k={kRet} color={C.red} t={t} radius={0.03} pulses={4} />
    </group>
  );
};

const Hero: React.FC<{f: number}> = ({f}) => {
  const a = sec(3.8), b = sec(5.0);
  const vis = prog(f, a - 4, a + 8, easeOut);
  if (vis <= 0) return null;
  const k = prog(f, a, b, easeOut);
  const val = (193.8 * k).toFixed(1).replace('.', ',');
  return (
    <CamSpace distance={12}>
      <group position={[0, 0.6, 0]} scale={vis} rotation={[0, (1 - vis) * 0.8, 0]}>
        <Text3D text={val} size={0.95} depth={0.38} color={C.red} side={C.redDark} emissive="#ff1030" emissiveIntensity={0.45} metalness={0.25} roughness={0.25} position={[0, 0.85, 0]} />
        <Text3D text="МЛН ТЕҢГЕ" size={0.52} depth={0.22} color={C.white} side="#8aa3c8" emissive="#ffffff" emissiveIntensity={0.1} position={[0, -0.45, 0]} />
      </group>
      <pointLight position={[0, 1.5, 3]} intensity={8 * vis} distance={10} color="#ff7a7a" />
    </CamSpace>
  );
};

export const S4Payments: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const keys: CamKey[] = [
    {f: 0, p: [0, 1.0, 7.5], t: [0, 3.2, -6], fov: 46},
    {f: sec(1.6), p: [0, 1.6, 5.8], t: [0, 2.8, -4], fov: 44},
    {f: sec(3.0), p: [0.2, 2.0, 6.4], t: [0, 1.8, 1.5], fov: 42},
    {f: sec(6.5), p: [0.0, 2.3, 6.9], t: [0, 1.7, 1.5], fov: 42},
  ];
  const red = f > sec(1.7);
  const dim = 1 - 0.75 * prog(f, sec(3.6), sec(4.2));
  return (
    <>
      <color attach="background" args={['#06101f']} />
      <fog attach="fog" args={['#06101f', 9, 30]} />
      <RoomEnv intensity={0.3} />
      <CameraRig keys={keys} drift={0.05} />
      <hemisphereLight args={['#6f8fc8', '#0a0f1a', 0.5 * dim]} />
      <directionalLight position={[-6, 10, 6]} intensity={1.6 * dim} color="#cfe0ff" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} />
      <spotLight position={[0, 0.3, -2]} angle={0.9} penumbra={1} intensity={18 * dim} color="#9fc0ff" target-position={[0, 4, -6]} />
      <LightShaft position={[0, 6, -4.6]} rotation={[0.25, 0, 0]} length={8} radius={2.2} opacity={0.08} color="#cfe0ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#0a1322" roughness={0.3} metalness={0.5} />
      </mesh>
      <GridFloor />
      <GovBuilding dim={dim} />
      {new Array(36).fill(0).map((_, i) => (
        <FlyingItem key={i} kind={i % 3} i={i} t={t} red={red && i % 3 === 0 && rand(i + 9) > 0.35} />
      ))}
      <Infographic f={f} t={t} />
      <Hero f={f} />
      <Dust count={400} spread={[16, 8, 16]} center={[0, 3, -1]} size={0.035} opacity={0.5} />
      <Effects focus={t < 2.2 ? [0, 2.5, -4.5] : [0, 1.8, 1.5]} dist={t > 3.9 ? 12 : undefined} bokeh={2.0} range={4} bloom={0.9} />
    </>
  );
};
