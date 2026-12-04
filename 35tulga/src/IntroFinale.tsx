import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT, clamp, easeOut, prog, lerp, easeInOut} from './theme';
import {Cam, P, project, LINES, FIN0, P1} from './camera';
import {Gold3D} from './ui';
import {WavingFlag} from './Visuals';
import media from '../data/media.json';
import {Monogram} from './Person';

const MD: any = media;
export const TITLE0 = LINES.intro.end - 2.6;

export const Dot: React.FC<{x: number; y: number; r: number; o: number; glow?: number}> = ({x, y, r, o, glow = 1}) => (
  <div style={{position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', opacity: o,
    background: 'radial-gradient(circle,#fffbe6,#f5c542 55%,#c48a12)', boxShadow: `0 0 ${10 * glow}px ${4 * glow}px rgba(255,200,70,0.7)`}} />
);

// кіріспе: барлық өңірлерде алтын нүктелер + архив монтажы + тақырып
export const IntroOverlay: React.FC<{t: number; cam: Cam}> = ({t, cam}) => {
  if (t > P1 + 0.6) return null;
  const fadeAll = 1 - prog(t, P1 - 0.6, 0.8);
  const imgs: any[] = MD.intro || [];
  const m0 = 5.2, m1 = TITLE0 - 0.2, per = (m1 - m0) / Math.max(1, imgs.length);
  const titleK = easeOut(prog(t, TITLE0, 0.8)) * (1 - prog(t, P1 - 0.2, 0.5));
  return (
    <>
      {P.map((p, j) => {
        const a = easeOut(prog(t, 5.0 + j * 0.11, 0.35));
        const q = project(p.x + p.dx, p.y + p.dy, cam);
        return <Dot key={j} x={q.x} y={q.y} r={7 + 4 * (1 - a) + Math.sin(t * 4 + j) * 0.8} o={a * fadeAll * (1 - 0.5 * titleK)} glow={1.3} />;
      })}
      {imgs.map((im, k) => {
        const a0 = m0 + k * per;
        const a = easeOut(prog(t, a0, 0.5)) * (1 - prog(t, a0 + per - 0.25, 0.4));
        if (a <= 0) return null;
        const lt = t - a0;
        const fromLeft = k % 2 === 0;
        return (
          <div key={k} style={{position: 'absolute', left: 130, top: 470, width: 820, height: 560, opacity: a,
            transform: `perspective(1200px) translateX(${(1 - a) * (fromLeft ? -80 : 80)}px) rotateY(${(fromLeft ? 1 : -1) * lerp(8, -4, clamp(lt / per))}deg)`}}>
            <div style={{width: 820, height: 500, borderRadius: 22, overflow: 'hidden', boxShadow: '0 30px 70px rgba(0,0,0,0.7), 0 0 0 3px rgba(255,214,110,0.85)', background: '#041027'}}>
              <Img src={staticFile(im.src)} style={{width: '100%', height: '100%', objectFit: im.fit || 'cover', objectPosition: im.pos || '50% 50%', transform: `scale(${1.05 + 0.06 * clamp(lt / per)})`}} />
            </div>
            <div style={{marginTop: 12, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 26, color: C.gold2, textShadow: '0 2px 8px #000'}}>{im.caption}</div>
          </div>
        );
      })}
      {titleK > 0 && (
        <div style={{position: 'absolute', left: 0, width: 1080, top: 520, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: titleK}}>
          <div style={{transform: `scale(${0.85 + 0.15 * titleK}) perspective(900px) rotateX(${(1 - titleK) * 40}deg)`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <Gold3D text="35 ЖЫЛ –" size={118} depth={12} />
            <Gold3D text="35 ТҰЛҒА" size={118} depth={12} style={{marginTop: 6}} />
          </div>
          <div style={{marginTop: 26, fontFamily: FONT, fontWeight: 800, fontSize: 64, color: C.white, letterSpacing: 6, textShadow: '0 4px 18px rgba(0,0,0,0.9)', opacity: easeOut(prog(t, TITLE0 + 0.4, 0.5))}}>1991–2026</div>
          <div style={{marginTop: 18, width: 840, textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 34, color: C.cyan, lineHeight: 1.3, textShadow: '0 2px 10px #000', opacity: easeOut(prog(t, TITLE0 + 0.7, 0.5))}}>
            Тәуелсіз Қазақстанның тарихында із қалдырған есімдер</div>
        </div>
      )}
    </>
  );
};

// финал: 35 портреттен мозаика -> әрқайсысы туған жеріне ұшады -> ту, мәтіндер, @qanagat_nurbol
export const FinaleOverlay: React.FC<{t: number; cam: Cam; dur: number}> = ({t, cam, dur}) => {
  if (t < FIN0) return null;
  const M2 = LINES.outro2.start - 0.3;
  const HANDLE = LINES.outro2.end - 2.4;
  const cols = 7, cell = 128, gx = (1080 - cols * cell) / 2, gy = 372;
  const textK = easeOut(prog(t, FIN0 + 0.7, 0.6)) * (1 - prog(t, HANDLE - 0.3, 0.4));
  const flagK = easeOut(prog(t, M2 + 1.0, 0.8));
  const hK = easeOut(prog(t, HANDLE, 0.7));
  return (
    <>
      {flagK > 0 && <div style={{position: 'absolute', left: 230, top: 372, opacity: flagK, transform: `translateY(${(1 - flagK) * -30}px)`, filter: 'drop-shadow(0 16px 30px rgba(0,0,0,0.6))'}}>
        <WavingFlag src={MD.flag} w={620} h={310} t={t} /></div>}
      {P.map((p, j) => {
        const r = Math.floor(j / cols), c = j % cols;
        const ox = gx + c * cell + cell / 2, oy = gy + r * cell + cell / 2;
        const pop = easeOut(prog(t, FIN0 + 0.2 + j * 0.035, 0.4));
        const fly = easeInOut(prog(t, M2 + j * 0.025, 1.3));
        const q = project(p.x + p.dx, p.y + p.dy, cam);
        const x = lerp(ox, q.x, fly), y = lerp(oy, q.y, fly) - Math.sin(Math.PI * fly) * 80;
        const size = lerp(112, 14, fly) * pop;
        const land = prog(t, M2 + j * 0.025 + 1.25, 0.3);
        const m = MD.persons[String(p.n)] || {};
        return (
          <React.Fragment key={j}>
            {land > 0 && <Dot x={q.x} y={q.y} r={8 + Math.sin(t * 3 + j) * 1} o={land} glow={1.6} />}
            {land < 1 && size > 1 && <div style={{position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: '50%', overflow: 'hidden',
              border: `${Math.max(1, 3 * (1 - fly))}px solid ${C.gold2}`, boxShadow: '0 6px 16px rgba(0,0,0,0.6)', opacity: 1 - land, background: '#0a2452'}}>
              {m.photo ? <Img src={staticFile(m.photo)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: m.pos || '50% 25%'}} />
                : <div style={{position: 'relative', width: '100%', height: '100%'}}><Monogram name={p.name} size={size} /></div>}
            </div>}
          </React.Fragment>
        );
      })}
      {textK > 0 && <div style={{position: 'absolute', left: 60, width: 900, top: 1118, textAlign: 'center', opacity: textK, transform: `translateY(${(1 - textK) * 20}px)`}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 44, lineHeight: 1.15, color: C.white, textShadow: '0 4px 16px rgba(0,0,0,0.9)'}}>ТӘУЕЛСІЗДІК – БАРШАМЫЗДЫҢ<br />ОРТАҚ ЖЕТІСТІГІМІЗ!</div>
        <div style={{marginTop: 18}}><Gold3D text="35 ЖЫЛ – 35 ТҰЛҒА" size={60} depth={7} /></div>
      </div>}
      {hK > 0 && <div style={{position: 'absolute', left: 0, width: 1080, top: 1150, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: hK, transform: `scale(${0.8 + 0.2 * hK})`}}>
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 30, color: C.cyan, letterSpacing: 3, marginBottom: 10}}>35 ЖЫЛ – 35 ТҰЛҒА</div>
        <div style={{position: 'relative', padding: '14px 34px', borderRadius: 60, background: 'rgba(4,16,39,0.75)', border: `3px solid ${C.gold}`, boxShadow: '0 0 40px rgba(255,200,70,0.45)', overflow: 'hidden'}}>
          <span style={{fontFamily: FONT, fontWeight: 900, fontSize: 70, color: C.white, letterSpacing: 1}}>@qanagat_nurbol</span>
          <div style={{position: 'absolute', top: 0, bottom: 0, width: 120, left: lerp(-160, 760, prog(t, HANDLE + 0.5, 1.2)), background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,240,190,0.55),rgba(255,255,255,0))', transform: 'skewX(-20deg)'}} />
        </div>
      </div>}
    </>
  );
};
