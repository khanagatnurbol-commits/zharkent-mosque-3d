import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import geo from '../../data/geo.json';
import {D, ll2v, lonRot, rings, seeded, useTex} from '../lib/three-utils';

export type GlobeView = {lat: number; lon: number; dist: number; kaz: number; kost: number; per: number; ica: number; spin?: number};

const Border: React.FC<{g: any; color: string; opacity: number; width?: number}> = ({g, color, opacity}) => {
  const geoms = useMemo(
    () =>
      rings(g).map((ring) => {
        const pts = ring.map(([lo, la]: number[]) => ll2v(la, lo, 1.0025));
        return new THREE.BufferGeometry().setFromPoints(pts);
      }),
    [g],
  );
  if (opacity <= 0.001) return null;
  return (
    <>
      {geoms.map((gm, i) => (
        // @ts-ignore
        <line key={i} geometry={gm}>
          <lineBasicMaterial color={color} transparent opacity={opacity} />
        </line>
      ))}
    </>
  );
};

const Fill: React.FC<{g: any; color: string; opacity: number}> = ({g, color, opacity}) => {
  // fill polygon on sphere via a shape triangulated in lon/lat space then projected
  const geom = useMemo(() => {
    const all: THREE.BufferGeometry[] = [];
    for (const ring of rings(g)) {
      const shape = new THREE.Shape(ring.map(([lo, la]: number[]) => new THREE.Vector2(lo, la)));
      const sg = new THREE.ShapeGeometry(shape, 1);
      const pos = sg.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const v = ll2v(pos.getY(i), pos.getX(i), 1.002);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      all.push(sg);
    }
    return all;
  }, [g]);
  if (opacity <= 0.001) return null;
  return (
    <>
      {geom.map((gm, i) => (
        <mesh key={i} geometry={gm}>
          <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
};

const atmoVert = `varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vP = mv.xyz; gl_Position = projectionMatrix*mv; }`;
const atmoFrag = `varying vec3 vN; varying vec3 vP; uniform float uI; void main(){ float f = pow(1.0 - abs(dot(normalize(-vP), vN)), 3.0); gl_FragColor = vec4(0.35,0.65,1.0,1.0)*f*uI; }`;

export const Globe: React.FC<{view: (f: number) => GlobeView}> = ({view}) => {
  const f = useCurrentFrame();
  const v = view(f);
  const day = useTex('tex/earth_day_4096.jpg');
  const spec = useTex('tex/earth_specular_2048.jpg', false);
  const stars = useMemo(() => {
    const r = seeded(7), n = 1800, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      p.set([60 * s * Math.cos(a), 60 * u, 60 * s * Math.sin(a)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  const atmo = useMemo(() => new THREE.ShaderMaterial({vertexShader: atmoVert, fragmentShader: atmoFrag, uniforms: {uI: {value: 1.4}},
    blending: THREE.AdditiveBlending, side: THREE.BackSide, transparent: true, depthWrite: false}), []);
  const atmoFront = useMemo(() => new THREE.ShaderMaterial({vertexShader: atmoVert, fragmentShader: atmoFrag, uniforms: {uI: {value: 0.55}},
    blending: THREE.AdditiveBlending, side: THREE.FrontSide, transparent: true, depthWrite: false}), []);
  return (
    <AbsoluteFill style={{background: '#01040c'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: '0 0'}}>
      <ThreeCanvas width={720} height={1280} linear={false} gl={{antialias: true}} camera={{fov: 32, position: [0, 0, v.dist], near: 0.001, far: 200}}>
        <CamSync dist={v.dist} />
        <points geometry={stars}>
          <pointsMaterial color="#cfe0ff" size={0.09} sizeAttenuation transparent opacity={0.85} />
        </points>
        <ambientLight intensity={0.25} />
        <directionalLight position={[-4, 2.2, 3.2]} intensity={2.6} color="#fff4e0" />
        <group rotation={[v.lat * D, 0, 0]}>
          <group rotation={[0, lonRot(v.lon) + (v.spin || 0), 0]}>
            <mesh>
              <sphereGeometry args={[1, 128, 96]} />
              {day && <meshPhongMaterial map={day} specularMap={spec || undefined} specular={new THREE.Color('#3a5a7a')} shininess={18} />}
            </mesh>
            <mesh material={atmoFront}><sphereGeometry args={[1.004, 96, 96]} /></mesh>
            <Fill g={(geo as any).KOST} color="#F2C14E" opacity={v.kost * 0.35} />
            <Border g={(geo as any).KOST} color="#FFD978" opacity={v.kost} />
            <Border g={(geo as any).KAZ} color="#7FD0FF" opacity={v.kaz} />
            <Border g={(geo as any).PER} color="#7FD0FF" opacity={v.per} />
            <Fill g={(geo as any).ICA} color="#F2C14E" opacity={v.ica * 0.35} />
            <Border g={(geo as any).ICA} color="#FFD978" opacity={v.ica} />
          </group>
        </group>
        <mesh material={atmo}><sphereGeometry args={[1.06, 96, 96]} /></mesh>
      </ThreeCanvas>
      </div>
    </AbsoluteFill>
  );
};

import {useThree} from '@react-three/fiber';
const CamSync: React.FC<{dist: number}> = ({dist}) => {
  const {camera} = useThree();
  camera.position.set(0, 0, dist);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  return null;
};
