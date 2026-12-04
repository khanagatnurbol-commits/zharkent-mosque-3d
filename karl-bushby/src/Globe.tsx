import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Line2} from 'three/examples/jsm/lines/Line2.js';
import {LineGeometry} from 'three/examples/jsm/lines/LineGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {H, W, camAt, interp, ll2v, makeCamera} from './geo';
import {KM, ROUTE_ALPHA} from './timeline';

type Route = {pts: [number, number, number, string][]; total: number};
const COLORS: Record<string, number> = {land: 0xff3b30, swim: 0x22d3ee, ice: 0xbfe6ff};

type Scene = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  routeGroup: THREE.Group;
  marker: THREE.Sprite;
  halo: THREE.Sprite;
  floes: THREE.Mesh;
  floeTex: THREE.Texture;
  kaz: Line2;
  closed: THREE.Group;
  strait: Line2;
  bosph: Line2;
  route: Route;
  mats: LineMaterial[];
};

const glowTex = (inner: string, outer: string) => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.25, inner);
  gr.addColorStop(0.45, outer);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const loadTex = (url: string) =>
  new Promise<THREE.Texture>((res, rej) => new THREE.TextureLoader().load(url, (t) => res(t), undefined, rej));

const lineMat = (color: number, width: number, opacity = 1, dashed = false) => {
  const m = new LineMaterial({color, linewidth: width, transparent: true, opacity, dashed, dashSize: 0.004, gapSize: 0.003, depthTest: true});
  m.resolution.set(W, H);
  return m;
};

const fromLL = (pts: number[][], r: number) => {
  const a: number[] = [];
  for (const [lo, la] of pts) {
    const v = ll2v(lo, la, r);
    a.push(v.x, v.y, v.z);
  }
  return a;
};

const build = async (canvas: HTMLCanvasElement): Promise<Scene> => {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, alpha: false});
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);

  const [earthTex, floeTex, seaMask, route, borders, kaz, patches] = await Promise.all([
    loadTex(staticFile('tex/earth.jpg')),
    loadTex(staticFile('tex/floes.png')),
    loadTex(staticFile('tex/bering_seamask.png')),
    fetch(staticFile('route.json')).then((r) => r.json()),
    fetch(staticFile('borders.json')).then((r) => r.json()),
    fetch(staticFile('kaz.json')).then((r) => r.json()),
    fetch(staticFile('tex/patches.json')).then((r) => r.json()),
  ]);
  earthTex.colorSpace = THREE.SRGBColorSpace;
  earthTex.anisotropy = 8;

  // Earth
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 256, 128),
    new THREE.MeshPhongMaterial({map: earthTex, bumpMap: earthTex, bumpScale: 0.004, shininess: 6, specular: new THREE.Color(0x0a1020)}),
  );
  scene.add(earth);
  // hi-res regional satellite patches
  for (const p of patches) {
    const t = await loadTex(staticFile(`tex/${p.name}.png`));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const d2r = Math.PI / 180;
    const g = new THREE.SphereGeometry(1.0002, 96, 96, (p.lon0 + 180) * d2r, (p.lon1 - p.lon0) * d2r, (90 - p.lat1) * d2r, (p.lat1 - p.lat0) * d2r);
    const m = new THREE.Mesh(g, new THREE.MeshPhongMaterial({map: t, bumpMap: t, bumpScale: 0.002, transparent: true, shininess: 6, depthWrite: false}));
    m.renderOrder = 1;
    scene.add(m);
  }
  // Drifting sea ice on the Bering strait
  floeTex.colorSpace = THREE.SRGBColorSpace;
  floeTex.wrapS = floeTex.wrapT = THREE.RepeatWrapping;
  floeTex.repeat.set(4, 2.5);
  const bp = patches.find((p: any) => p.name === 'bering');
  const d2r = Math.PI / 180;
  const floes = new THREE.Mesh(
    new THREE.SphereGeometry(1.0005, 96, 96, (bp.lon0 + 180) * d2r, (bp.lon1 - bp.lon0) * d2r, (90 - bp.lat1) * d2r, (bp.lat1 - bp.lat0) * d2r),
    new THREE.MeshPhongMaterial({map: floeTex, alphaMap: seaMask, transparent: true, depthWrite: false, shininess: 30}),
  );
  floes.renderOrder = 2;
  scene.add(floes);

  // Atmosphere
  const atm = new THREE.Mesh(
    new THREE.SphereGeometry(1.06, 128, 64),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.0); vP = p.xyz; gl_Position = projectionMatrix*p; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vP; void main(){ float d = dot(normalize(-vP), vN); float i = pow(clamp(-d * 3.0, 0.0, 1.0), 3.0); gl_FragColor = vec4(0.30, 0.62, 1.0, 1.0) * i * 0.75; }`,
    }),
  );
  scene.add(atm);
  const rim = new THREE.Mesh(
    new THREE.SphereGeometry(1.003, 128, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.0); vP = p.xyz; gl_Position = projectionMatrix*p; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vP; void main(){ float f = pow(1.0 - max(dot(normalize(-vP), vN), 0.0), 3.5); gl_FragColor = vec4(0.35,0.65,1.0,1.0)*f*0.55; }`,
    }),
  );
  rim.renderOrder = 3;
  scene.add(rim);

  // Stars
  const sg = new THREE.BufferGeometry();
  const sp: number[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 4000; i++) {
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, r = 40;
    sp.push(r * Math.sqrt(1 - u * u) * Math.cos(th), r * u, r * Math.sqrt(1 - u * u) * Math.sin(th));
  }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({color: 0xbfd4ff, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.8})));

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 1.35));
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.6);
  sun.name = 'sun';
  scene.add(sun);

  const mats: LineMaterial[] = [];
  // Borders
  const bpos: number[] = [];
  for (const line of borders as number[][][]) {
    for (let i = 1; i < line.length; i++) {
      const a = ll2v(line[i - 1][0], line[i - 1][1], 1.0008), b = ll2v(line[i][0], line[i][1], 1.0008);
      bpos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const bg = new LineSegmentsGeometry();
  bg.setPositions(bpos);
  const bm = lineMat(0xffffff, 1.3, 0.38);
  mats.push(bm);
  const bl = new LineSegments2(bg, bm);
  bl.renderOrder = 4;
  scene.add(bl);

  // Kazakhstan outline (gold)
  const big = (kaz.KAZ as number[][][]).sort((a, b) => b.length - a.length)[0];
  const kg = new LineGeometry();
  kg.setPositions(fromLL(big, 1.0012));
  const km = lineMat(0xffc93c, 4, 0);
  mats.push(km);
  const kazLine = new Line2(kg, km);
  kazLine.renderOrder = 6;
  scene.add(kazLine);

  // Bering strait width (narrowest, dashed)
  const stg = new LineGeometry();
  stg.setPositions(fromLL([[-168.09, 65.61], [-169.65, 66.08]], 1.0015));
  const stm = lineMat(0xffffff, 3, 0, true);
  stm.dashSize = 0.002; stm.gapSize = 0.0015;
  mats.push(stm);
  const strait = new Line2(stg, stm);
  strait.computeLineDistances();
  strait.renderOrder = 7;
  scene.add(strait);

  // Bosphorus: Europe/Asia divide (dashed gold)
  const bsg = new LineGeometry();
  bsg.setPositions(fromLL([[29.11, 41.23], [29.06, 41.12], [29.03, 41.05], [29.0, 41.0], [28.99, 40.96]], 1.0015));
  const bsm = lineMat(0xffc93c, 3, 0, true);
  bsm.dashSize = 0.0006; bsm.gapSize = 0.0005;
  mats.push(bsm);
  const bosph = new Line2(bsg, bsm);
  bosph.computeLineDistances();
  bosph.renderOrder = 7;
  scene.add(bosph);

  // Closed routes (Iran, Russia) dashed red
  const closed = new THREE.Group();
  for (const seg of [[[58.4, 37.95], [55.0, 36.5], [52.5, 35.7]], [[51.4, 45.0], [49.5, 46.0], [48.0, 46.35]]]) {
    const g = new LineGeometry();
    g.setPositions(fromLL(seg, 1.0015));
    const m = lineMat(0xff5a4f, 4, 0, true);
    m.dashSize = 0.012; m.gapSize = 0.008;
    mats.push(m);
    const l = new Line2(g, m);
    l.computeLineDistances();
    closed.add(l);
  }
  scene.add(closed);

  const routeGroup = new THREE.Group();
  scene.add(routeGroup);

  const marker = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex('rgba(255,255,255,1)', 'rgba(255,80,60,0.6)'), depthTest: false, transparent: true, sizeAttenuation: false}));
  marker.renderOrder = 20;
  scene.add(marker);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex('rgba(255,90,70,0.0)', 'rgba(255,90,70,0.55)'), depthTest: false, transparent: true, sizeAttenuation: false}));
  halo.renderOrder = 19;
  scene.add(halo);

  return {renderer, scene, routeGroup, marker, halo, floes, floeTex, kaz: kazLine, closed, strait, bosph, route, mats};
};

const routeUpTo = (S: Scene, km: number, alpha: number, t: number) => {
  for (const c of [...S.routeGroup.children]) {
    S.routeGroup.remove(c);
    const l = c as Line2;
    l.geometry.dispose();
    (l.material as LineMaterial).dispose();
  }
  if (km <= 0 || alpha <= 0) return null;
  const pts = S.route.pts;
  const runs: {mode: string; xyz: number[]}[] = [];
  let tip: THREE.Vector3 | null = null;
  let tipMode = 'land';
  for (let i = 0; i < pts.length; i++) {
    const [lo, la, cum, mode] = pts[i];
    let p: [number, number] = [lo, la];
    let stop = false;
    if (cum > km) {
      const [lo0, la0, c0] = pts[i - 1];
      const f = (km - c0) / (cum - c0);
      // interpolate on sphere
      const a = ll2v(lo0, la0), b = ll2v(lo, la);
      const v = a.clone().lerp(b, f).normalize();
      p = [Math.atan2(-v.z, v.x) * 180 / Math.PI, Math.asin(v.y) * 180 / Math.PI];
      stop = true;
    }
    const v = ll2v(p[0], p[1], 1.0012);
    if (!runs.length || runs[runs.length - 1].mode !== mode) {
      const prev = runs.length ? runs[runs.length - 1].xyz.slice(-3) : null;
      runs.push({mode, xyz: prev ? [...prev] : []});
    }
    runs[runs.length - 1].xyz.push(v.x, v.y, v.z);
    tip = v;
    tipMode = mode;
    if (stop) break;
  }
  const alt = camAt(t).alt;
  const w = alt < 0.3 ? 7 : alt < 1 ? 6 : 4.5;
  for (const r of runs) {
    if (r.xyz.length < 6) continue;
    for (const [width, op] of [[w * 3.2, 0.22 * alpha], [w, alpha]] as [number, number][]) {
      const g = new LineGeometry();
      g.setPositions(r.xyz);
      const m = lineMat(COLORS[r.mode], width, op);
      const l = new Line2(g, m);
      l.renderOrder = op < alpha ? 8 : 9;
      S.routeGroup.add(l);
    }
  }
  return {tip, tipMode};
};

export const Globe: React.FC<{opacity?: number; time?: number}> = ({opacity = 1, time}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = time ?? frame / fps;
  const ref = useRef<HTMLCanvasElement>(null);
  const [S, setS] = useState<Scene | null>(null);
  const [handle] = useState(() => delayRender('globe'));

  useEffect(() => {
    build(ref.current!).then((s) => {
      setS(s);
      continueRender(handle);
    });
  }, [handle]);

  useLayoutEffect(() => {
    if (!S) return;
    const cam = makeCamera(t);
    // light from upper-left of the camera
    const sun = S.scene.getObjectByName('sun') as THREE.DirectionalLight;
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    sun.position.copy(cam.position.clone().add(up.multiplyScalar(2)).add(right.multiplyScalar(-2.5)));

    const km = interp(KM, t, false);
    const alpha = interp(ROUTE_ALPHA, t);
    const r = routeUpTo(S, km, alpha, t);
    const pulse = 0.5 + 0.5 * Math.sin(t * 6);
    if (r && r.tip && alpha > 0.5 && t > 11.2) {
      S.marker.visible = S.halo.visible = true;
      S.marker.position.copy(r.tip);
      S.halo.position.copy(r.tip);
      S.marker.scale.setScalar(0.02);
      S.halo.scale.setScalar(0.034 + 0.02 * pulse);
      const col = r.tipMode === 'swim' ? 'rgba(34,211,238,0.6)' : r.tipMode === 'ice' ? 'rgba(191,230,255,0.6)' : 'rgba(255,80,60,0.6)';
      (S.marker.material as THREE.SpriteMaterial).color.set(r.tipMode === 'land' ? 0xffffff : 0xe8fbff);
      (S.halo.material as THREE.SpriteMaterial).color.set(col.includes('34,211') ? 0x22d3ee : col.includes('191') ? 0xbfe6ff : 0xff3b30);
    } else {
      S.marker.visible = S.halo.visible = false;
    }
    // ice drift
    S.floeTex.offset.set(t * 0.018, -t * 0.03);
    S.floes.visible = (t > 4.1 && t < 4.9) || (t > 37 && t < 48);
    // overlays fading
    const fade = (a: number, b: number, c: number, d: number) => Math.max(0, Math.min((t - a) / (b - a), 1, (d - t) / (d - c)));
    (S.kaz.material as LineMaterial).opacity = fade(54.8, 55.5, 57.4, 58.0) * (0.75 + 0.25 * pulse) + fade(58.4, 58.8, 63, 63.3) * 0.5;
    (S.strait.material as LineMaterial).opacity = fade(39.4, 39.9, 44.0, 44.4);
    (S.bosph.material as LineMaterial).opacity = fade(64.4, 64.8, 65.6, 65.9);
    for (const c of S.closed.children) ((c as Line2).material as LineMaterial).opacity = fade(57.0, 57.4, 58.8, 59.2);
    S.renderer.render(S.scene, cam);
  }, [S, t]);

  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0, width: W, height: H, opacity}} />;
};
