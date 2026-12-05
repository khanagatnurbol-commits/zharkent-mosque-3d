import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import {VillageScene, Terrain, Cam} from './VillageScene';
import {MapScene} from './MapScene';
import {hm} from './sun';

const W = 1080, H = 1920, F = 'Montserrat, sans-serif';
function vcam(az: number, px: number, py: number, pz: number, dist: number, ty: number, fov: number) {
  return (t: Terrain): Cam => {
    const a = (az * Math.PI) / 180, gy = t.at(px, pz);
    return {pos: [px, gy + py, pz], target: [px + Math.sin(a) * dist, gy + ty, pz - Math.cos(a) * dist], fov};
  };
}
const sh = '0 6px 30px rgba(0,0,0,0.75), 0 2px 4px rgba(0,0,0,0.9)';
// diagonal split: line from (0, 1010) to (1080, 830)
const TOP = 'polygon(0 0, 100% 0, 100% 830px, 0 1010px)';
const BOT = 'polygon(0 1010px, 100% 830px, 100% 100%, 0 100%)';

export const Cover: React.FC = () => (
  <AbsoluteFill style={{background: '#05070c'}}>
    <div style={{position: 'absolute', inset: 0, clipPath: TOP}}>
      <VillageScene kind="arshaty" time={hm(15, 15)} width={W} height={H} cam={vcam(232, 0, 30, 0, 8000, 1350, 56)} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,10,30,0.55) 0%, rgba(30,20,60,0.0) 40%, rgba(10,10,40,0.35) 100%)'}} />
    </div>
    <div style={{position: 'absolute', inset: 0, clipPath: BOT}}>
      <div style={{position: 'absolute', left: 0, top: 300}}>
        <VillageScene kind="saikyn" time={hm(15, 17)} width={W} height={H} cam={vcam(203, 40, 1.6, -380, 900, 160, 58)} exposure={0.85} />
      </div>
      <div style={{position: 'absolute', left: 456 - 260, top: 1096 - 260, width: 520, height: 520, borderRadius: 260, background: 'radial-gradient(circle, rgba(255,250,225,1) 0%, rgba(255,226,150,0.85) 7%, rgba(255,190,90,0.35) 25%, rgba(255,170,60,0) 60%)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,170,60,0.0) 40%, rgba(255,150,40,0.18) 70%, rgba(0,0,0,0.55) 100%)'}} />
    </div>
    {/* glowing split line */}
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="g" x1="0" x2="1"><stop offset="0" stopColor="#7cc8ff" /><stop offset="1" stopColor="#ffb347" /></linearGradient>
        <filter id="b"><feGaussianBlur stdDeviation="8" /></filter>
      </defs>
      <line x1={-10} y1={1012} x2={1090} y2={828} stroke="url(#g)" strokeWidth={18} filter="url(#b)" opacity={0.9} />
      <line x1={-10} y1={1012} x2={1090} y2={828} stroke="#fff" strokeWidth={5} />
    </svg>

    <Img src={staticFile('logo.png')} style={{position: 'absolute', left: (W - 300) / 2, top: 70, width: 300, filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.8))'}} />

    {/* top: east */}
    <div style={{position: 'absolute', left: 70, top: 290, fontFamily: F, color: '#fff', textShadow: sh}}>
      <div style={{fontSize: 40, fontWeight: 800, color: '#bfe3ff', letterSpacing: 6}}>ШЫҒЫС · АЛТАЙ</div>
      <div style={{fontSize: 118, fontWeight: 900, lineHeight: 0.98, marginTop: 6}}>КҮН<br />БАТТЫ</div>
    </div>

    {/* clock */}
    <div style={{position: 'absolute', left: 540, top: 918, transform: 'translate(-50%,-50%) rotate(-9.5deg)'}}>
      <div style={{fontFamily: F, fontWeight: 900, fontSize: 210, color: '#fff', background: 'rgba(6,9,18,0.86)', border: '5px solid rgba(255,255,255,0.9)', borderRadius: 44, padding: '0 44px', lineHeight: 1.12, letterSpacing: 4, boxShadow: '0 0 60px rgba(255,180,80,0.45), 0 20px 60px rgba(0,0,0,0.6)'}}>15:17</div>
      <div style={{position: 'absolute', right: -40, top: -56, fontFamily: F, fontWeight: 900, fontSize: 62, color: '#111', background: '#ffd23a', borderRadius: 18, padding: '4px 22px', transform: 'rotate(12deg)', boxShadow: '0 8px 24px rgba(0,0,0,0.5)'}}>НЕГЕ?</div>
    </div>

    {/* bottom: west */}
    <div style={{position: 'absolute', right: 180, top: 1050, textAlign: 'right', fontFamily: F, color: '#fff', textShadow: sh}}>
      <div style={{fontSize: 40, fontWeight: 800, color: '#ffe0a8', letterSpacing: 6}}>БАТЫС · ДАЛА</div>
      <div style={{fontSize: 108, fontWeight: 900, lineHeight: 0.98, marginTop: 6}}>ӘЛІ<br />ЖАРЫҚ</div>
    </div>

    {/* mini map with real terminator at 15:17 */}
    <div style={{position: 'absolute', left: 70, top: 1320, width: 640, height: 340, borderRadius: 26, overflow: 'hidden', border: '3px solid rgba(255,255,255,0.75)', boxShadow: '0 12px 40px rgba(0,0,0,0.6)'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 640, height: 340}}>
        <MapScene cam={{tx: 0.1, ty: 0, tz: 0.15, dist: 8.7, pitch: 89.5, yaw: 0, fov: 34}} width={640} height={340} utc={hm(15, 17) - 300}
          overlay={({project}) => {
            const a = project(86.62, 49.25, 0.03), s = project(46.77, 48.82, 0.03);
            return (
              <>
                <svg width={640} height={340} style={{position: 'absolute', inset: 0}}>
                  <line x1={s[0]} y1={s[1]} x2={a[0]} y2={a[1]} stroke="#fff" strokeWidth={3} strokeDasharray="8 8" />
                </svg>
                {[a, s].map((p, i) => <div key={i} style={{position: 'absolute', left: p[0] - 10, top: p[1] - 10, width: 20, height: 20, borderRadius: 10, background: i ? '#ffb347' : '#7cc8ff', border: '3px solid #fff'}} />)}
                <div style={{position: 'absolute', left: (a[0] + s[0]) / 2, top: (a[1] + s[1]) / 2 - 58, transform: 'translateX(-50%)', fontFamily: F, fontWeight: 900, fontSize: 40, color: '#fff', textShadow: sh, whiteSpace: 'nowrap'}}>≈2 сағ 42 мин</div>
                <div style={{position: 'absolute', left: 16, bottom: 12, fontFamily: F, fontWeight: 600, fontSize: 22, color: '#dfe8f5', textShadow: sh}}>22 желтоқсан · 15:17 · ымырт шекарасы</div>
              </>
            );
          }} />
      </div>
    </div>
  </AbsoluteFill>
);
