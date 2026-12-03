import React, {useMemo, useEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame, interpolate, Easing} from 'remotion';
import {FontLoader} from 'three/examples/jsm/loaders/FontLoader.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import fontJson from '../public/montserrat_800.typeface.json';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const FONT = new FontLoader().parse(fontJson as any);

export const C = {
  navy: '#0a1a33',
  deep: '#061020',
  graphite: '#2b313b',
  grey: '#8b95a5',
  white: '#f2f5fa',
  red: '#e0162b',
  redDark: '#7a0613',
  accent: '#3d7bd9',
  yellow: '#ffd23f',
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const ease = Easing.bezier(0.45, 0, 0.2, 1);
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
/** 0..1 progress between frames a..b with easing */
export const prog = (f: number, a: number, b: number, e = ease) =>
  interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});
export const sec = (s: number) => Math.round(s * FPS);

type V3 = [number, number, number];
export type CamKey = {f: number; p: V3; t: V3; fov?: number};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const sampleCam = (keys: CamKey[], f: number) => {
  if (f <= keys[0].f) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f <= b.f) {
      const k = ease((f - a.f) / (b.f - a.f));
      return {
        f,
        p: a.p.map((v, j) => lerp(v, b.p[j], k)) as V3,
        t: a.t.map((v, j) => lerp(v, b.t[j], k)) as V3,
        fov: lerp(a.fov ?? 40, b.fov ?? a.fov ?? 40, k),
      };
    }
  }
  return keys[keys.length - 1];
};

/** Frame-driven cinematic camera with a subtle organic drift */
export const CameraRig: React.FC<{keys: CamKey[]; drift?: number}> = ({keys, drift = 0.04}) => {
  const frame = useCurrentFrame();
  const {camera} = useThree();
  const s = sampleCam(keys, frame);
  const t = frame / FPS;
  const dx = Math.sin(t * 0.7) * drift + Math.sin(t * 1.9) * drift * 0.3;
  const dy = Math.cos(t * 0.53) * drift * 0.8;
  camera.position.set(s.p[0] + dx, s.p[1] + dy, s.p[2]);
  camera.lookAt(s.t[0], s.t[1], s.t[2]);
  const pc = camera as THREE.PerspectiveCamera;
  if (pc.fov !== (s.fov ?? 40)) {
    pc.fov = s.fov ?? 40;
    pc.updateProjectionMatrix();
  }
  return null;
};

/** Procedural studio environment map for realistic reflections (no network). */
export const RoomEnv: React.FC<{intensity?: number}> = ({intensity = 0.6}) => {
  const {gl, scene} = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    (scene as any).environmentIntensity = intensity;
    return () => {
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
};

export const fmtSpaces = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** Extruded 3D typography (Montserrat ExtraBold, full Kazakh Cyrillic) */
export const Text3D: React.FC<{
  text: string;
  size?: number;
  depth?: number;
  color?: string;
  side?: string;
  emissive?: string;
  emissiveIntensity?: number;
  align?: 'center' | 'left' | 'right';
  opacity?: number;
  metalness?: number;
  roughness?: number;
  position?: V3;
  rotation?: V3;
  scale?: number | V3;
  castShadow?: boolean;
}> = ({text, size = 1, depth = 0.3, color = C.white, side, emissive = '#000000', emissiveIntensity = 0.0, align = 'center', opacity = 1, metalness = 0.35, roughness = 0.3, castShadow = true, ...rest}) => {
  const geo = useMemo(() => {
    const g = new TextGeometry(text, {
      font: FONT,
      size,
      depth,
      curveSegments: 5,
      bevelEnabled: true,
      bevelThickness: depth * 0.12,
      bevelSize: size * 0.018,
      bevelSegments: 2,
    });
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    const w = bb.max.x - bb.min.x;
    const ox = align === 'center' ? -bb.min.x - w / 2 : align === 'right' ? -bb.max.x : -bb.min.x;
    g.translate(ox, -size * 0.36, -depth / 2);
    return g;
  }, [text, size, depth, align]);
  useEffect(() => () => geo.dispose(), [geo]);
  const transparent = opacity < 1;
  return (
    <mesh geometry={geo} castShadow={castShadow} {...(rest as any)}>
      <meshPhysicalMaterial attach="material-0" color={color} emissive={emissive} emissiveIntensity={emissiveIntensity} metalness={metalness} roughness={roughness} clearcoat={0.6} clearcoatRoughness={0.2} transparent={transparent} opacity={opacity} />
      <meshStandardMaterial attach="material-1" color={side ?? color} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.35} metalness={metalness} roughness={roughness + 0.15} transparent={transparent} opacity={opacity} />
    </mesh>
  );
};

/** Canvas-drawn texture helper (fonts are guaranteed loaded by FontGate) */
export const useCanvasTexture = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, deps: any[] = []) => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d')!;
    draw(ctx, w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
};

export const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/** Deterministic pseudo random */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Gradient sky dome */
export const SkyDome: React.FC<{top: string; bottom: string; radius?: number}> = ({top, bottom, radius = 400}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {top: {value: new THREE.Color(top)}, bottom: {value: new THREE.Color(bottom)}},
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float k = smoothstep(-0.15,0.6,vP.y); gl_FragColor = vec4(mix(bottom,top,k),1.0);
#include <colorspace_fragment>
}`,
      }),
    [top, bottom]
  );
  return (
    <mesh material={mat} renderOrder={-10}>
      <sphereGeometry args={[radius, 32, 16]} />
    </mesh>
  );
};

/** Fake volumetric light shaft (additive cone with soft falloff) */
export const LightShaft: React.FC<{position: V3; rotation?: V3; length?: number; radius?: number; color?: string; opacity?: number}> = ({position, rotation = [0, 0, 0], length = 10, radius = 2, color = '#9cc4ff', opacity = 0.12}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {c: {value: new THREE.Color(color)}, o: {value: opacity}},
        vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 c; uniform float o; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN,vV)),1.5); float fall = pow(vUv.y,1.6); gl_FragColor=vec4(c, o*edge*fall); }`,
      }),
    [color, opacity]
  );
  return (
    <mesh position={position} rotation={rotation as any} material={mat}>
      <cylinderGeometry args={[radius * 0.15, radius, length, 32, 1, true]} />
    </mesh>
  );
};

/** Floating dust particles catching the light (adds volumetric feel) */
export const Dust: React.FC<{count?: number; spread?: V3; center?: V3; size?: number; color?: string; opacity?: number}> = ({count = 400, spread = [20, 10, 20], center = [0, 4, 0], size = 0.05, color = '#cfe0ff', opacity = 0.5}) => {
  const frame = useCurrentFrame();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      a[i * 3] = (rand(i) - 0.5) * spread[0];
      a[i * 3 + 1] = (rand(i + 1000) - 0.5) * spread[1];
      a[i * 3 + 2] = (rand(i + 2000) - 0.5) * spread[2];
    }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    return g;
  }, [count, spread[0], spread[1], spread[2]]);
  const t = frame / FPS;
  return (
    <points geometry={geo} position={[center[0] + Math.sin(t * 0.2) * 0.3, center[1] + t * 0.05, center[2]]}>
      <pointsMaterial size={size} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
};

/** Places children in camera space (keeps hero typography framed regardless of camera move) */
export const CamSpace: React.FC<{distance?: number; children: React.ReactNode}> = ({distance = 12, children}) => {
  const {camera} = useThree();
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  return (
    <group position={camera.position.clone().add(dir.multiplyScalar(distance))} quaternion={camera.quaternion.clone()}>
      {children}
    </group>
  );
};

/** Glowing animated connection (drawn progressively along a curve) */
export const FlowLine: React.FC<{from: V3; to: V3; lift?: number; k: number; color?: string; radius?: number; pulses?: number; t?: number}> = ({from, to, lift = 1, k, color = '#4f8fff', radius = 0.015, pulses = 3, t = 0}) => {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const m = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, lift, 0));
    return new THREE.QuadraticBezierCurve3(a, m, b);
  }, [from[0], from[1], from[2], to[0], to[1], to[2], lift]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 64, radius, 6, false), [curve, radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  if (k <= 0) return null;
  const idx = geo.index!.count;
  geo.setDrawRange(0, Math.floor((idx * Math.min(1, k)) / 36) * 36);
  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial color={color} transparent opacity={0.85} toneMapped={false} />
      </mesh>
      {k >= 1
        ? new Array(pulses).fill(0).map((_, i) => {
            const u = (t * 0.6 + i / pulses) % 1;
            const p = curve.getPoint(u);
            return (
              <mesh key={i} position={p}>
                <sphereGeometry args={[radius * 3.5, 10, 8]} />
                <meshBasicMaterial color={'#ffffff'} toneMapped={false} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

/** Grid floor that fades into darkness */
export const GridFloor: React.FC<{size?: number; color?: string; y?: number; cell?: number}> = ({size = 80, color = '#2f5fae', y = 0, cell = 1}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {c: {value: new THREE.Color(color)}, cell: {value: cell}},
        vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `uniform vec3 c; uniform float cell; varying vec3 vW; void main(){ vec2 g = abs(fract(vW.xz/cell-0.5)-0.5)/fwidth(vW.xz/cell); float l = 1.0-min(min(g.x,g.y),1.0); float fade = 1.0-smoothstep(4.0,22.0,length(vW.xz)); gl_FragColor=vec4(c, l*0.55*fade); }`,
        extensions: {derivatives: true} as any,
      }),
    [color, cell]
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
};
