import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {GLYPHS} from '../lib/glyphs';
import {useTex, D} from '../lib/three-utils';
import {useSteppeTexture} from './Recon3D';

export type Cam = {tx: number; tz: number; dist: number; tilt: number; az: number; ty?: number};
export const FOV = 35;
// 3D render scale: canvas is rendered at 1/RS resolution and upscaled (software GL is slow)
export const RS = Number((typeof process !== 'undefined' && process.env && process.env.REMOTION_RS) || 1.5);
export const distForWidth = (w: number) => w / (0.5625 * 2 * Math.tan((FOV / 2) * D));

export const makeCamera = (c: Cam) => {
  const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, c.dist < 100 ? 0.3 : 8, 90000);
  const t = Math.max(0.05, c.tilt) * D, a = c.az * D;
  cam.position.set(c.tx + c.dist * Math.sin(t) * Math.sin(a), (c.ty || 0) + c.dist * Math.cos(t), c.tz + c.dist * Math.sin(t) * Math.cos(a));
  cam.up.set(0, 1, 0);
  if (c.tilt < 0.5) cam.up.set(-Math.sin(a), 0, -Math.cos(a));
  cam.lookAt(c.tx, c.ty || 0, c.tz);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
};

export const project = (cam: THREE.PerspectiveCamera, x: number, y: number, z: number) => {
  const v = new THREE.Vector3(x, y, z).project(cam);
  return {x: (v.x * 0.5 + 0.5) * 1080, y: (-v.y * 0.5 + 0.5) * 1920, vis: v.z < 1};
};

const CamApply: React.FC<{cam: THREE.PerspectiveCamera}> = ({cam}) => {
  const {camera} = useThree();
  camera.position.copy(cam.position);
  camera.quaternion.copy(cam.quaternion);
  (camera as THREE.PerspectiveCamera).fov = cam.fov;
  (camera as THREE.PerspectiveCamera).near = cam.near;
  (camera as THREE.PerspectiveCamera).far = cam.far;
  camera.updateProjectionMatrix();
  return null;
};

export type Placed = {key: string; x: number; z: number; grow: number; color?: string};

const moundGeo = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);

const Mounds: React.FC<{p: Placed; exag: number; height: number}> = ({p, exag, height}) => {
  const g = GLYPHS[p.key];
  const n = g.mounds.length;
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color: p.color || '#8a6f4c', roughness: 0.95, metalness: 0}), [p.color]);
  return (
    <group position={[p.x, 0, p.z]}>
      {g.mounds.map((m, i) => {
        const k = Math.min(1, Math.max(0, p.grow * 1.5 - (i / n) * 0.5));
        if (k <= 0.001) return null;
        return <mesh key={i} geometry={moundGeo} material={mat} castShadow receiveShadow position={[m.x, 0, m.z]} scale={[m.r * (0.6 + 0.4 * k), height * exag * k + 0.01, m.r * (0.6 + 0.4 * k)]} />;
      })}
      {g.rampart && g.rampart.map((arm, j) => <Rampart key={j} arm={arm} grow={p.grow} exag={exag} mat={mat} />)}
    </group>
  );
};

const Rampart: React.FC<{arm: {x: number; z: number}[]; grow: number; exag: number; mat: THREE.Material}> = ({arm, grow, exag, mat}) => {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(arm.map((p) => new THREE.Vector3(p.x, 0, p.z)));
    const g = new THREE.TubeGeometry(curve, 120, 2.6, 12, false);
    return g;
  }, [arm]);
  if (grow <= 0.001) return null;
  return <mesh geometry={geo} material={mat} castShadow scale={[1, 0.38 * exag * grow, 1]} />;
};

export type Ground = {file: string; x0: number; z0: number; x1: number; z1: number};

export const Site3D: React.FC<{
  cam: Cam; placed: Placed[]; grounds: Ground[]; exag?: number; moundH?: number;
  sunAz?: number; sunEl?: number; fog?: [string, number, number]; sky?: string; extras?: React.ReactNode; groundTint?: string;
  overlay?: (cam: THREE.PerspectiveCamera) => React.ReactNode;
}> = ({cam, placed, grounds, exag = 3, moundH = 2, sunAz = 235, sunEl = 24, fog, sky, extras, overlay, groundTint}) => {
  const camera = makeCamera(cam);
  const sunDir = new THREE.Vector3(Math.sin(sunAz * D) * Math.cos(sunEl * D), Math.sin(sunEl * D), Math.cos(sunAz * D) * Math.cos(sunEl * D));
  const tc = new THREE.Vector3(cam.tx, 0, cam.tz);
  return (
    <AbsoluteFill style={{background: sky || 'linear-gradient(180deg,#6f9fd0 0%,#c9d6df 45%,#e3d4b6 60%)'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080 / RS, height: 1920 / RS, transform: `scale(${RS})`, transformOrigin: '0 0'}}>
      <ThreeCanvas width={1080 / RS} height={1920 / RS} shadows gl={{antialias: false, alpha: true}} camera={{fov: FOV}}>
        <CamApply cam={camera} />
        {fog && <fog attach="fog" args={fog} />}
        <hemisphereLight args={['#e6eeff', '#7a6040', 1.25]} />
        <directionalLight
          castShadow
          position={[sunDir.x * 3000, sunDir.y * 3000, sunDir.z * 3000]}
          intensity={3.2}
          color="#ffe7c4"
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-700}
          shadow-camera-right={700}
          shadow-camera-top={700}
          shadow-camera-bottom={-700}
          shadow-camera-near={100}
          shadow-camera-far={8000}
          shadow-bias={-0.0004}
        />
        {grounds.map((g, i) => <GroundPlane key={g.file} g={g} y={-3 * i} tint={groundTint} />)}
        {grounds.length > 0 && <Detail />}
        {placed.map((p) => <Mounds key={p.key + p.x} p={p} exag={exag} height={moundH} />)}
        {extras}
      </ThreeCanvas>
      </div>
      {overlay && overlay(camera)}
    </AbsoluteFill>
  );
};

const GroundPlane: React.FC<{g: Ground; y: number; tint?: string}> = ({g, y, tint}) => {
  const tex = useTex(g.file);
  const w = g.x1 - g.x0, h = g.z1 - g.z0;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(g.x0 + g.x1) / 2, y, (g.z0 + g.z1) / 2]} receiveShadow>
      <planeGeometry args={[w, h]} />
      {tex && <meshStandardMaterial map={tex} roughness={1} metalness={0} color={tint || '#ffffff'} />}
    </mesh>
  );
};

/** Flat translucent rectangles (football pitches etc.) */
export const Pitch: React.FC<{x: number; z: number; w: number; h: number; opacity: number}> = ({x, z, w, h, opacity}) => {
  const edges = useMemo(() => {
    const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]].map(([a, b]) => new THREE.Vector3(a, 0, b));
    const mid = [new THREE.Vector3(0, 0, -h / 2), new THREE.Vector3(0, 0, h / 2)];
    return [new THREE.BufferGeometry().setFromPoints(pts), new THREE.BufferGeometry().setFromPoints(mid)];
  }, [w, h]);
  if (opacity <= 0.001) return null;
  return (
    <group position={[x, 0.6, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#3fae5a" transparent opacity={0.5 * opacity} depthWrite={false} />
      </mesh>
      {edges.map((e, i) => (
        // @ts-ignore
        <line key={i} geometry={e}><lineBasicMaterial color="#ffffff" transparent opacity={opacity} /></line>
      ))}
    </group>
  );
};

export const useFrame = () => useCurrentFrame();

/** fine-grain grass/soil detail blended over the 10 m satellite texture (close-up realism) */
const Detail: React.FC = () => {
  const t = useSteppeTexture(0);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0]} receiveShadow>
      <planeGeometry args={[3000, 3000]} />
      <meshStandardMaterial map={t} transparent opacity={0.28} roughness={1} depthWrite={false} />
    </mesh>
  );
};
