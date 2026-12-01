import React, {useMemo} from 'react';
import * as THREE from 'three';

/** Stylised, deliberately faceless mannequin-like character (conditional reconstruction; resembles no real person) */
const skin = {color: '#b9a594', roughness: 0.55, metalness: 0.0};
const Limb: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r: number; color?: string; mat?: any}> = ({a, b, r, color = '#2b313b', mat}) => {
  const {pos, quat, len} = useMemo(() => {
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return {pos: new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), quat, len};
  }, [a.x, a.y, a.z, b.x, b.y, b.z]);
  return (
    <mesh position={pos} quaternion={quat} castShadow receiveShadow>
      <capsuleGeometry args={[r, Math.max(0.001, len - r * 2 + r * 2 * 0.2), 6, 12]} />
      {mat ?? <meshStandardMaterial color={color} roughness={0.7} />}
    </mesh>
  );
};
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Seated woman typing at a desk; faces -Z. Origin = chair seat centre on floor. */
export const SeatedWoman: React.FC<{t: number; position?: [number, number, number]; rotationY?: number}> = ({t, position = [0, 0, 0], rotationY = 0}) => {
  const jac = '#3b4250';
  const typeL = Math.max(0, Math.sin(t * 9.0)) * 0.025;
  const typeR = Math.max(0, Math.sin(t * 9.0 + 2.1)) * 0.025;
  const breathe = Math.sin(t * 1.6) * 0.006;
  const head = Math.sin(t * 0.6) * 0.04;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* legs (seated) */}
      <Limb a={v(-0.1, 0.5, 0)} b={v(-0.1, 0.52, -0.42)} r={0.075} color="#1d222b" />
      <Limb a={v(0.1, 0.5, 0)} b={v(0.1, 0.52, -0.42)} r={0.075} color="#1d222b" />
      <Limb a={v(-0.1, 0.52, -0.42)} b={v(-0.1, 0.06, -0.48)} r={0.06} color="#1d222b" />
      <Limb a={v(0.1, 0.52, -0.42)} b={v(0.1, 0.06, -0.48)} r={0.06} color="#1d222b" />
      <mesh position={[-0.1, 0.03, -0.53]} castShadow><boxGeometry args={[0.09, 0.06, 0.2]} /><meshStandardMaterial color="#111" /></mesh>
      <mesh position={[0.1, 0.03, -0.53]} castShadow><boxGeometry args={[0.09, 0.06, 0.2]} /><meshStandardMaterial color="#111" /></mesh>
      {/* torso */}
      <group position={[0, 0.55, 0.02]} rotation={[-0.08, 0, 0]} scale={[1, 1 + breathe, 1]}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <capsuleGeometry args={[0.17, 0.32, 8, 16]} />
          <meshStandardMaterial color={jac} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.3, 0]} scale={[1.18, 1, 0.75]} castShadow>
          <capsuleGeometry args={[0.16, 0.26, 8, 16]} />
          <meshStandardMaterial color={jac} roughness={0.75} />
        </mesh>
        {/* neck + head (faceless) */}
        <mesh position={[0, 0.62, 0]} castShadow><cylinderGeometry args={[0.045, 0.05, 0.1, 12]} /><meshStandardMaterial {...skin} /></mesh>
        <group position={[0, 0.77, -0.01]} rotation={[0.1 + head * 0.3, head, 0]}>
          <mesh castShadow scale={[0.88, 1.06, 0.95]}><sphereGeometry args={[0.115, 24, 18]} /><meshStandardMaterial {...skin} /></mesh>
          {/* hair: cap + bun */}
          <mesh position={[0, 0.02, 0.012]} scale={[0.95, 1.08, 1.0]} castShadow><sphereGeometry args={[0.118, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><meshStandardMaterial color="#1a1412" roughness={0.6} /></mesh>
          <mesh position={[0, 0.0, 0.1]} rotation={[1.2, 0, 0]} scale={[0.96, 1.12, 0.8]}><sphereGeometry args={[0.112, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]} /><meshStandardMaterial color="#1a1412" roughness={0.6} /></mesh>
          <mesh position={[0, 0.05, 0.14]} castShadow><sphereGeometry args={[0.06, 16, 12]} /><meshStandardMaterial color="#1a1412" roughness={0.6} /></mesh>
        </group>
        {/* arms reaching to keyboard */}
        <Limb a={v(-0.22, 0.5, 0)} b={v(-0.25, 0.22, -0.12)} r={0.055} color={jac} />
        <Limb a={v(0.22, 0.5, 0)} b={v(0.25, 0.22, -0.12)} r={0.055} color={jac} />
        <Limb a={v(-0.25, 0.22, -0.12)} b={v(-0.12, 0.27 + typeL, -0.46)} r={0.045} color={jac} />
        <Limb a={v(0.25, 0.22, -0.12)} b={v(0.12, 0.27 + typeR, -0.46)} r={0.045} color={jac} />
        <mesh position={[-0.11, 0.27 + typeL, -0.5]} castShadow><sphereGeometry args={[0.04, 12, 10]} /><meshStandardMaterial {...skin} /></mesh>
        <mesh position={[0.11, 0.27 + typeR, -0.5]} castShadow><sphereGeometry args={[0.04, 12, 10]} /><meshStandardMaterial {...skin} /></mesh>
      </group>
    </group>
  );
};

/** Standing female silhouette (lathe dress profile); pregnant = neutral, respectful belly curve. */
export const FigureSilhouette: React.FC<{pregnant?: boolean; color?: string; opacity?: number; emissive?: number; position?: [number, number, number]; scale?: number; rotationY?: number}> = ({pregnant = false, color = '#7fa6e6', opacity = 1, emissive = 0.35, position = [0, 0, 0], scale = 1, rotationY = 0}) => {
  const body = useMemo(() => {
    const pts = [
      [0.0, 0.0], [0.2, 0.02], [0.22, 0.25], [0.19, 0.6], [0.15, 0.95], [0.14, 1.05], [0.17, 1.2], [0.19, 1.32], [0.12, 1.42], [0.05, 1.46], [0.0, 1.47],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 24);
  }, []);
  const mat = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissive} roughness={0.4} metalness={0.1} transparent={opacity < 1} opacity={opacity} />;
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <mesh geometry={body} castShadow>{mat}</mesh>
      {pregnant ? (
        <mesh position={[0, 0.88, -0.1]} scale={[0.95, 1.0, 0.95]} castShadow>
          <sphereGeometry args={[0.16, 20, 16]} />
          {mat}
        </mesh>
      ) : null}
      <mesh position={[0, 1.54, 0]} castShadow><cylinderGeometry args={[0.035, 0.04, 0.1, 10]} />{mat}</mesh>
      <mesh position={[0, 1.68, 0]} scale={[0.88, 1.06, 0.95]} castShadow><sphereGeometry args={[0.1, 18, 14]} />{mat}</mesh>
      <mesh position={[0, 1.72, 0.03]} castShadow><sphereGeometry args={[0.105, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6]} />{mat}</mesh>
    </group>
  );
};

/** Office desk with monitor/keyboard; monitor faces +Z */
export const Desk: React.FC<{position?: [number, number, number]; rotationY?: number; screenOn?: boolean; screenColor?: string}> = ({position = [0, 0, 0], rotationY = 0, screenOn = true, screenColor = '#4f8fff'}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.74, 0]} castShadow receiveShadow><boxGeometry args={[1.5, 0.04, 0.75]} /><meshStandardMaterial color="#d8dde4" roughness={0.35} metalness={0.1} /></mesh>
    {[[-0.7, -0.33], [0.7, -0.33], [-0.7, 0.33], [0.7, 0.33]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.37, z]} castShadow><boxGeometry args={[0.04, 0.74, 0.04]} /><meshStandardMaterial color="#3a404a" metalness={0.6} roughness={0.3} /></mesh>
    ))}
    <mesh position={[0, 1.07, -0.22]} castShadow><boxGeometry args={[0.66, 0.4, 0.03]} /><meshStandardMaterial color="#111418" metalness={0.5} roughness={0.3} /></mesh>
    <mesh position={[0, 1.07, -0.203]}>
      <planeGeometry args={[0.62, 0.36]} />
      <meshStandardMaterial color={screenOn ? screenColor : '#050608'} emissive={screenOn ? screenColor : '#000'} emissiveIntensity={screenOn ? 0.7 : 0} roughness={0.2} />
    </mesh>
    <mesh position={[0, 0.84, -0.24]} castShadow><cylinderGeometry args={[0.02, 0.02, 0.2, 8]} /><meshStandardMaterial color="#333" /></mesh>
    <mesh position={[0, 0.765, -0.24]} castShadow><boxGeometry args={[0.2, 0.01, 0.14]} /><meshStandardMaterial color="#333" /></mesh>
    <mesh position={[0, 0.77, 0.08]} castShadow><boxGeometry args={[0.44, 0.015, 0.14]} /><meshStandardMaterial color="#2a2f38" /></mesh>
    {screenOn ? <pointLight position={[0, 1.07, 0.1]} intensity={1.2} distance={2.2} color={screenColor} /> : null}
  </group>
);

/** Office chair; seat faces -Z */
export const Chair: React.FC<{position?: [number, number, number]; rotationY?: number}> = ({position = [0, 0, 0], rotationY = 0}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.46, 0]} castShadow><boxGeometry args={[0.48, 0.07, 0.46]} /><meshStandardMaterial color="#1c2029" roughness={0.8} /></mesh>
    <mesh position={[0, 0.82, 0.22]} rotation={[-0.1, 0, 0]} castShadow><boxGeometry args={[0.46, 0.62, 0.06]} /><meshStandardMaterial color="#1c2029" roughness={0.8} /></mesh>
    <mesh position={[0, 0.23, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.42, 8]} /><meshStandardMaterial color="#555" metalness={0.8} roughness={0.3} /></mesh>
    <mesh position={[0, 0.04, 0]}><cylinderGeometry args={[0.28, 0.28, 0.04, 5]} /><meshStandardMaterial color="#222" /></mesh>
  </group>
);
