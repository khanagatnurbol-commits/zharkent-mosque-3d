import React from 'react';
import {AbsoluteFill} from 'remotion';
import {SatStack, LAYERS, GlyphOutline} from './scenes/SatStack';
import {C, FONT_HEAD, FONT_BODY} from './lib/theme';
import sat from '../data/sat.json';

export const Thumbnail: React.FC = () => {
  const u = (sat as any).ushtogay;
  return (
    <AbsoluteFill>
      <SatStack view={{lat: u.lat - 0.0011, lon: u.lon, widthM: 760}} layers={[{...LAYERS.ushtogay, opacity: 1}]} filter="saturate(1.15) contrast(1.08)">
        {(px, scale) => { const p = px(u.lat, u.lon); return <GlyphOutline glyph="ushtogay" cx={p.x} cy={p.y} scale={scale} progress={1} />; }}
      </SatStack>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.1) 34%, rgba(0,0,0,0.1) 60%, rgba(0,0,0,0.85) 100%)'}} />
      <div style={{position: 'absolute', left: 64, right: 120, top: 250}}>
        <div style={{fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 40, letterSpacing: 6, color: C.gold}}>ҚАЗАҚСТАННЫҢ «НАСКАСЫ»</div>
        <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 150, lineHeight: 0.95, color: C.white, marginTop: 16, textShadow: '0 6px 30px #000'}}>127</div>
        <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 100, lineHeight: 0.95, color: C.white, textShadow: '0 6px 30px #000'}}>ГЕОГЛИФ</div>
      </div>
      <div style={{position: 'absolute', left: 64, right: 120, top: 1280}}>
        <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 74, lineHeight: 1.02, color: C.gold, textShadow: '0 4px 24px #000'}}>ДАЛАНЫҢ АШЫЛМАҒАН ҚҰПИЯСЫ</div>
        <div style={{fontFamily: FONT_BODY, fontWeight: 500, fontSize: 26, color: 'rgba(255,255,255,0.8)', marginTop: 20}}>Үштоғай шаршысы · Copernicus Sentinel-2 · контур — схема</div>
      </div>
    </AbsoluteFill>
  );
};
