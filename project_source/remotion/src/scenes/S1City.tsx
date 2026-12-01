import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame} from 'remotion';
import {C, CameraRig, Text3D, SkyDome, Dust, rand, prog, sec, fmtSpaces, useCanvasTexture, roundRect, FPS, easeOut, RoomEnv} from '../common';
import {Effects} from '../Effects';
import {useNoteTexture} from '../textures';

/** Building material: windows generated in world space (scale independent), lit randomly */
const useBuildingMaterial = () =>
  useMemo(() => {
    const m = new THREE.MeshStandardMaterial({color: '#1b2638', roughness: 0.55, metalness: 0.4});
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvec4 wp4 = modelMatrix * instanceMatrix * vec4(transformed,1.0); vWP = wp4.xyz; vWN = normalize(mat3(modelMatrix * instanceMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;\nfloat h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          if (abs(vWN.y) < 0.5) {
            float u = abs(vWN.x) > 0.5 ? vWP.z : vWP.x;
            vec2 cell = vec2(u / 0.42, vWP.y / 0.5);
            vec2 f = fract(cell); vec2 id = floor(cell);
            float win = step(0.18, f.x) * step(f.x, 0.82) * step(0.22, f.y) * step(f.y, 0.78);
            float r = h21(id + floor(vWP.xz * 0.05) * 13.0);
            float lit = step(0.72, r);
            vec3 wc = mix(vec3(1.0,0.78,0.45), vec3(0.65,0.8,1.0), step(0.82, r));
            totalEmissiveRadiance += wc * win * lit * (0.7 + 0.6 * h21(id + 3.1)) * step(1.0, vWP.y);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05,0.08,0.13), win * 0.7);
          }`
        );
    };
    return m;
  }, []);

const City: React.FC = () => {
  const mat = useBuildingMaterial();
  const mesh = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const items: THREE.Matrix4[] = [];
    const block = 7.5, n = 9;
    for (let bx = -n; bx <= n; bx++)
      for (let bz = -n * 2; bz <= 2; bz++) {
        const cx = bx * block, cz = bz * block;
        const dist = Math.hypot(cx, cz + 30);
        const per = 4;
        for (let i = 0; i < per; i++) {
          const s = bx * 1000 + bz * 10 + i;
          const w = 1.6 + rand(s) * 1.8, d = 1.6 + rand(s + 1) * 1.8;
          let h = 1.5 + Math.pow(rand(s + 2), 3) * 14 + rand(s + 3) * 3;
          if (dist < 25 && rand(s + 9) > 0.7) h += 10 + rand(s + 4) * 14; // business centre towers
          const ox = ((i % 2) - 0.5) * 3.4, oz = (Math.floor(i / 2) - 0.5) * 3.4;
          const m = new THREE.Matrix4().compose(new THREE.Vector3(cx + ox, 0, cz + oz), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
          items.push(m);
        }
      }
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = true;
    im.receiveShadow = true;
    return im;
  }, [mat]);
  return <primitive object={mesh} />;
};

const Ground: React.FC = () => {
  const tex = useCanvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#070d18';
    ctx.fillRect(0, 0, w, h);
    // roads on block grid (block = 7.5 units -> texture repeats every block)
    ctx.fillStyle = '#0f1726';
    ctx.fillRect(0, 0, w, 150);
    ctx.fillRect(0, 0, 150, h);
    ctx.strokeStyle = 'rgba(255,200,120,0.55)';
    ctx.lineWidth = 6;
    ctx.setLineDash([30, 30]);
    ctx.beginPath();
    ctx.moveTo(0, 75);
    ctx.lineTo(w, 75);
    ctx.moveTo(75, 0);
    ctx.lineTo(75, h);
    ctx.stroke();
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(400 / 7.5, 400 / 7.5);
  tex.offset.set(0.5 + 0.1, 0.5 + 0.1);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[3.75, 0, 3.75]}>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial map={tex} emissiveMap={tex} emissive={'#ffffff'} emissiveIntensity={0.35} roughness={0.8} />
    </mesh>
  );
};

/** Background mountain ridge (south-east of Shymkent) */
const Mountains: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(500, 60, 200, 20);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const k = (y + 30) / 60;
      const ridge = 18 + Math.sin(x * 0.03) * 8 + Math.sin(x * 0.11 + 1) * 4 + Math.sin(x * 0.37) * 1.5;
      p.setZ(i, 0);
      p.setY(i, k * ridge * (0.8 + 0.2 * Math.sin(x * 0.07)));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0, -230]}>
      <meshStandardMaterial color="#121e33" roughness={1} />
    </mesh>
  );
};

const Banknotes: React.FC<{count?: number}> = ({count = 70}) => {
  const frame = useCurrentFrame();
  const tex = useNoteTexture();
  const t = frame / FPS;
  return (
    <group>
      {new Array(count).fill(0).map((_, i) => {
        let x = (rand(i) - 0.5) * 34 + 2;
        if (Math.abs(x - 1) < 5) x += x > 1 ? 5 : -5; // keep the hero figure's line of sight clear
        const z = -rand(i + 50) * 60 + 18;
        const start = rand(i + 7) * 2.0;
        const life = Math.max(0, t - start);
        const y = 3 + life * (1.6 + rand(i + 3) * 1.4) + rand(i + 9) * 9;
        const s = Math.min(1, life * 2);
        return (
          <mesh key={i} position={[x, y, z]} rotation={[Math.sin(t * 1.3 + i) * 0.8 - 0.6, t * (0.5 + rand(i + 4)) + i, Math.cos(t * 1.1 + i) * 0.5]} scale={[2.4 * s, 1.2 * s, 1]} castShadow>
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.6} emissive={'#5fbfb0'} emissiveIntensity={0.25} emissiveMap={tex} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Hero number group placed in front of the camera so the composition stays centred */
const HeroNumber: React.FC = () => {
  const frame = useCurrentFrame();
  const {camera} = useThree();
  const a = sec(1.2), b = sec(5.0);
  const k = prog(frame, a, b, easeOut);
  const appear = prog(frame, a - 6, a + 10);
  const val = 193800000 * k;
  const shown = k >= 0.999 ? 193800000 : Math.round(val / 1000) * 1000;
  const txt = fmtSpaces(shown) + ' ₸';
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const pos = camera.position.clone().add(dir.multiplyScalar(14));
  const q = camera.quaternion.clone();
  const pulse = 1 + 0.03 * Math.sin(Math.max(0, frame - b) * 0.25) * Math.exp(-Math.max(0, frame - b) * 0.05);
  return (
    <group position={pos} quaternion={q}>
      <group position={[0, 0.9, 0]} rotation={[0, (1 - appear) * 0.9 + Math.sin(frame / 40) * 0.06, 0]} scale={appear * pulse}>
        <Text3D text={txt} size={0.62} depth={0.32} color={C.red} side={C.redDark} emissive={'#ff1030'} emissiveIntensity={0.45} metalness={0.25} roughness={0.25} />
      </group>
      <pointLight position={[0, 1.5, 3]} intensity={6 * appear} color="#ff6a6a" distance={10} />
    </group>
  );
};

export const S1City: React.FC = () => {
  const keys = [
    {f: 0, p: [-22, 34, 48] as [number, number, number], t: [0, 8, -70] as [number, number, number], fov: 50},
    {f: sec(7.4), p: [-5, 22, 12] as [number, number, number], t: [6, 9, -70] as [number, number, number], fov: 46},
  ];
  return (
    <>
      <color attach="background" args={['#0b1730']} />
      <fogExp2 attach="fog" args={['#0d1a33', 0.012]} />
      <SkyDome top="#050b18" bottom="#2a3f66" />
      <RoomEnv intensity={0.25} />
      <CameraRig keys={keys} drift={0.15} />
      <hemisphereLight args={['#5a7ab8', '#0a0f1a', 0.6]} />
      <directionalLight position={[-60, 50, -80]} intensity={1.6} color="#ffb27a" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-80} shadow-camera-right={80} shadow-camera-top={80} shadow-camera-bottom={-80} shadow-camera-far={300} />
      <directionalLight position={[40, 30, 40]} intensity={0.5} color="#7fa8ff" />
      <Mountains />
      <Ground />
      <City />
      <Banknotes />
      <Dust count={500} spread={[80, 30, 80]} center={[0, 12, -20]} size={0.12} opacity={0.35} />
      <HeroNumber />
      <Effects bloom={1.0} />
    </>
  );
};
