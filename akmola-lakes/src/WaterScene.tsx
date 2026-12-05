import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame, useVideoConfig} from 'remotion';

const skyMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP;
      void main(){
        float h = vP.y;
        vec3 top = vec3(0.10,0.20,0.42);
        vec3 mid = vec3(0.95,0.55,0.30);
        vec3 hor = vec3(1.0,0.78,0.48);
        vec3 c = mix(hor, mid, smoothstep(0.0,0.08,h));
        c = mix(c, top, smoothstep(0.08,0.55,h));
        vec3 sd = normalize(vec3(0.0,0.06,-1.0));
        float s = max(dot(normalize(vP), sd),0.0);
        c += vec3(1.0,0.8,0.5)*pow(s,350.0)*2.0 + vec3(1.0,0.6,0.3)*pow(s,12.0)*0.35;
        gl_FragColor = vec4(c,1.0);
      }`,
  });

const Cam: React.FC<{t: number}> = ({t}) => {
  const {camera} = useThree();
  useLayoutEffect(() => {
    camera.position.set(Math.sin(t * 0.15) * 1.5, 1.6 + Math.sin(t * 0.5) * 0.08, 10 - t * 1.6);
    camera.lookAt(0, 1.2, -60 - t * 1.6);
    camera.updateMatrixWorld();
  }, [t, camera]);
  return null;
};

// жағалаудағы қарағай/қайың силуэттері
const Shore: React.FC = () => {
  const trees = useMemo(() => {
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({length: 220}, () => ({x: (r() - 0.5) * 140, z: -70 - r() * 18, h: 1.5 + r() * 3.5}));
  }, []);
  return (
    <>
      {[-40, 0, 38].map((x, i) => (
        <mesh key={i} position={[x, -2, -88]} scale={[30, 7 + i * 2, 8]}>
          <sphereGeometry args={[1, 32, 16]} />
          <meshStandardMaterial color="#1c2a22" roughness={1} />
        </mesh>
      ))}
      {trees.map((t, i) => (
        <mesh key={i} position={[t.x, t.h / 2 - 0.2, t.z]}>
          <coneGeometry args={[t.h * 0.22, t.h, 6]} />
          <meshStandardMaterial color={i % 3 ? '#14221a' : '#1f2e1f'} roughness={1} />
        </mesh>
      ))}
    </>
  );
};

export const WaterScene: React.FC<{offset?: number}> = ({offset = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps + offset;
  const {geo, sky} = useMemo(() => {
    const g = new THREE.PlaneGeometry(160, 200, 160, 200);
    g.rotateX(-Math.PI / 2);
    return {geo: g, sky: skyMat()};
  }, []);
  // толқындар (кадр бойынша детерминистік)
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y =
      Math.sin(x * 0.35 + t * 1.3) * 0.06 +
      Math.sin(z * 0.5 - t * 1.7 + x * 0.12) * 0.08 +
      Math.sin((x + z) * 1.1 + t * 2.4) * 0.025 +
      Math.sin((x * 0.7 - z) * 2.1 - t * 3.1) * 0.012;
    pos.setY(i, y);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <>
      <Cam t={t} />
      <fog attach="fog" args={['#e8a06a', 40, 110]} />
      <mesh material={sky} scale={300}>
        <sphereGeometry args={[1, 32, 16]} />
      </mesh>
      <hemisphereLight args={['#ffc89a', '#2a5a7a', 1.3]} />
      <directionalLight position={[0, 6, -100]} intensity={3.2} color="#ffb070" />
      <directionalLight position={[20, 30, 30]} intensity={0.35} color="#9cc4ff" />
      <mesh geometry={geo} position-z={-60}>
        <meshPhongMaterial color="#1d5677" specular="#ffcf9a" shininess={90} />
      </mesh>
      <Shore />
    </>
  );
};
