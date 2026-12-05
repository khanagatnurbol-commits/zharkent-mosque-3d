import React, {useMemo, useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {G, LAKES, MAP_H, colH, px, pz} from './data';
import {camAt} from './camera';

const shapeOf = (pts: [number, number][]) => {
  const s = new THREE.Shape();
  pts.forEach(([lo, la], i) => (i ? s.lineTo(px(lo), -pz(la)) : s.moveTo(px(lo), -pz(la))));
  return s;
};

// жер бетіне ұқсас процедуралық текстура (дала, егістік дақтары)
const steppeTex = () => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1024;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#6f7d45';
  g.fillRect(0, 0, 1024, 1024);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const cols = ['#7d8a4c', '#8a8f52', '#5f7040', '#9a9358', '#6a7a3e', '#a39a5e', '#4f6638'];
  for (let i = 0; i < 520; i++) {
    g.fillStyle = cols[Math.floor(r() * cols.length)];
    g.globalAlpha = 0.35 + r() * 0.5;
    g.save();
    g.translate(r() * 1024, r() * 1024);
    g.rotate((r() - 0.5) * 0.5);
    g.fillRect(0, 0, 20 + r() * 90, 14 + r() * 70);
    g.restore();
  }
  // орман дақтары (солтүстік)
  for (let i = 0; i < 260; i++) {
    g.fillStyle = r() > 0.5 ? '#2f4a2a' : '#3b5532';
    g.globalAlpha = 0.5;
    g.beginPath();
    g.arc(r() * 1024, r() * 380, 4 + r() * 14, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.2, 0.2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const Cam: React.FC<{sec: number}> = ({sec}) => {
  const {camera} = useThree();
  useLayoutEffect(() => {
    const {pos, target} = camAt(sec);
    camera.position.copy(pos);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }, [sec, camera]);
  return null;
};

export const MapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sec = frame / fps;
  const geo = useMemo(() => {
    const ak = new THREE.ExtrudeGeometry(shapeOf(G.akmola), {depth: MAP_H, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2});
    const ast = new THREE.ExtrudeGeometry(shapeOf(G.astana), {depth: MAP_H + 0.12, bevelEnabled: false});
    const nb = ['nk', 'qost', 'qar', 'pav'].map((k) => new THREE.ExtrudeGeometry(shapeOf(G[k]), {depth: 0.12, bevelEnabled: false}));
    const edge = new THREE.EdgesGeometry(ak, 30);
    return {ak, ast, nb, edge, tex: steppeTex()};
  }, []);
  const rise = spring({frame: frame - 7 * fps, fps, config: {damping: 14, mass: 0.9}});
  return (
    <>
      <Cam sec={sec} />
      <color attach="background" args={['#0b1118']} />
      <fog attach="fog" args={['#0b1118', 30, 75]} />
      <hemisphereLight args={['#cfe6ff', '#2a2418', 0.7]} />
      <directionalLight position={[-14, 22, 10]} intensity={2.4} color="#fff1d6" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-25} shadow-camera-right={25} shadow-camera-top={25} shadow-camera-bottom={-25} />
      <ambientLight intensity={0.25} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial color="#1a2129" roughness={1} />
      </mesh>
      {geo.nb.map((g, i) => (
        <mesh key={i} geometry={g} rotation-x={-Math.PI / 2} receiveShadow>
          <meshStandardMaterial color="#2b3540" roughness={0.95} />
        </mesh>
      ))}
      <group scale-y={Math.max(0.02, rise)}>
        <mesh geometry={geo.ak} rotation-x={-Math.PI / 2} castShadow receiveShadow>
          <meshStandardMaterial attach="material-0" map={geo.tex} roughness={0.92} />
          <meshStandardMaterial attach="material-1" color="#5b4a33" roughness={0.9} />
        </mesh>
        <lineSegments geometry={geo.edge} rotation-x={-Math.PI / 2}>
          <lineBasicMaterial color="#ffd36b" transparent opacity={0.85} />
        </lineSegments>
        <mesh geometry={geo.ast} rotation-x={-Math.PI / 2} castShadow>
          <meshStandardMaterial color="#c9d2dc" roughness={0.5} metalness={0.2} />
        </mesh>
      </group>
      {LAKES.map((l, i) => {
        const g = spring({frame: frame - l.t * fps, fps, config: {damping: 13, mass: 0.8}});
        const h = colH(l.ha) * g;
        const col = l.sport ? '#ffb02e' : '#2fb8ff';
        const rr = 0.08 + Math.sqrt(l.ha) * 0.011;
        const active = sec >= l.t && sec < (LAKES[i + 1]?.t ?? 46.5);
        const pulse = active ? 0.6 + 0.4 * Math.sin(sec * 8) : 0.25;
        return (
          <group key={l.name} position={[px(l.lon), MAP_H + 0.07, pz(l.lat)]}>
            {/* су айдыны */}
            <mesh rotation-x={-Math.PI / 2} position-y={0.005} scale={Math.max(0.001, g)}>
              <circleGeometry args={[rr * 1.9, 48]} />
              <meshStandardMaterial color="#1d6fa8" roughness={0.15} metalness={0.4} emissive="#0d4b7a" emissiveIntensity={0.6} />
            </mesh>
            <mesh rotation-x={-Math.PI / 2} position-y={0.01} scale={Math.max(0.001, g * (1 + (sec * 0.8 + i * 0.3) % 1))}>
              <ringGeometry args={[rr * 1.85, rr * 2.05, 48]} />
              <meshBasicMaterial color={col} transparent opacity={pulse * (1 - ((sec * 0.8 + i * 0.3) % 1))} />
            </mesh>
            {h > 0.01 && (
              <mesh position-y={h / 2} castShadow>
                <cylinderGeometry args={[rr, rr, h, 40]} />
                <meshStandardMaterial color={col} emissive={col} emissiveIntensity={active ? 0.75 : 0.35} roughness={0.25} metalness={0.3} transparent opacity={0.92} />
              </mesh>
            )}
          </group>
        );
      })}
    </>
  );
};
