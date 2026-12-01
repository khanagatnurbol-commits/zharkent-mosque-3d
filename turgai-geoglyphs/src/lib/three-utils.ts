import * as THREE from 'three';
import {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';

const cache = new Map<string, THREE.Texture>();

export const useTex = (file: string, srgb = true) => {
  const [tex, setTex] = useState<THREE.Texture | null>(cache.get(file) || null);
  const [handle] = useState(() => (cache.has(file) ? null : delayRender('tex ' + file)));
  useEffect(() => {
    if (cache.has(file)) return;
    new THREE.TextureLoader().load(
      staticFile(file),
      (t) => {
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        cache.set(file, t);
        setTex(t);
        if (handle !== null) continueRender(handle);
      },
      undefined,
      () => handle !== null && continueRender(handle),
    );
  }, [file]);
  return tex;
};

export const D = Math.PI / 180;
export const ll2v = (lat: number, lon: number, r = 1) => {
  const phi = (lon + 180) * D, th = (90 - lat) * D;
  return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th));
};
// rotation of the inner group (about Y) that brings `lon` to face +Z
export const lonRot = (lon: number) => {
  const v = ll2v(0, lon);
  return -Math.atan2(v.x, v.z);
};

export const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

// Polygon rings from GeoJSON (Polygon or MultiPolygon)
export const rings = (g: any): number[][][] =>
  g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : [];
