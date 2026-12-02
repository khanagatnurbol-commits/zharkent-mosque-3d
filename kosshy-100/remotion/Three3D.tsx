import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, useVideoConfig, staticFile, delayRender, continueRender} from 'remotion';
import * as THREE from 'three';
import {clamp, ease, lerp} from './lib';

// ---------- seeded random ----------
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// ---------- GLOBE ----------
const useTex = (url: string) => {
  const [tex, setTex] = React.useState<THREE.Texture | null>(null);
  const [h] = React.useState(() => delayRender('tex ' + url));
  React.useEffect(() => { new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; setTex(t); continueRender(h); }); }, [url, h]);
  return tex;
};
const Stars: React.FC = () => {
  const geo = useMemo(() => { const r = rng(7); const a: number[] = []; for (let i = 0; i < 2500; i++) { const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(40 + r() * 20); a.push(v.x, v.y, v.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g; }, []);
  return <points geometry={geo}><pointsMaterial size={0.12} color="#ffffff" sizeAttenuation /></points>;
};
const GlobeScene: React.FC<{t: number; tex: THREE.Texture | null}> = ({t, tex}) => {
  // Kazakhstan lon 67E lat 48N; three sphere: u=0 at -180 lon facing -x... rotate so lon faces +z camera
  const lonTarget = 67, latTarget = 48;
  const spin = lerp(-60, 0, ease(clamp(t / 0.85)));
  const rotY = -((lonTarget + spin) * Math.PI) / 180 - Math.PI / 2;
  const rotX = (latTarget * Math.PI) / 180 * ease(clamp(t / 0.85));
  const camZ = lerp(3.6, 2.3, ease(clamp((t - 0.25) / 0.75)));
  return (
    <>
      <color attach="background" args={['#02040a']} />
      <Stars />
      <ambientLight intensity={0.35} />
      <directionalLight position={[-3, 2, 4]} intensity={2.2} />
      <group rotation={[rotX, 0, 0]}>
        <mesh rotation={[0, rotY, 0]}>
          <sphereGeometry args={[1, 128, 128]} />
          {tex && <meshStandardMaterial map={tex} roughness={0.9} metalness={0} />}
        </mesh>
      </group>
      <mesh scale={1.035}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color="#4aa8ff" transparent opacity={0.18} side={THREE.BackSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </>
  );
};
export const Globe: React.FC<{t: number}> = ({t}) => {
  const {width, height} = useVideoConfig();
  const camZ = lerp(3.6, 2.3, ease(clamp((t - 0.25) / 0.75)));
  const tex = useTex(staticFile('k100/earth_equirect.jpg'));
  if (!tex) return null;
  return <ThreeCanvas width={width} height={height} camera={{position: [0, 0, camZ], fov: 40, near: 0.01, far: 200}} gl={{antialias: true}}><GlobeCamZ z={camZ} /><GlobeScene t={t} tex={tex} /></ThreeCanvas>;
};
import {useThree} from '@react-three/fiber';
const GlobeCamZ: React.FC<{z: number}> = ({z}) => { const {camera} = useThree(); camera.position.set(0, 0, z); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); return null; };

// ---------- VILLAGE -> CITY ----------
const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
};
const useTextures = () => useMemo(() => {
  const r = rng(11);
  const steppe = canvasTex(1024, 1024, (c) => { c.fillStyle = '#a89462'; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 60000; i++) { const g = 120 + r() * 70; c.fillStyle = `rgba(${g + 20},${g + 8},${g * 0.55},${0.25 + r() * 0.4})`; c.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 2 + r() * 6); } }, [12, 12]);
  const dirt = canvasTex(512, 512, (c) => { c.fillStyle = '#8b7355'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 20000; i++) { const g = 100 + r() * 60; c.fillStyle = `rgba(${g + 30},${g + 10},${g - 10},.5)`; c.fillRect(r() * 512, r() * 512, 2, 2); } c.strokeStyle = 'rgba(60,45,30,.5)'; c.lineWidth = 6; for (const y of [180, 330]) { c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x * 0.05) * 6); c.stroke(); } }, [8, 1]);
  const adobe = canvasTex(256, 256, (c) => { c.fillStyle = '#c4a57a'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { const g = 160 + r() * 50; c.fillStyle = `rgba(${g + 20},${g},${g - 40},.35)`; c.fillRect(r() * 256, r() * 256, 3, 3); } });
  const brick = (base: string, win: string) => canvasTex(512, 512, (c) => { c.fillStyle = base; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < 512; x += 16) { c.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; c.fillRect(x, y, 15, 7); } for (let fy = 0; fy < 8; fy++) for (let fx = 0; fx < 8; fx++) { const lit = r() < 0.25; c.fillStyle = lit ? '#ffd98a' : win; c.fillRect(fx * 64 + 16, fy * 64 + 14, 32, 38); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(fx * 64 + 16, fy * 64 + 14, 32, 3); } });
  return {steppe, dirt, adobe, brickRed: brick('#9a4a33', '#2c3a4a'), brickBeige: brick('#d9c49c', '#33475a')};
}, []);

type Props = {p: number; cam: number; frame: number; showLRT?: boolean; mode?: 'past' | 'future' | 'morph'};
const Village: React.FC<Props> = ({p, cam, frame, showLRT = true}) => {
  const T = useTextures();
  const r = useMemo(() => rng(3), []);
  const data = useMemo(() => {
    const R = rng(5);
    const houses = Array.from({length: 26}, (_, i) => { const side = i % 2 ? 1 : -1; const k = Math.floor(i / 2); return {x: -78 + k * 13 + R() * 3, z: side * (14 + R() * 3), w: 7 + R() * 2, d: 5 + R() * 1.5, h: 2.6 + R() * 0.6, rot: (R() - 0.5) * 0.15}; });
    const yurts = [[40, 36], [52, 40], [-50, -40], [70, -34]].map(([x, z]) => ({x, z}));
    const sheep = Array.from({length: 70}, () => ({x: -30 + R() * 50, z: 42 + R() * 30, s: 0.6 + R() * 0.4}));
    const horses = Array.from({length: 8}, () => ({x: 20 + R() * 40, z: -50 - R() * 25, r: R() * 6}));
    const hay = Array.from({length: 10}, () => ({x: -90 + R() * 180, z: (R() < 0.5 ? -1 : 1) * (26 + R() * 8)}));
    const blocks: {x: number; z: number; w: number; d: number; fl: number; red: boolean; delay: number}[] = [];
    for (let gx = -4; gx <= 4; gx++) for (let gz = -3; gz <= 3; gz++) {
      if (gz === 0) continue; if (Math.abs(gx) <= 1 && Math.abs(gz) === 1) continue;
      const along = R() < 0.5; blocks.push({x: gx * 30 + (R() - 0.5) * 4, z: gz * 32 + (gz > 0 ? 6 : -6), w: along ? 26 : 12, d: along ? 12 : 24, fl: 5 + Math.floor(R() * 5), red: R() < 0.6, delay: R() * 0.5});
    }
    const trees = Array.from({length: 90}, () => ({x: -130 + R() * 260, z: (R() < 0.5 ? -1 : 1) * (9 + R() * 3), s: 0.8 + R() * 0.6}));
    return {houses, yurts, sheep, horses, hay, blocks, trees};
  }, []);
  const old = 1 - clamp(p * 1.6); // village visibility
  const neu = (d: number) => ease(clamp((p - 0.25 - d * 0.5) / 0.45));
  const ang = cam;
  const camPos: [number, number, number] = [Math.sin(ang) * 150, lerp(55, 95, p), Math.cos(ang) * 150];
  const trainX = ((frame * 0.9) % 400) - 200;
  return (
    <>
      <CamSet pos={camPos} look={[0, 4, 0]} />
      <color attach="background" args={[p < 0.5 ? '#d9d4c4' : '#9fc3ea']} />
      <fog attach="fog" args={[p < 0.5 ? '#d8d2c0' : '#bcd3ea', 160, 520]} />
      <hemisphereLight args={['#fff6e0', '#6d5a3a', 1.1]} />
      <directionalLight position={[120, 160, 60]} intensity={2.6} color="#fff1d6" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-220} shadow-camera-right={220} shadow-camera-top={220} shadow-camera-bottom={-220} shadow-camera-far={600} shadow-bias={-0.0005} />
      <Shadows />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1200, 1200]} /><meshStandardMaterial map={T.steppe} roughness={1} /></mesh>
      {/* main street dirt -> asphalt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><planeGeometry args={[400, lerp(8, 16, p)]} /><meshStandardMaterial map={p < 0.5 ? T.dirt : null} color={p < 0.5 ? '#ffffff' : '#3d4146'} roughness={1} /></mesh>
      {p > 0.3 && [-1, 1].map((s) => <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, s * 64]}><planeGeometry args={[400, 10]} /><meshStandardMaterial color="#3d4146" transparent opacity={neu(0)} /></mesh>)}
      {p > 0.3 && [-90, -30, 30, 90].map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x + 15, 0.07, 0]}><planeGeometry args={[9, 300]} /><meshStandardMaterial color="#45494e" transparent opacity={neu(0)} /></mesh>)}
      {/* 1926 village */}
      {old > 0.01 && <group>
        {data.houses.map((h, i) => <group key={i} position={[h.x, 0, h.z]} rotation={[0, h.rot, 0]} scale={[1, old, 1]}>
          <mesh position={[0, h.h / 2, 0]}><boxGeometry args={[h.w, h.h, h.d]} /><meshStandardMaterial map={T.adobe} roughness={1} /></mesh>
          <mesh position={[0, h.h + 0.25, 0]}><boxGeometry args={[h.w + 0.8, 0.5, h.d + 0.8]} /><meshStandardMaterial color="#6e5b3e" roughness={1} /></mesh>
          <mesh position={[0, 1.2, (h.z > 0 ? -1 : 1) * (h.d / 2 + 0.02)]}><boxGeometry args={[1, 1, 0.1]} /><meshStandardMaterial color="#2b241b" /></mesh>
          <mesh position={[2, 1.0, (h.z > 0 ? -1 : 1) * (h.d / 2 + 0.02)]}><boxGeometry args={[1.1, 2, 0.1]} /><meshStandardMaterial color="#4a3826" /></mesh>
          <mesh position={[h.w / 2 + 3, 0.6, 0]}><boxGeometry args={[0.15, 1.2, h.d + 4]} /><meshStandardMaterial color="#6a5236" /></mesh>
        </group>)}
        {data.yurts.map((y, i) => <group key={i} position={[y.x, 0, y.z]} scale={[1, old, 1]}>
          <mesh position={[0, 1.4, 0]}><cylinderGeometry args={[3.2, 3.2, 2.8, 24]} /><meshStandardMaterial color="#e8e0cf" roughness={1} /></mesh>
          <mesh position={[0, 3.5, 0]}><coneGeometry args={[3.35, 1.6, 24]} /><meshStandardMaterial color="#d9d0bd" roughness={1} /></mesh></group>)}
        {data.hay.map((h, i) => <mesh key={i} position={[h.x, 1.5 * old, h.z]} scale={[1, old, 1]}><coneGeometry args={[2.2, 3.2, 12]} /><meshStandardMaterial color="#c9a55a" roughness={1} /></mesh>)}
        {data.sheep.map((s, i) => <mesh key={i} position={[s.x + Math.sin(frame * 0.02 + i) * 0.5, 0.5, s.z]} scale={s.s * old}><sphereGeometry args={[0.8, 8, 6]} /><meshStandardMaterial color="#efeae0" /></mesh>)}
        {data.horses.map((h, i) => <group key={i} position={[h.x, 0, h.z]} rotation={[0, h.r, 0]} scale={old}>
          <mesh position={[0, 1.4, 0]}><boxGeometry args={[2.2, 0.9, 0.7]} /><meshStandardMaterial color={i % 2 ? '#5a3b22' : '#3a2a1c'} /></mesh>
          <mesh position={[1.3, 1.9, 0]} rotation={[0, 0, 0.7]}><boxGeometry args={[0.9, 0.45, 0.45]} /><meshStandardMaterial color="#3a2a1c" /></mesh>
          {[[-0.8, 0.25], [-0.8, -0.25], [0.8, 0.25], [0.8, -0.25]].map(([x, z], k) => <mesh key={k} position={[x, 0.5, z]}><boxGeometry args={[0.18, 1, 0.18]} /><meshStandardMaterial color="#2a1e14" /></mesh>)}</group>)}
        {/* horse carts on street */}
        {[-40, 25].map((x, i) => { const xx = x + ((frame * 0.12 * (i ? -1 : 1)) % 60); return <group key={i} position={[xx, 0, i ? 2 : -2]} scale={old}>
          <mesh position={[0, 1.4, 0]}><boxGeometry args={[3.5, 0.5, 1.8]} /><meshStandardMaterial color="#6b4b2b" /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[0, 0.8, s * 1.05]} rotation={[0, 0, (frame * 0.05) * (i ? -1 : 1)]}><torusGeometry args={[0.8, 0.08, 6, 16]} /><meshStandardMaterial color="#3a2a18" /></mesh>)}
          <mesh position={[3.2, 1.4, 0]}><boxGeometry args={[2.2, 0.9, 0.7]} /><meshStandardMaterial color="#4a3222" /></mesh></group>; })}
      </group>}
      {/* 2026 city */}
      {p > 0.25 && <group>
        {data.blocks.map((b, i) => { const g = neu(b.delay); const H = b.fl * 3.1; return g > 0.001 && <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, (H * g) / 2, 0]} scale={[1, g, 1]}><boxGeometry args={[b.w, H, b.d]} /><meshStandardMaterial map={b.red ? T.brickRed : T.brickBeige} roughness={0.85} /></mesh>
          <mesh position={[0, H * g + 0.3, 0]}><boxGeometry args={[b.w + 0.4, 0.6, b.d + 0.4]} /><meshStandardMaterial color="#555b61" /></mesh></group>; })}
        {/* mosque */}
        {(() => { const g = neu(0.3); return <group position={[0, 0, 40]} scale={[g, g, g]}>
          <mesh position={[0, 5, 0]}><boxGeometry args={[20, 10, 20]} /><meshStandardMaterial color="#f1efe8" /></mesh>
          <mesh position={[0, 12, 0]}><sphereGeometry args={[7, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#3aa0c8" metalness={0.4} roughness={0.3} /></mesh>
          {[[-12, -12], [12, -12], [-12, 12], [12, 12]].map(([x, z], k) => <group key={k} position={[x, 0, z]}><mesh position={[0, 12, 0]}><cylinderGeometry args={[0.9, 1.1, 24, 12]} /><meshStandardMaterial color="#f5f3ec" /></mesh><mesh position={[0, 25, 0]}><coneGeometry args={[1.1, 3, 12]} /><meshStandardMaterial color="#d4a63a" metalness={0.6} roughness={0.3} /></mesh></group>)}
        </group>; })()}
        {data.trees.map((t, i) => { const g = neu(0.1); return <mesh key={i} position={[t.x, 2.5 * t.s * g, t.z]} scale={t.s * g}><sphereGeometry args={[2, 8, 6]} /><meshStandardMaterial color="#5f8a3c" roughness={1} /></mesh>; })}
        {/* cars */}
        {Array.from({length: 14}, (_, i) => { const dir = i % 2 ? 1 : -1; const x = (((frame * 0.6 * dir + i * 37) % 300) + 300) % 300 - 150; return <mesh key={i} position={[x, 0.8, dir * 3.5]} scale={neu(0)}><boxGeometry args={[4.2, 1.5, 2]} /><meshStandardMaterial color={['#e8e8e8', '#202326', '#b5262b', '#2f5fa8'][i % 4]} metalness={0.5} roughness={0.4} /></mesh>; })}
        {/* LRT viaduct + train */}
        {showLRT && (() => { const g = neu(0.2); return <group position={[0, 0, -80]} scale={[1, g, 1]}>
          {Array.from({length: 21}, (_, k) => <mesh key={k} position={[-200 + k * 20, 6, 0]}><boxGeometry args={[2, 12, 2.5]} /><meshStandardMaterial color="#c9c6bf" /></mesh>)}
          <mesh position={[0, 12.8, 0]}><boxGeometry args={[420, 1.6, 7]} /><meshStandardMaterial color="#d8d5cf" /></mesh>
          {[0, 1, 2].map((c) => <group key={c} position={[trainX + c * 15.5, 15.6, 0]}>
            <mesh><boxGeometry args={[15, 3.6, 3.4]} /><meshStandardMaterial color="#20a5d8" metalness={0.3} roughness={0.35} /></mesh>
            <mesh position={[0, 0.5, 0]}><boxGeometry args={[14.2, 1.1, 3.5]} /><meshStandardMaterial color="#0d2a3a" metalness={0.6} roughness={0.2} /></mesh>
            <mesh position={[0, -1.4, 0]}><boxGeometry args={[15, 0.5, 3.45]} /><meshStandardMaterial color="#e9eef2" /></mesh></group>)}
        </group>; })()}
      </group>}
    </>
  );
};
const Shadows: React.FC = () => { const {scene, gl} = useThree(); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; scene.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return null; };
const CamSet: React.FC<{pos: [number, number, number]; look: [number, number, number]}> = ({pos, look}) => { const {camera} = useThree(); camera.position.set(...pos); camera.lookAt(...look); camera.updateProjectionMatrix(); return null; };
export const Village3D: React.FC<{p: number; cam: number; showLRT?: boolean; w?: number; h?: number}> = ({p, cam, showLRT, w, h}) => {
  const frame = useCurrentFrame(); const {width, height} = useVideoConfig();
  return <ThreeCanvas width={w ?? width} height={h ?? height} camera={{fov: 42, near: 0.5, far: 2000}} gl={{antialias: true}}><Village p={p} cam={cam} frame={frame} showLRT={showLRT} /></ThreeCanvas>;
};
