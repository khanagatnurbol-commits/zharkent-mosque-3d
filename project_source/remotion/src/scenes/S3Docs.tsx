import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {C, CameraRig, CamKey, Text3D, Dust, RoomEnv, GridFloor, FlowLine, prog, sec, FPS, easeOut, rand} from '../common';
import {Effects} from '../Effects';
import {useDocTexture} from '../textures';
import {FigureSilhouette} from '../characters';

/** Conditional "digital signature" token: extruded shield with ЭЦҚ letters (generic icon, no real system) */
const SignatureToken: React.FC<{f: number; position: [number, number, number]}> = ({f, position}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 1.1);
    s.bezierCurveTo(0.45, 0.95, 0.75, 0.95, 0.9, 0.9);
    s.lineTo(0.9, 0.1);
    s.bezierCurveTo(0.9, -0.55, 0.4, -0.9, 0, -1.1);
    s.bezierCurveTo(-0.4, -0.9, -0.9, -0.55, -0.9, 0.1);
    s.lineTo(-0.9, 0.9);
    s.bezierCurveTo(-0.75, 0.95, -0.45, 0.95, 0, 1.1);
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 24});
    g.translate(0, 0, -0.11);
    return g;
  }, []);
  const k = prog(f, 0, sec(0.8), easeOut);
  return (
    <group position={position} rotation={[0, Math.sin(f / 40) * 0.5, 0]} scale={k}>
      <mesh geometry={geo} castShadow>
        <meshPhysicalMaterial color="#1f5fc9" metalness={0.7} roughness={0.22} clearcoat={1} emissive="#0c2d6b" emissiveIntensity={0.6} />
      </mesh>
      <Text3D text="ЭЦҚ" size={0.42} depth={0.12} position={[0, 0.05, 0.2]} color={C.white} emissive="#ffffff" emissiveIntensity={0.25} />
      <pointLight position={[0, 0, 1.2]} intensity={3} distance={5} color="#5f9bff" />
    </group>
  );
};

const Doc: React.FC<{variant: 'plain' | 'signed' | 'warn'; seed: number; position: THREE.Vector3; rot: [number, number, number]; scale?: number; flash?: number}> = ({variant, seed, position, rot, scale = 1, flash = 0}) => {
  const tex = useDocTexture(variant, seed);
  const red = variant === 'warn';
  return (
    <mesh position={position} rotation={rot} scale={[0.75 * scale, 1.0 * scale, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial map={tex} emissiveMap={tex} emissive={red ? '#ff4050' : '#ffffff'} emissiveIntensity={0.35 + flash + (red ? 0.4 : 0)} side={THREE.DoubleSide} transparent />
    </mesh>
  );
};

/** Small generic enterprise icon labelled ЖК (жеке кәсіпкер) */
const Enterprise: React.FC<{position: [number, number, number]; k: number}> = ({position, k}) =>
  k > 0 ? (
    <group position={position} scale={k}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.8, 0.7, 0.6]} />
        <meshStandardMaterial color="#2b313b" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.62, 0.35, 4]} />
        <meshStandardMaterial color="#3d7bd9" metalness={0.3} roughness={0.4} />
      </mesh>
      <Text3D text="ЖК" size={0.22} depth={0.05} position={[0, 0.38, 0.32]} color={C.white} emissive="#ffffff" emissiveIntensity={0.3} />
    </group>
  ) : null;

/** Pension contributions: stacked coins (generic) */
export const CoinStack: React.FC<{position: [number, number, number]; k: number; n?: number}> = ({position, k, n = 9}) => (
  <group position={position}>
    {new Array(n).fill(0).map((_, i) => {
      const kk = Math.min(1, Math.max(0, k * n - i));
      if (kk <= 0) return null;
      return (
        <mesh key={i} position={[Math.sin(i * 1.7) * 0.03, 0.06 + i * 0.13 + (1 - kk) * 1.5, Math.cos(i * 1.3) * 0.03]} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.11, 40]} />
          <meshPhysicalMaterial color="#c9a45a" metalness={0.9} roughness={0.25} clearcoat={0.5} />
        </mesh>
      );
    })}
    {k > 0.9 ? <Text3D text="₸" size={0.5} depth={0.12} position={[0, 0.06 + n * 0.13 + 0.45, 0]} color="#e8c77a" metalness={0.9} roughness={0.2} /> : null}
  </group>
);

export const S3Docs: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const keys: CamKey[] = [
    {f: 0, p: [0.4, 2.4, 10.5], t: [0, 1.7, 0], fov: 40},
    {f: sec(4.8), p: [-1.2, 2.5, 9.0], t: [-0.4, 1.6, 0], fov: 40},
    {f: sec(5.8), p: [-2.6, 2.8, 7.4], t: [-1.6, 1.3, 0.6], fov: 42},
    {f: sec(8.0), p: [-1.6, 3.0, 7.8], t: [-1.0, 1.3, 0.6], fov: 42},
    {f: sec(9.8), p: [3.0, 2.6, 7.0], t: [3.8, 1.3, 0.4], fov: 40},
    {f: sec(12.2), p: [3.6, 2.3, 5.8], t: [3.9, 1.4, 0.4], fov: 40},
  ];
  // documents orbiting the token
  const docs = new Array(12).fill(0).map((_, i) => {
    const a = (i / 12) * Math.PI * 2 + t * 0.12;
    const r = 2.9 + (i % 3) * 0.4;
    const pos = new THREE.Vector3(Math.cos(a) * r, 1.6 + Math.sin(i * 2.3 + t * 0.8) * 0.35 + ((i % 2) - 0.5) * 0.8, Math.sin(a) * r * 0.75 - 1.0);
    const signAt = sec(1.0 + i * 0.3);
    const warnAt = sec(6.2 + (i % 4) * 0.35);
    const willWarn = i % 3 === 0;
    const variant: 'plain' | 'signed' | 'warn' = willWarn && f > warnAt ? 'warn' : f > signAt ? 'signed' : 'plain';
    const flash = Math.max(0, 1 - Math.abs(f - signAt) / 6) * 1.2 + (willWarn ? Math.max(0, 1 - Math.abs(f - warnAt) / 6) * 1.5 : 0);
    const k = prog(f, sec(0.1 + i * 0.05), sec(0.8 + i * 0.05), easeOut);
    return <Doc key={i} variant={variant} seed={i + 1} position={pos} rot={[0, -a + Math.PI / 2 + 0.3, Math.sin(i) * 0.1]} scale={0.55 * k} flash={flash} />;
  });
  const ents: [number, number, number][] = [[-3.6, 0, 1.2], [-2.6, 0, 1.9], [-3.3, 0, 2.6]];
  const people: [number, number, number][] = [[-0.6, 0, 2.2], [-0.1, 0, 2.6], [0.4, 0, 2.2], [-0.35, 0, 3.0], [0.15, 0, 3.0]];
  const kE = (i: number) => prog(f, sec(5.0 + i * 0.15), sec(5.7 + i * 0.15), easeOut);
  return (
    <>
      <color attach="background" args={['#040a15']} />
      <fog attach="fog" args={['#040a15', 6, 22]} />
      <RoomEnv intensity={0.3} />
      <CameraRig keys={keys} drift={0.04} />
      <ambientLight intensity={0.2} />
      <spotLight position={[0, 8, 4]} angle={0.7} penumbra={1} intensity={60} color="#9fc0ff" castShadow />
      <spotLight position={[-5, 4, 3]} angle={0.6} penumbra={1} intensity={25} color="#5f8fff" />
      <GridFloor />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, -0.01, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#050b16" roughness={0.25} metalness={0.6} />
      </mesh>
      <SignatureToken f={f} position={[0, 1.6, 0]} />
      {docs}
      {ents.map((p, i) => (
        <Enterprise key={i} position={p} k={kE(i)} />
      ))}
      {people.map((p, i) => {
        const k = prog(f, sec(5.4 + i * 0.12), sec(6.0 + i * 0.12), easeOut);
        return k > 0 ? <FigureSilhouette key={i} position={p} scale={0.55 * k} pregnant={i % 2 === 0} color="#5b8ad6" emissive={0.3} opacity={0.9} /> : null;
      })}
      {ents.map((p, i) => (
        <FlowLine key={i} from={[p[0], 0.9, p[2]]} to={people[i * 2 % people.length].map((v, j) => (j === 1 ? 0.9 : v)) as any} lift={0.9} k={prog(f, sec(5.8 + i * 0.2), sec(6.8 + i * 0.2))} color={f > sec(7.0) ? C.red : '#4f8fff'} t={t} />
      ))}
      {/* pension contributions */}
      <CoinStack position={[3.9, 0, 0.4]} k={prog(f, sec(9.6), sec(10.8), easeOut)} />
      {[0, 1, 2].map((i) => (
        <FlowLine key={i} from={[0.6 + i * 0.4, 1.8 - i * 0.3, 0.6]} to={[3.9, 1.3, 0.4]} lift={0.8 + i * 0.3} k={prog(f, sec(10.0 + i * 0.15), sec(10.9 + i * 0.15))} color="#e8c77a" t={t} />
      ))}
      <Dust count={400} spread={[14, 6, 10]} center={[0, 2.5, 0]} size={0.03} opacity={0.5} />
      <Effects focus={t < 4.8 ? [0, 1.6, 0] : t < 9.6 ? [-1.4, 1.0, 1.6] : [3.9, 1.2, 0.4]} bokeh={2.2} range={3.5} bloom={0.9} />
    </>
  );
};
