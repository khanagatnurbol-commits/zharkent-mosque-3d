import React, {useEffect, useMemo, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, useVideoConfig, staticFile, delayRender, continueRender, interpolate, Easing} from 'remotion';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';

// Real DEM (AWS Terrarium/SRTM) + Sentinel-2 cloudless 2016 texture, Belzhailau 44.42–44.86N, 78.80–79.40E
export const W_KM = 47.5, H_KM = 48.9, N = 768;
export const lonlatToXZ = (lat, lon) => [((lon - 78.80) / 0.60 - 0.5) * W_KM, ((44.86 - lat) / 0.44 - 0.5) * H_KM];
const EXAG = 1.25;
let cache = null;
const load = async () => {
  if (cache) return cache;
  const buf = await (await fetch(staticFile('orb/h768.f32'))).arrayBuffer();
  const h = new Float32Array(buf);
  const tex = await new THREE.TextureLoader().loadAsync(staticFile('orb/sat4k.jpg'));
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.PlaneGeometry(W_KM, H_KM, N - 1, N - 1);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, ((h[i] - 1000) / 1000) * EXAG);
  g.computeVertexNormals();
  cache = {g, tex, h};
  return cache;
};
export const heightAt = (x, z) => {
  if (!cache) return 2;
  const c = Math.round((x / W_KM + 0.5) * (N - 1)), r = Math.round((z / H_KM + 0.5) * (N - 1));
  const v = cache.h[Math.max(0, Math.min(N - 1, r)) * N + Math.max(0, Math.min(N - 1, c))];
  return ((v - 1000) / 1000) * EXAG;
};

const Cam = ({keys}) => {
  const f = useCurrentFrame(), {durationInFrames} = useVideoConfig();
  const {camera} = useThree();
  const t = interpolate(f, [0, durationInFrames - 1], [0, 1], {easing: Easing.inOut(Easing.cubic)});
  const seg = Math.min(keys.length - 2, Math.floor(t * (keys.length - 1)));
  const lt = t * (keys.length - 1) - seg;
  const A = keys[seg], B = keys[seg + 1];
  const lerp = (a, b) => a.map((v, i) => v + (b[i] - v) * lt);
  const pos = lerp(A.pos, B.pos), look = lerp(A.look, B.look);
  camera.position.set(...pos); camera.lookAt(...look);
  camera.fov = A.fov ?? 50; camera.updateProjectionMatrix();
  return null;
};

const Path = ({pts, color, t, width = 0.09, lift = 0.06, head = false}) => {
  const f = useCurrentFrame(), {durationInFrames} = useVideoConfig();
  const geo = useMemo(() => {
    const v = pts.map(([x, z]) => new THREE.Vector3(x, heightAt(x, z) + lift, z));
    const c = new THREE.CatmullRomCurve3(v);
    const dense = c.getPoints(120).map((p) => new THREE.Vector3(p.x, Math.max(p.y, heightAt(p.x, p.z) + lift), p.z));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dense), 240, width, 8, false);
  }, [pts]);
  const prog = t ? interpolate(f / durationInFrames, t, [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  geo.setDrawRange(0, Math.floor(geo.index.count * prog / 6) * 6);
  const curve = geo.parameters.path, u = Math.max(0.001, Math.min(1, prog));
  const at = curve.getPointAt(u), tan = curve.getTangentAt(u);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
  return (<>
    <mesh geometry={geo}><meshBasicMaterial color={color} transparent opacity={0.92} /></mesh>
    {head && prog > 0.01 && <mesh position={at} quaternion={q}><coneGeometry args={[width * 3.2, width * 8, 16]} /><meshBasicMaterial color={color} /></mesh>}
  </>);
};

export const Terrain = ({keys, sun = [-30, 12, 10], fog = '#b9c6d2', density = 0.022, light = 1.0, paths = []}) => {
  const [data, setData] = useState(cache);
  const [handle] = useState(() => (cache ? null : delayRender('terrain')));
  useEffect(() => { if (!cache) load().then((d) => { setData(d); continueRender(handle); }); }, []);
  const {width, height} = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true}} camera={{fov: 50, near: 0.05, far: 200}}>
      <fogExp2 attach="fog" args={[fog, density]} />
      <hemisphereLight args={['#dfe9f5', '#3a3326', 0.9 * light]} />
      <directionalLight position={sun} intensity={2.2 * light} color="#ffe2b8" />
      <Cam keys={keys} />
      {data && (
        <mesh geometry={data.g}>
          <meshStandardMaterial map={data.tex} roughness={1} metalness={0} />
        </mesh>
      )}
      {data && paths.map((p, i) => <Path key={i} {...p} />)}
    </ThreeCanvas>
  );
};
