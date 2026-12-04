import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {sunPos} from './sun';
import {useAsset} from './data';

export type Kind = 'arshaty' | 'saikyn' | 'vinogradovka' | 'zhenis' | 'astana' | 'aktau';
export type Cam = {pos: [number, number, number]; target: [number, number, number]; fov: number};

export const PLACES: Record<Kind, {lat: number; lon: number}> = {
  arshaty: {lat: 49.25, lon: 86.62},
  saikyn: {lat: 48.82, lon: 46.77},
  vinogradovka: {lat: 55.05, lon: 69.1},
  zhenis: {lat: 40.6, lon: 68.6},
  astana: {lat: 51.169, lon: 71.449},
  aktau: {lat: 43.651, lon: 51.198},
};

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// value noise
function makeNoise(seed: number) {
  const R = rng(seed), P = new Float32Array(256 * 256).map(() => R());
  const g = (x: number, y: number) => P[((y & 255) << 8) | (x & 255)];
  const n = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v;
  };
  return (x: number, y: number) => n(x, y) * 0.5 + n(x * 2.03, y * 2.03) * 0.3 + n(x * 4.1, y * 4.1) * 0.2;
}

export type Terrain = {size: number; n: number; h: Float32Array; at: (x: number, z: number) => number};
function terrainFrom(h: Float32Array, n: number, size: number): Terrain {
  const at = (x: number, z: number) => {
    const fx = Math.min(n - 1.001, Math.max(0, (x / size + 0.5) * (n - 1)));
    const fz = Math.min(n - 1.001, Math.max(0, (z / size + 0.5) * (n - 1)));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
  return {size, n, h, at};
}

function useTerrain(kind: Kind): Terrain | null {
  const dem = kind === 'arshaty' || kind === 'saikyn';
  const bin = useAsset<Float32Array>(dem ? `${kind}_h.bin` : 'kz_geo.json', dem ? 'bin' : 'json');
  const geo = useAsset<any>(dem ? `${kind}_geo.json` : 'kz_geo.json', 'json');
  return useMemo(() => {
    if (dem) {
      if (!bin || !geo) return null;
      const h = new Float32Array(bin.length);
      for (let i = 0; i < h.length; i++) h[i] = bin[i] - geo.center;
      if (kind === 'saikyn') for (let i = 0; i < h.length; i++) h[i] = h[i] * 0.6; // flat steppe, smooth DEM noise
      return terrainFrom(h, geo.n, geo.size);
    }
    const n = 192, size = kind === 'astana' ? 24000 : kind === 'aktau' ? 16000 : 16000;
    const N = makeNoise(kind.length * 17), h = new Float32Array(n * n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1) - 0.5) * size, z = (j / (n - 1) - 0.5) * size;
        let y = (N(i / 18, j / 18) - 0.5) * (kind === 'zhenis' ? 6 : 10);
        if (kind === 'aktau') {
          const coast = -300 + 160 * Math.sin(z / 700) + 90 * Math.sin(z / 230 + 1);
          const t = (x - coast) / 60;
          y = t < 0 ? -8 : t > 1 ? 14 + (N(i / 10, j / 10) - 0.5) * 6 : -8 + 22 * Math.pow(t, 0.35);
          if (x < coast - 400) y = -15;
        }
        h[j * n + i] = y;
      }
    return terrainFrom(h, n, size);
  }, [bin, geo, kind]);
}

function terrainColors(kind: Kind, t: Terrain, geom: THREE.BufferGeometry) {
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const nor = geom.attributes.normal as THREE.BufferAttribute;
  const N = makeNoise(99);
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k), ny = nor.getY(k);
    const slope = Math.acos(Math.min(1, ny)) * 57.3;
    const nz = N(x / 900 + 50, z / 900 + 50), nf = N(x / 260, z / 260);
    if (kind === 'arshaty') {
      const hAbs = y + 1342;
      const snow = new THREE.Color(0.93, 0.95, 0.99), rock = new THREE.Color(0.32, 0.3, 0.29), forest = new THREE.Color(0.12, 0.15, 0.13);
      c.copy(snow);
      const facingN = -nor.getZ(k);
      if (hAbs < 2300 && slope > 12 && facingN > -0.1 && nf > 0.45) c.lerp(forest, 0.75);
      if (slope > 38) c.lerp(rock, Math.min(1, (slope - 38) / 12));
    } else if (kind === 'saikyn') {
      const grass = new THREE.Color(0.46, 0.38, 0.24), snow = new THREE.Color(0.9, 0.92, 0.95);
      c.copy(grass).lerp(new THREE.Color(0.45, 0.38, 0.26), nf);
      if (nz > 0.62) c.lerp(snow, Math.min(1, (nz - 0.62) * 4) * 0.7);
    } else if (kind === 'vinogradovka' || kind === 'astana') {
      c.setRGB(0.92, 0.94, 0.98).lerp(new THREE.Color(0.82, 0.85, 0.9), nf * 0.6);
    } else if (kind === 'zhenis') {
      const stripe = Math.floor(x / 120 + Math.floor(z / 400) * 0.37) % 2 === 0;
      c.setRGB(0.42, 0.33, 0.24).lerp(new THREE.Color(0.52, 0.44, 0.32), stripe ? 0.8 : 0.1);
      c.lerp(new THREE.Color(0.38, 0.36, 0.26), nz * 0.4);
    } else if (kind === 'aktau') {
      c.setRGB(0.78, 0.72, 0.6).lerp(new THREE.Color(0.62, 0.56, 0.46), nf);
      if (slope > 30) c.setRGB(0.85, 0.8, 0.7).lerp(new THREE.Color(0.6, 0.55, 0.48), nz);
    }
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

const skyVert = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }`;
const skyFrag = `
uniform vec3 sunDir; varying vec3 vDir; uniform float haze;
void main(){
  vec3 d = normalize(vDir); float sa = sunDir.y;
  float t1 = smoothstep(-0.01, 0.30, sa); float t0 = smoothstep(-0.16, 0.01, sa);
  vec3 zen = mix(mix(vec3(0.015,0.022,0.06), vec3(0.055,0.10,0.25), t0), vec3(0.16,0.36,0.72), t1);
  vec3 horSun = mix(mix(vec3(0.07,0.07,0.12), vec3(1.25,0.55,0.22), t0), vec3(0.85,0.88,0.93), t1);
  vec3 horAway = mix(mix(vec3(0.04,0.05,0.10), vec3(0.34,0.33,0.50), t0), vec3(0.62,0.74,0.90), t1);
  vec2 hd = normalize(d.xz+1e-5), hs = normalize(sunDir.xz+1e-5);
  float toward = pow(0.5+0.5*dot(hd,hs), 3.0);
  vec3 hor = mix(horAway, horSun, toward);
  float e = max(d.y, 0.0);
  vec3 col = mix(hor, zen, pow(e, 0.42 + 0.3*haze));
  if (d.y < 0.0) col = hor*0.7;
  float c = max(dot(d, sunDir), 0.0);
  float vis = smoothstep(-0.05, 0.0, sa);
  col += vec3(1.0,0.7,0.45) * (pow(c, 8.0)*0.5*(1.0-t1*0.85) + pow(c,90.0)*(1.2-0.8*t1)) * vis;
  float ang = acos(clamp(c,-1.0,1.0));
  float disc = 1.0 - smoothstep(0.0044, 0.0050, ang);
  vec3 sunCol = mix(vec3(1.0,0.45,0.18), vec3(1.0,0.95,0.85), smoothstep(0.0,0.2,sa));
  col = mix(col, sunCol*3.0, disc * vis);
  col = col/(1.0+col*0.35);
  gl_FragColor = vec4(col,1.0);
  #include <colorspace_fragment>
}`;

const waterFrag = `
uniform vec3 sunDir; uniform float time; varying vec3 vW;
#include <fog_pars_fragment>
float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 p = vW.xz;
  vec3 n = vec3(0.0,1.0,0.0);
  for(int i=0;i<6;i++){
    float fi=float(i); vec2 dir = vec2(cos(fi*1.7+0.3), sin(fi*1.7+0.3));
    float k = 0.06*pow(1.7,fi); float a = 0.11/pow(1.6,fi);
    float ph = dot(dir,p)*k + time*sqrt(9.8*k)*0.9;
    n.xz -= dir * a * cos(ph) * 1.2;
  }
  n = normalize(n);
  vec3 v = normalize(vW - cameraPosition);
  vec3 r = reflect(v, n);
  float fres = 0.02 + 0.98*pow(1.0-max(dot(-v,n),0.0),5.0);
  float sa = sunDir.y; float t0 = smoothstep(-0.16,0.01,sa); float t1 = smoothstep(-0.01,0.3,sa);
  vec3 skyR = mix(mix(vec3(0.03,0.04,0.08), vec3(0.55,0.38,0.35), t0), vec3(0.45,0.58,0.75), t1);
  vec3 deep = mix(vec3(0.01,0.02,0.035), vec3(0.05,0.12,0.16), t1*0.8+0.2*t0);
  vec3 col = mix(deep, skyR, fres);
  float s = max(dot(r, sunDir), 0.0);
  float vis = smoothstep(-0.03, 0.01, sa);
  vec3 sunCol = mix(vec3(1.0,0.5,0.2), vec3(1.0,0.9,0.7), smoothstep(0.0,0.2,sa));
  col += sunCol * (pow(s, 900.0)*30.0 + pow(s, 60.0)*0.8) * vis;
  gl_FragColor = vec4(col,1.0);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const waterVert = `varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`;

type Obj = {x: number; z: number; w: number; d: number; h: number; rot: number; roof: number; kind: 'house' | 'tree' | 'poplar' | 'birch' | 'tower'};
function objects(kind: Kind, t: Terrain): Obj[] {
  const R = rng(kind.length * 31 + 7), out: Obj[] = [];
  if (kind === 'saikyn' || kind === 'vinogradovka' || kind === 'zhenis') {
    for (let gx = -6; gx <= 6; gx++)
      for (let gz = -5; gz <= 5; gz++) {
        if (R() < 0.25) continue;
        const x = gx * 70 + (R() - 0.5) * 20, z = gz * 55 + (R() - 0.5) * 16;
        out.push({x, z, w: 9 + R() * 5, d: 7 + R() * 4, h: 3 + R(), rot: (R() - 0.5) * 0.15, roof: kind === 'zhenis' ? 0.6 : 2.4 + R(), kind: 'house'});
        const tk = kind === 'zhenis' ? 'poplar' : kind === 'vinogradovka' ? 'birch' : 'tree';
        const nt = 1 + Math.floor(R() * 3);
        for (let i = 0; i < nt; i++) out.push({x: x + 12 + R() * 14, z: z + (R() - 0.5) * 30, w: 3 + R() * 2, d: 0, h: (tk === 'poplar' ? 16 : 9) + R() * 5, rot: 0, roof: 0, kind: tk});
      }
    if (kind === 'vinogradovka')
      for (let i = 0; i < 260; i++) {
        const cx = -900 + (i % 4) * 600, cz = -700 + Math.floor(i / 65) * 450;
        out.push({x: cx + (R() - 0.5) * 220, z: cz + (R() - 0.5) * 160, w: 2.5 + R() * 2, d: 0, h: 12 + R() * 6, rot: 0, roof: 0, kind: 'birch'});
      }
    if (kind === 'zhenis')
      for (let i = 0; i < 120; i++) out.push({x: -1200 + i * 20, z: 520 + (i % 2) * 6, w: 2.5, d: 0, h: 18 + R() * 5, rot: 0, roof: 0, kind: 'poplar'});
  }
  if (kind === 'astana') {
    for (let i = 0; i < 420; i++) {
      const ang = (205 + (R() - 0.5) * 70) * Math.PI / 180, dist = 900 + R() * 6000;
      const x = Math.sin(ang) * dist, z = -Math.cos(ang) * dist;
      const tall = R() < 0.12;
      out.push({x, z, w: 25 + R() * 40, d: 20 + R() * 40, h: tall ? 70 + R() * 130 : 15 + R() * 45, rot: R() * 0.3, roof: 0, kind: 'tower'});
    }
  }
  if (kind === 'aktau') {
    for (let i = 0; i < 160; i++) {
      const x = 300 + R() * 2500, z = -2500 + R() * 4000;
      out.push({x, z, w: 30 + R() * 30, d: 14 + R() * 12, h: 15 + R() * 25, rot: R() * 0.3, roof: 0, kind: 'tower'});
    }
  }
  return out.map((o) => ({...o, y: 0} as any));
}

let DETAIL: THREE.DataTexture | null = null;
function detailTex() {
  if (DETAIL) return DETAIL;
  const n = 512, N = makeNoise(5), R = rng(11), d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      // tileable-ish: blend noise with grain
      const v = 0.86 + 0.18 * N(i / 24, j / 24) + 0.06 * (R() - 0.5);
      const k = (j * n + i) * 4, c = Math.max(0, Math.min(255, v * 230));
      d[k] = c; d[k + 1] = c; d[k + 2] = c; d[k + 3] = 255;
    }
  DETAIL = new THREE.DataTexture(d, n, n);
  DETAIL.wrapS = DETAIL.wrapT = THREE.MirroredRepeatWrapping;
  DETAIL.generateMipmaps = true; DETAIL.minFilter = THREE.LinearMipmapLinearFilter; DETAIL.magFilter = THREE.LinearFilter;
  DETAIL.colorSpace = THREE.SRGBColorSpace; DETAIL.anisotropy = 8;
  DETAIL.needsUpdate = true;
  return DETAIL;
}

const CameraRig: React.FC<{cam: Cam}> = ({cam}) => {
  const {camera, gl} = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...cam.pos);
  c.fov = cam.fov; c.near = 1; c.far = 90000;
  c.lookAt(new THREE.Vector3(...cam.target));
  c.updateProjectionMatrix();
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.0;
  return null;
};

export function makeCamera(cam: Cam, w: number, h: number) {
  const c = new THREE.PerspectiveCamera(cam.fov, w / h, 1, 90000);
  c.position.set(...cam.pos);
  c.lookAt(new THREE.Vector3(...cam.target));
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
}

export const VillageScene: React.FC<{
  kind: Kind; time: number; cam: (t: Terrain) => Cam; width: number; height: number; exposure?: number;
  overlay?: (p: {project: (v: [number, number, number]) => [number, number, number]; sun: ReturnType<typeof sunPos>; cam: Cam; terrain: Terrain}) => React.ReactNode;
}> = ({kind, time, cam, width, height, exposure = 1, overlay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = useTerrain(kind);
  const P = PLACES[kind];
  const sun = sunPos(P.lat, P.lon, time);
  const sd = new THREE.Vector3(...sun.dir);

  const geom = useMemo(() => {
    if (!t) return null;
    const g = new THREE.PlaneGeometry(t.size, t.size, t.n - 1, t.n - 1);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) pos.setY(k, t.h[k]);
    g.computeVertexNormals();
    terrainColors(kind, t, g);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const rep = t.size / (kind === 'arshaty' ? 400 : 60);
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * rep, uv.getY(k) * rep);
    return g;
  }, [t, kind]);

  const objs = useMemo(() => (t ? objects(kind, t).map((o) => ({...o, y: t.at(o.x, o.z)})) : []), [t, kind]);

  const skyMat = useMemo(() => new THREE.ShaderMaterial({vertexShader: skyVert, fragmentShader: skyFrag, uniforms: {sunDir: {value: new THREE.Vector3()}, haze: {value: 0}}, side: THREE.BackSide, depthWrite: false}), []);
  skyMat.uniforms.sunDir.value.copy(sd);
  skyMat.uniforms.haze.value = kind === 'arshaty' ? 0.2 : 0.5;
  const waterMat = useMemo(() => new THREE.ShaderMaterial({vertexShader: waterVert, fragmentShader: waterFrag, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {sunDir: {value: new THREE.Vector3()}, time: {value: 0}}]), fog: true}), []);
  waterMat.uniforms.sunDir.value.copy(sd);
  waterMat.uniforms.time.value = frame / fps;

  if (!t || !geom) return null;
  const c = cam(t);
  const camera = makeCamera(c, width, height);
  const project = (v: [number, number, number]) => {
    const p = new THREE.Vector3(...v).project(camera);
    return [(p.x * 0.5 + 0.5) * width, (-p.y * 0.5 + 0.5) * height, p.z] as [number, number, number];
  };

  const alt = sun.alt;
  const lightK = THREE.MathUtils.smoothstep(alt, -1.1, 1.6);
  const warm = THREE.MathUtils.smoothstep(alt, 0, 18);
  const lightCol = new THREE.Color(1.0, 0.5 + 0.45 * warm, 0.28 + 0.6 * warm);
  const t0 = THREE.MathUtils.smoothstep(alt, -9, 0.5), t1 = THREE.MathUtils.smoothstep(alt, 0, 17);
  const ambSky = new THREE.Color().setRGB(0.05 + 0.3 * t0 + 0.35 * t1, 0.06 + 0.32 * t0 + 0.4 * t1, 0.12 + 0.45 * t0 + 0.4 * t1);
  const fogCol = new THREE.Color().setRGB(0.05 + 0.5 * t0 + 0.2 * t1, 0.06 + 0.4 * t0 + 0.35 * t1, 0.1 + 0.4 * t0 + 0.45 * t1);
  const tgt = new THREE.Vector3(...c.target);
  const ext = kind === 'arshaty' ? 14000 : kind === 'astana' ? 7000 : kind === 'aktau' ? 3000 : 700;
  const lpos = tgt.clone().add(sd.clone().multiplyScalar(ext * 2));
  const night = 1 - t0;

  const houses = objs.filter((o) => o.kind === 'house');
  const trees = objs.filter((o) => o.kind !== 'house' && o.kind !== 'tower');
  const towers = objs.filter((o) => o.kind === 'tower');

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <ThreeCanvas width={width} height={height} shadows={{type: THREE.PCFSoftShadowMap} as any} gl={{antialias: true}} camera={{fov: c.fov, near: 1, far: 90000}}>
        <CameraRig cam={c} />
        {kind === 'arshaty' ? <fogExp2 attach="fog" args={[fogCol.getHex(), 0.000018]} /> : <fogExp2 attach="fog" args={[fogCol.getHex(), kind === 'saikyn' || kind === 'zhenis' || kind === 'vinogradovka' ? 0.00012 : 0.00006]} />}
        <mesh material={skyMat} renderOrder={-1}>
          <sphereGeometry args={[80000, 48, 24]} />
        </mesh>
        <hemisphereLight args={[ambSky, new THREE.Color(0.30, 0.32, 0.40).multiplyScalar(0.4 + 0.6 * t0), (1.3 - 0.4 * t1) * exposure]} />
        <directionalLight
          position={lpos.toArray()}
          color={lightCol}
          intensity={(6.5 - 3.5 * t1) * lightK * exposure}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-ext} shadow-camera-right={ext} shadow-camera-top={ext} shadow-camera-bottom={-ext}
          shadow-camera-near={10} shadow-camera-far={ext * 5}
          shadow-bias={-0.0004}
          shadow-normalBias={kind === 'arshaty' ? 40 : 0.5}
        >
          <object3D attach="target" position={tgt.toArray()} />
        </directionalLight>
        <mesh geometry={geom} receiveShadow castShadow>
          <meshStandardMaterial vertexColors map={detailTex()} roughness={0.92} metalness={0} />
        </mesh>
        {kind === 'aktau' && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]} material={waterMat}>
            <planeGeometry args={[160000, 160000, 1, 1]} />
          </mesh>
        )}
        {houses.map((o, i) => (
          <group key={'h' + i} position={[o.x, o.y, o.z]} rotation={[0, o.rot, 0]}>
            <mesh position={[0, o.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[o.w, o.h, o.d]} />
              <meshStandardMaterial color={kind === 'zhenis' ? '#c9b99a' : '#d8d2c6'} roughness={0.9} />
            </mesh>
            <mesh position={[0, o.h + o.roof / 2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[o.w * 0.78, o.roof, o.d * 0.78]} castShadow receiveShadow>
              <coneGeometry args={[1, 1, 4]} />
              <meshStandardMaterial color={kind === 'saikyn' ? '#5a6b78' : kind === 'vinogradovka' ? '#e8ecf2' : '#8a7a68'} roughness={0.8} />
            </mesh>
                      </group>
        ))}
        {trees.map((o, i) => (
          <group key={'t' + i} position={[o.x, o.y, o.z]}>
            <mesh position={[0, o.h * 0.25, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.25, o.h * 0.5, 5]} />
              <meshStandardMaterial color={o.kind === 'birch' ? '#e9e6df' : '#3a2f26'} />
            </mesh>
            <mesh position={[0, o.h * (o.kind === 'poplar' ? 0.55 : 0.65), 0]} scale={o.kind === 'poplar' ? [o.w * 0.45, o.h * 0.48, o.w * 0.45] : [o.w, o.h * 0.38, o.w]} castShadow>
              <sphereGeometry args={[1, 8, 6]} />
              <meshStandardMaterial color={o.kind === 'poplar' && kind === 'zhenis' ? '#5d5a3c' : '#4a4038'} roughness={1} transparent opacity={0.55} depthWrite={false} />
            </mesh>
          </group>
        ))}
        {towers.map((o, i) => (
          <mesh key={'w' + i} position={[o.x, o.y + o.h / 2, o.z]} rotation={[0, o.rot, 0]} castShadow receiveShadow>
            <boxGeometry args={[o.w, o.h, o.d]} />
            <meshStandardMaterial color={i % 3 === 0 ? '#8d9aa8' : i % 3 === 1 ? '#c8c4bc' : '#a4a9ad'} roughness={0.55} metalness={0.25} emissive={new THREE.Color(1, 0.8, 0.5)} emissiveIntensity={night * 0.12 * ((i * 7) % 5 === 0 ? 1 : 0.3)} />
          </mesh>
        ))}
      </ThreeCanvas>
      {overlay && <div style={{position: 'absolute', inset: 0}}>{overlay({project, sun, cam: c, terrain: t})}</div>}
    </div>
  );
};
