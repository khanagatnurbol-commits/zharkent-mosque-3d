import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {continueRender, delayRender, staticFile} from 'remotion';
import {useAsset} from './data';
import {EOT, DECL} from './sun';

export const MW = 10;
export type Geo = {lon0: number; lon1: number; lat0: number; lat1: number; w: number; h: number; X0: number; X1: number; Y0: number; Y1: number; hw: number; hh: number; extreme: Record<string, [number, number]>; border: [number, number][][]};
const merY = (lat: number) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
export const K_H = 0.00006;

export function useGeo() {
  const g = useAsset<Geo>('kz_geo.json', 'json');
  if (g && !(g as any)._n) { g.X0 /= 256; g.X1 /= 256; g.Y0 /= 256; g.Y1 /= 256; (g as any)._n = 1; }
  return g;
}
export function lonlatToWorld(g: Geo, lon: number, lat: number, hgt: Float32Array | null): [number, number, number] {
  const MH = (MW * g.h) / g.w;
  const u = ((lon + 180) / 360 - g.X0) / (g.X1 - g.X0);
  const v = (merY(lat) - g.Y0) / (g.Y1 - g.Y0);
  let y = 0;
  if (hgt) {
    const i = Math.min(g.hw - 1, Math.max(0, Math.round(u * (g.hw - 1)))), j = Math.min(g.hh - 1, Math.max(0, Math.round(v * (g.hh - 1))));
    y = Math.max(0, hgt[j * g.hw + i]) * K_H;
  }
  return [u * MW - MW / 2, y, v * MH - MH / 2];
}

const texCache: Record<string, THREE.Texture> = {};
function useTex(name: string) {
  return useMemo(() => {
    if (texCache[name]) return texCache[name];
    const h = delayRender('tex ' + name);
    const t = new THREE.TextureLoader().load(staticFile(name), () => continueRender(h));
    t.colorSpace = name.endsWith('.jpg') ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    if (name.includes('region')) { t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; }
    texCache[name] = t;
    return t;
  }, [name]);
}

const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `;
const frag = `
uniform sampler2D tex; uniform sampler2D reg; uniform float regMix; uniform float unified; uniform float utc; uniform float shade;
uniform float lon0; uniform float lon1; uniform float Y0; uniform float Y1; uniform float decl; uniform float eot; uniform float bright;
varying vec2 vUv;
const float PI = 3.14159265;
void main(){
  vec3 col = texture2D(tex, vUv).rgb * bright;
  float r = texture2D(reg, vUv).r;
  float in5 = step(0.25, r) * step(r, 0.7); float in6 = step(0.7, r);
  vec3 c5 = vec3(0.13, 0.62, 0.72), c6 = vec3(0.96, 0.60, 0.18);
  vec3 rc = mix(in5*c5 + in6*c6, (in5+in6)*c5, unified);
  col = mix(col, col*0.45 + rc*0.75, regMix*(in5+in6));
  float lon = lon0 + vUv.x*(lon1-lon0);
  float Y = Y0 + (1.0-vUv.y)*(Y1-Y0);
  float lat = atan(sinh(PI*(1.0-2.0*Y)));
  float tst = utc + eot + 4.0*lon;
  float H = radians(tst/4.0 - 180.0);
  float d = radians(decl);
  float alt = degrees(asin(sin(lat)*sin(d) + cos(lat)*cos(d)*cos(H)));
  float day = smoothstep(-7.0, 0.3, alt);
  float tw = exp(-pow((alt+1.5)/2.6, 2.0));
  vec3 night = col*vec3(0.10,0.13,0.26) + vec3(0.0,0.01,0.03);
  vec3 lit = mix(night, col, day) + vec3(1.0,0.42,0.12)*0.22*tw;
  col = mix(col, lit, shade);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export type MapCam = {tx: number; ty: number; tz: number; dist: number; pitch: number; yaw: number; fov: number};
export function mapCamera(c: MapCam, w: number, h: number) {
  const p = (c.pitch * Math.PI) / 180, y = (c.yaw * Math.PI) / 180;
  const cam = new THREE.PerspectiveCamera(c.fov, w / h, 0.01, 200);
  cam.position.set(c.tx + c.dist * Math.sin(y) * Math.cos(p), c.ty + c.dist * Math.sin(p), c.tz + c.dist * Math.cos(y) * Math.cos(p));
  cam.up.set(0, 1, 0);
  if (c.pitch > 89) cam.up.set(-Math.sin(y), 0, -Math.cos(y));
  cam.lookAt(c.tx, c.ty, c.tz);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
}

const Rig: React.FC<{cam: THREE.PerspectiveCamera}> = ({cam}) => {
  const {camera} = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.position.copy(cam.position); c.up.copy(cam.up); c.fov = cam.fov; c.near = 0.01; c.far = 200;
  c.quaternion.copy(cam.quaternion);
  c.updateProjectionMatrix();
  return null;
};

export type Projector = (lon: number, lat: number, lift?: number) => [number, number, number];

export const MapScene: React.FC<{
  cam: MapCam; width: number; height: number; utc?: number | null; regMix?: number; unified?: number; bright?: number;
  overlay?: (p: {project: Projector; geo: Geo; hgt: Float32Array}) => React.ReactNode;
}> = ({cam, width, height, utc = null, regMix = 0, unified = 0, bright = 1, overlay}) => {
  const geo = useGeo();
  const hgt = useAsset<Float32Array>('kz_h.bin', 'bin');
  const tex = useTex('kz_color.jpg');
  const reg = useTex('kz_region.png');
  const geom = useMemo(() => {
    if (!geo || !hgt) return null;
    const MH = (MW * geo.h) / geo.w, sx = 360, sz = Math.round((360 * geo.h) / geo.w);
    const g = new THREE.PlaneGeometry(MW, MH, sx, sz);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const u = uv.getX(k), v = 1 - uv.getY(k);
      const i = Math.round(u * (geo.hw - 1)), j = Math.round(v * (geo.hh - 1));
      pos.setY(k, Math.max(0, hgt[j * geo.hw + i]) * K_H);
    }
    g.computeVertexNormals();
    return g;
  }, [geo, hgt]);
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: vert, fragmentShader: frag, uniforms: {
    tex: {value: tex}, reg: {value: reg}, regMix: {value: 0}, unified: {value: 0}, utc: {value: 0}, shade: {value: 0}, bright: {value: 1},
    lon0: {value: 0}, lon1: {value: 0}, Y0: {value: 0}, Y1: {value: 0}, decl: {value: DECL}, eot: {value: EOT}}}), [tex, reg]);
  if (!geo || !hgt || !geom) return null;
  mat.uniforms.lon0.value = geo.lon0; mat.uniforms.lon1.value = geo.lon1; mat.uniforms.Y0.value = geo.Y0; mat.uniforms.Y1.value = geo.Y1;
  mat.uniforms.regMix.value = regMix; mat.uniforms.unified.value = unified; mat.uniforms.bright.value = bright;
  mat.uniforms.utc.value = utc ?? 0; mat.uniforms.shade.value = utc === null ? 0 : 1;
  const camera = mapCamera(cam, width, height);
  const project: Projector = (lon, lat, lift = 0) => {
    const w = lonlatToWorld(geo, lon, lat, hgt);
    const p = new THREE.Vector3(w[0], w[1] + lift, w[2]).project(camera);
    return [(p.x * 0.5 + 0.5) * width, (-p.y * 0.5 + 0.5) * height, p.z];
  };
  return (
    <div style={{position: 'absolute', inset: 0, background: '#0b0f16'}}>
      <ThreeCanvas width={width} height={height} gl={{antialias: true}} camera={{fov: cam.fov}}>
        <Rig cam={camera} />
        <mesh geometry={geom} material={mat} />
      </ThreeCanvas>
      {overlay && <div style={{position: 'absolute', inset: 0}}>{overlay({project, geo, hgt})}</div>}
    </div>
  );
};
