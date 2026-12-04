import * as THREE from 'three';
import {CAMERA, Cam, KF} from './timeline';

export const W = 1080;
export const H = 1920;
export const FOCUS_Y = 900; // where the camera target appears on screen

export const ll2v = (lon: number, lat: number, r = 1) => {
  const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180;
  return new THREE.Vector3(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo));
};

const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10); // smootherstep

export const interp = (kf: KF[], t: number, smooth = true) => {
  if (t <= kf[0][0]) return kf[0][1];
  for (let i = 1; i < kf.length; i++) {
    if (t <= kf[i][0]) {
      const [t0, v0] = kf[i - 1], [t1, v1] = kf[i];
      if (t1 === t0) return v1;
      const x = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * (smooth ? ease(x) : x);
    }
  }
  return kf[kf.length - 1][1];
};

export const camAt = (t: number): Cam => {
  const c = CAMERA;
  let i = 0;
  while (i + 1 < c.length && c[i + 1].t <= t) i++;
  const a = c[i];
  const b = c[i + 1];
  if (!b || b.cut || t <= a.t) return a;
  const x = ease(Math.min(1, (t - a.t) / (b.t - a.t)));
  // altitude interpolated in log space; mid-flight "zoom out" for long hops
  const la = Math.log(a.alt), lb = Math.log(b.alt);
  const dist = Math.hypot(b.lon - a.lon, b.lat - a.lat);
  const amax = Math.max(a.alt, b.alt);
  const hop = Math.max(0, Math.log(amax + dist / 45) - Math.log(amax)) * Math.sin(Math.PI * x) * 0.9;
  return {
    t,
    lon: a.lon + (b.lon - a.lon) * x,
    lat: a.lat + (b.lat - a.lat) * x,
    alt: Math.exp(la + (lb - la) * x + hop),
    tilt: (a.tilt ?? 0) + ((b.tilt ?? 0) - (a.tilt ?? 0)) * x,
  };
};

export const makeCamera = (t: number) => {
  const c = camAt(t);
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.001, 100);
  const T = ll2v(c.lon, c.lat, 1);
  const up = new THREE.Vector3(0, 1, 0);
  const east = new THREE.Vector3().crossVectors(up, T).normalize();
  const north = new THREE.Vector3().crossVectors(T, east).normalize();
  const tilt = ((c.tilt ?? 0) * Math.PI) / 180;
  // distance so that 'alt' = visible half-height in earth radii (roughly)
  const d = c.alt / Math.tan((15 * Math.PI) / 180);
  const dir = T.clone().multiplyScalar(Math.cos(tilt)).add(north.clone().multiplyScalar(-Math.sin(tilt)));
  const pos = T.clone().add(dir.multiplyScalar(d));
  cam.position.copy(pos);
  cam.up.copy(north);
  cam.lookAt(T);
  cam.setViewOffset(W, H, 0, (H / 2 - FOCUS_Y) * 1, W, H);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
};

// project lon/lat to screen; returns null if on far side
export const project = (cam: THREE.PerspectiveCamera, lon: number, lat: number, r = 1.001) => {
  const p = ll2v(lon, lat, r);
  const toCam = cam.position.clone().sub(p);
  if (p.dot(toCam) <= 0) return null;
  const v = p.clone().project(cam);
  if (v.z > 1) return null;
  return {x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, facing: p.clone().normalize().dot(toCam.normalize())};
};

export type Box = {x: number; y: number; w: number; h: number};
export const overlap = (a: Box, b: Box, pad = 6) =>
  a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
