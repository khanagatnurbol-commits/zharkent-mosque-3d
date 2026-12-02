import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Globe, Village3D} from './Three3D';
import {MapView} from './MapView';
export const TGlobe: React.FC = () => { const fr = useCurrentFrame(); return <Globe t={fr / 150} />; };
export const TVillage: React.FC<{p: number}> = ({p}) => <Village3D p={p} cam={0.6} />;
export const TMap: React.FC<{z: number; lat: number; lon: number; tilt: number}> = ({z, lat, lon, tilt}) => <AbsoluteFill><MapView lat={lat} lon={lon} zoom={z} tilt={tilt} show={{kz: 1, akmola: 1, astana: 1, esil: 1, osm: z > 10.5 ? 0.5 : 0}} markers={[{lat: 50.9758, lon: 71.3539, label: 'ҚОСШЫ', big: true}, {lat: 50.9821, lon: 71.2925, label: 'Тайтөбе', color: '#F2C14E'}]} /></AbsoluteFill>;
