import * as THREE from 'three';
import {Easing, interpolate} from 'remotion';
import {px, pz} from './data';

type KF = {t: number; lon: number; lat: number; dist: number; pitch: number; yaw: number};
const c = {lon: 69.85, lat: 51.95};
const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const zer = mid([69.45, 52.75], [69.15, 53.05]);
const bur: [number, number] = [70.17, 53.05];
export const KFS: KF[] = [
  {t: 7.0, ...c, dist: 46.0, pitch: 82.0, yaw: 0},
  {t: 11.4, ...c, dist: 28.0, pitch: 52.0, yaw: -12},
  {t: 13.3, lon: zer[0], lat: zer[1], dist: 17.6, pitch: 52.0, yaw: -22},
  {t: 18.9, lon: zer[0], lat: zer[1], dist: 16.2, pitch: 48.0, yaw: -6},
  {t: 20.2, lon: 68.55, lat: 51.85, dist: 16.2, pitch: 50.0, yaw: -2},
  {t: 22.6, lon: 68.55, lat: 51.85, dist: 14.9, pitch: 46.0, yaw: 10},
  {t: 24.4, lon: bur[0], lat: bur[1], dist: 17.6, pitch: 52.0, yaw: 2},
  {t: 29.8, lon: bur[0], lat: bur[1], dist: 16.2, pitch: 48.0, yaw: 16},
  {t: 31.0, lon: 70.95, lat: 51.6, dist: 14.9, pitch: 50.0, yaw: 12},
  {t: 33.9, lon: 71.6, lat: 51.15, dist: 14.9, pitch: 50.0, yaw: 6},
  {t: 37.2, lon: 71.1, lat: 52.95, dist: 14.9, pitch: 50.0, yaw: 0},
  {t: 39.4, lon: 70.6, lat: 52.45, dist: 14.2, pitch: 50.0, yaw: -6},
  {t: 42.4, lon: 70.85, lat: 52.1, dist: 14.2, pitch: 48.0, yaw: -10},
  {t: 45.8, lon: 70.85, lat: 52.1, dist: 13.5, pitch: 46.0, yaw: -16},
  {t: 48.3, ...c, dist: 30.0, pitch: 50.0, yaw: -4},
  {t: 60.0, ...c, dist: 27.0, pitch: 46.0, yaw: 22},
];

export const camAt = (sec: number) => {
  let i = 0;
  while (i < KFS.length - 2 && sec > KFS[i + 1].t) i++;
  const a = KFS[i], b = KFS[i + 1];
  const p = interpolate(sec, [a.t, b.t], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const L = (k: keyof KF) => (a[k] as number) + ((b[k] as number) - (a[k] as number)) * p;
  const tx = px(L('lon')), tz = pz(L('lat'));
  const d = L('dist'), pi = (L('pitch') * Math.PI) / 180, yw = (L('yaw') * Math.PI) / 180;
  const pos = new THREE.Vector3(tx + d * Math.cos(pi) * Math.sin(yw), d * Math.sin(pi), tz + d * Math.cos(pi) * Math.cos(yw));
  const target = new THREE.Vector3(tx + 1.6 * Math.sin(yw), 0.4, tz + 1.6 * Math.cos(yw));
  return {pos, target};
};

export const FOV = 40, ASPECT = 1080 / 1920;
const cam = new THREE.PerspectiveCamera(FOV, ASPECT, 0.1, 500);
export const project = (sec: number, p: THREE.Vector3) => {
  const {pos, target} = camAt(sec);
  cam.position.copy(pos);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  const v = p.clone().project(cam);
  return {x: ((v.x + 1) / 2) * 1080, y: ((1 - v.y) / 2) * 1920, vis: v.z < 1};
};
