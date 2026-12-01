import React from 'react';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, DepthOfField, Vignette, Noise, SMAA, ChromaticAberration} from '@react-three/postprocessing';
import {BlendFunction} from 'postprocessing';
import * as THREE from 'three';

/** Cinematic post stack: depth of field (focus on a world point), bloom, vignette, film grain */
export const Effects: React.FC<{focus?: [number, number, number]; dist?: number; bokeh?: number; bloom?: number; range?: number}> = ({focus, dist: distOverride, bokeh = 2.5, bloom = 0.9, range = 3}) => {
  const {camera} = useThree();
  const dist = distOverride ?? (focus ? camera.position.distanceTo(new THREE.Vector3(...focus)) : 10);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {focus ? <DepthOfField worldFocusDistance={dist} worldFocusRange={range} bokehScale={bokeh} height={960} /> : <></>}
      <Bloom intensity={bloom} luminanceThreshold={0.62} luminanceSmoothing={0.25} mipmapBlur />
      <ChromaticAberration offset={new THREE.Vector2(0.0006, 0.0006)} radialModulation={false} modulationOffset={0} blendFunction={BlendFunction.NORMAL} />
      <Vignette offset={0.28} darkness={0.72} />
      <Noise opacity={0.035} blendFunction={BlendFunction.OVERLAY} />
      <SMAA />
    </EffectComposer>
  );
};
