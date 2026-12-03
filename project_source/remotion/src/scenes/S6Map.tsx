import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {C, CameraRig, CamKey, Text3D, RoomEnv, GridFloor, Dust, prog, sec, FPS, easeOut} from '../common';
import {Effects} from '../Effects';
import map from '../../public/kz_map.json';

// Map data: Natural Earth 1:10m admin-1 (public domain), Kazakhstan outline + Pavlodar region.
// Projection: x = (lon-67)*cos(48°), y = lat-48  -> world X = x, Z = -y
const toShape = (ring: number[][]) => {
  const s = new THREE.Shape();
  ring.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
};
const w = (p: number[], h = 0): [number, number, number] => [p[0], h, -p[1]];

const Extruded: React.FC<{rings: number[][][]; depth: number; color: string; emissive?: string; ei?: number; y?: number; opacity?: number}> = ({rings, depth, color, emissive = '#000', ei = 0, y = 0, opacity = 1}) => {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(rings.map(toShape), {depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 4});
    g.rotateX(-Math.PI / 2);
    return g;
  }, [rings, depth]);
  return (
    <mesh geometry={geo} position={[0, y, 0]} castShadow receiveShadow>
      <meshPhysicalMaterial color={color} emissive={emissive} emissiveIntensity={ei} metalness={0.3} roughness={0.45} clearcoat={0.4} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
};

const Outline: React.FC<{rings: number[][][]; y: number; color: string; opacity?: number}> = ({rings, y, color, opacity = 1}) => {
  const geos = useMemo(() => rings.map((r) => new THREE.BufferGeometry().setFromPoints(r.map(([x, z]) => new THREE.Vector3(x, y, -z)))), [rings, y]);
  return (
    <group>
      {geos.map((g, i) => (
        <lineLoop key={i} geometry={g}>
          <lineBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
        </lineLoop>
      ))}
    </group>
  );
};

const Bar: React.FC<{at: number[]; h: number; color: string; base: number}> = ({at, h, color, base}) =>
  h > 0.001 ? (
    <group position={[at[0], base, -at[1]]}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <boxGeometry args={[0.75, h, 0.75]} />
        <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.55} metalness={0.2} roughness={0.25} clearcoat={0.8} transparent opacity={0.95} />
      </mesh>
      <pointLight position={[0, h + 0.3, 0.6]} intensity={3} distance={4} color={color} />
    </group>
  ) : null;

const Marker: React.FC<{at: number[]; f: number; from: number; color?: string; base: number}> = ({at, f, from, color = '#ff3348', base}) => {
  const k = prog(f, from, from + 10, easeOut);
  if (k <= 0) return null;
  const ring = ((f - from) % 30) / 30;
  return (
    <group position={[at[0], base + 0.02, -at[1]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={k}>
        <circleGeometry args={[0.16, 32]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={0.3 + ring * 1.6}>
        <ringGeometry args={[0.5, 0.58, 48]} />
        <meshBasicMaterial color={color} transparent opacity={(1 - ring) * 0.9} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** Billboard label: faces camera horizontally */
const Label: React.FC<{at: number[]; y: number; text: string; size: number; color?: string; k: number; yaw: number}> = ({at, y, text, size, color = C.white, k, yaw}) =>
  k > 0 ? (
    <group position={[at[0], y, -at[1]]} rotation={[0, yaw, 0]} scale={k}>
      <Text3D text={text} size={size} depth={size * 0.25} color={color} emissive={color} emissiveIntensity={0.25} castShadow={false} />
    </group>
  ) : null;

export const S6Map: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const D = 0.35; // country extrusion
  const shy = map.shymkent, pav = map.pavlodarCentroid;
  const keys: CamKey[] = [
    {f: 0, p: [0, 34, 20], t: [0, 0, -0.5], fov: 50},
    {f: sec(1.3), p: [shy[0] + 0.8, 8.5, -shy[1] + 10.5], t: [shy[0], 1.0, -shy[1] - 1.0], fov: 44},
    {f: sec(2.4), p: [shy[0] + 1.4, 10, -shy[1] + 9.5], t: [shy[0] + 1.2, 1.0, -shy[1] - 3], fov: 44},
    {f: sec(4.6), p: [pav[0] + 0.3, 8.5, -pav[1] + 10.5], t: [pav[0], 1.2, -pav[1] - 0.6], fov: 44},
    {f: sec(7.0), p: [(shy[0] + pav[0]) / 2 - 1.0, 15.5, -shy[1] + 10], t: [(shy[0] + pav[0]) / 2 - 0.6, 1.5, -(shy[1] + pav[1]) / 2 - 0.5], fov: 50},
    {f: sec(10.5), p: [(shy[0] + pav[0]) / 2 - 0.9, 16, -shy[1] + 9.5], t: [(shy[0] + pav[0]) / 2 - 0.6, 1.5, -(shy[1] + pav[1]) / 2 - 0.5], fov: 50},
  ];
  // bars: 193.8 vs >200 (scaled 1 unit = 50 mln)
  const kS = prog(f, sec(0.4), sec(1.8), easeOut);
  const kP = prog(f, sec(3.2), sec(4.8), easeOut);
  const hS = (193.8 / 70) * kS, hP = (200 / 70) * kP;
  const pavHi = prog(f, sec(1.9), sec(2.6));
  const yaw = Math.atan2(2.0, 8) * 0.6;
  return (
    <>
      <color attach="background" args={['#050c18']} />
      <fog attach="fog" args={['#050c18', 18, 55]} />
      <RoomEnv intensity={0.35} />
      <CameraRig keys={keys} drift={0.05} />
      <hemisphereLight args={['#7fa0e0', '#05080f', 0.7]} />
      <directionalLight position={[-8, 18, 10]} intensity={1.8} color="#e6eeff" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} />
      <GridFloor size={120} cell={2} color="#1f4a8f" y={-0.02} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#060d1a" roughness={0.6} metalness={0.3} />
      </mesh>
      <Extruded rings={map.kaz} depth={D} color="#1d3a66" emissive="#0d2347" ei={0.4} />
      <Outline rings={map.kaz} y={D + 0.05} color="#7fb0ff" />
      <Extruded rings={map.pavlodar} depth={D + 0.12 * pavHi} color={pavHi > 0 ? '#2b5aa8' : '#1d3a66'} emissive="#3d7bd9" ei={0.6 * pavHi} y={0.002} />
      <Outline rings={map.pavlodar} y={D + 0.12 * pavHi + 0.06} color="#ffffff" opacity={pavHi} />
      <Marker at={shy} f={f} from={sec(0.2)} base={D + 0.05} />
      <Marker at={map.pavlodarCity} f={f} from={sec(1.9)} color="#ffffff" base={D + 0.18} />
      <Bar at={shy} h={hS} color={C.red} base={D + 0.05} />
      <Bar at={pav} h={hP} color={C.red} base={D + 0.17} />
      <Label at={[shy[0], shy[1] - 0.9]} y={D + 0.3} text="ШЫМКЕНТ" size={0.42} k={prog(f, sec(0.5), sec(1.1), easeOut)} yaw={yaw} />
      <Label at={[shy[0] + 0.4, shy[1] - 0.5]} y={D + hS + 1.7} text="193,8 млн ₸" size={0.5} color="#ff4d5e" k={prog(f, sec(1.4), sec(2.0), easeOut)} yaw={yaw} />
      <Label at={[pav[0], pav[1] - 1.0]} y={D + 0.4} text="ПАВЛОДАР ОБЛЫСЫ" size={0.38} k={prog(f, sec(2.1), sec(2.7), easeOut)} yaw={yaw} />
      <Label at={[pav[0], pav[1] - 0.5]} y={D + hP + 1.6} text="200 млн ₸-ден" size={0.58} color="#ff4d5e" k={prog(f, sec(4.4), sec(5.0), easeOut)} yaw={yaw} />
      <Label at={[pav[0], pav[1] - 0.5]} y={D + hP + 0.85} text="астам" size={0.5} color="#ff4d5e" k={prog(f, sec(4.5), sec(5.1), easeOut)} yaw={yaw} />
      <Dust count={300} spread={[30, 8, 30]} center={[0, 4, 0]} size={0.05} opacity={0.35} />
      <Effects focus={t < 2.6 ? [shy[0], 1, -shy[1]] : t < 6 ? [pav[0], 1.5, -pav[1]] : [(shy[0] + pav[0]) / 2, 1.5, -(shy[1] + pav[1]) / 2]} bokeh={1.6} range={t < 6 ? 4 : 12} bloom={0.85} />
    </>
  );
};
