import React from 'react';
import {Img, staticFile} from 'remotion';
import {C, FONT, clamp, easeOut, prog, lerp} from './theme';
import {Cam, P, project, cardSide, segStart, segEnd, FLY} from './camera';
import {Gold3D, fitSize} from './ui';
import {WavingFlag, Notes, Medal, DocCard, Formula} from './Visuals';
import media from '../data/media.json';

const M: Record<string, any> = (media as any).persons;
export const CARD = {w: 400, h: 500, y: 330};

// Фото табылмаған жағдайда: ойдан сурет жасамай, алтын монограмма көрсетеміз
export const Monogram: React.FC<{name: string; size: number}> = ({name, size}) => {
  const ini = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'radial-gradient(circle at 50% 40%, #1d4f9e, #071a3d 70%)'}}>
    <div style={{fontFamily: FONT, fontWeight: 900, fontSize: size * 0.36, letterSpacing: 4, background: 'linear-gradient(180deg,#fff3c4,#f5c542 50%,#a8700c)',
      WebkitBackgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.6))'}}>{ini}</div>
  </div>;
};

const Extra: React.FC<{e: any; w: number; h: number; t: number}> = ({e, w, h, t}) => {
  if (e.kind === 'flag') return <div style={{width: w, height: h, background: '#0a2452', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><WavingFlag src={e.src} w={w * 0.86} h={w * 0.43} t={t} strips={24} /></div>;
  if (e.kind === 'doc') return <DocCard w={w} h={h} t={t} title={e.title} sub={e.sub} big={e.big} />;
  if (e.kind === 'math') return <Formula w={w} h={h} t={t} />;
  if (e.kind === 'notes') return <Notes w={w} h={h} t={t} />;
  if (e.kind === 'medal') return <div style={{width: w, height: h, background: 'radial-gradient(circle,#123a7a,#041027)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Medal size={h * 0.72} t={t} label={e.label} /></div>;
  if (e.kind === 'emblem') return <div style={{width: w, height: h, background: 'radial-gradient(circle,#123a7a,#041027)', display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: 800}}>
    <Img src={staticFile(e.src)} style={{height: h * 0.86, transform: `rotateY(${Math.sin(t * 1.2) * 18}deg)`, filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.6))'}} /></div>;
  return <Img src={staticFile(e.src)} style={{width: w, height: h, objectFit: e.fit || 'cover', objectPosition: e.pos || '50% 50%', background: '#041027',
    transform: `scale(${1.06 + 0.04 * t})`}} />;
};

export const PersonOverlay: React.FC<{i: number; t: number; cam: Cam}> = ({i, t, cam}) => {
  const p = P[i];
  const m = M[String(p.n)] || {};
  const s0 = segStart(i), s1 = segEnd(i), lt = t - s0, dur = s1 - s0;
  const arrive = FLY * 0.8;
  const out = 1 - prog(t, s1 - 0.32, 0.3);           // шығу
  const side = cardSide(p.n);
  const dot = project(p.x + p.dx, p.y + p.dy, cam);
  const cardX = side === 'right' ? 600 : 80;
  const cardIn = easeOut(prog(lt, arrive + 0.25, 0.55)) * out;
  // сәуле: нүктеден суретке
  const beamK = prog(lt, arrive + 0.1, 0.45);
  const bx = side === 'right' ? cardX : cardX + CARD.w, by = CARD.y + CARD.h * 0.62;
  const pin = easeOut(prog(lt, arrive - 0.1, 0.4));
  const short = p.birthplace.split(',').slice(-1)[0].trim();
  // parallax
  const pl = lt - arrive;
  const rotY = (side === 'right' ? -1 : 1) * lerp(9, -3, clamp(pl / dur));
  const extraIn = easeOut(prog(lt, Math.min(dur * 0.42, 2.6), 0.5)) * out;
  const EW = 330, EH = 220;
  const ex = side === 'right' ? cardX - 150 : cardX + CARD.w - EW + 150, ey = CARD.y + CARD.h - 90;
  // мәтін блогы
  const tin = (d: number) => easeOut(prog(lt, arrive + d, 0.45)) * out;
  const nameSize = fitSize(p.name, 900, 70, 0.66);
  const bpSize = p.birthplace.length > 38 ? 28 : 33;
  const info: string[] = p.info;
  return (
    <>
      {/* сәуле */}
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <linearGradient id={`beam${i}`} x1={dot.x} y1={dot.y} x2={bx} y2={by} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff3c0" stopOpacity={1} />
            <stop offset="1" stopColor={C.gold} stopOpacity={0.25} />
          </linearGradient>
        </defs>
        {beamK > 0 && out > 0 && (() => {
          const ex2 = lerp(dot.x, bx, beamK), ey2 = lerp(dot.y, by, beamK);
          const mx = (dot.x + ex2) / 2, my = Math.min(dot.y, ey2) - 60;
          const d = `M ${dot.x} ${dot.y} Q ${mx} ${my} ${ex2} ${ey2}`;
          return <g opacity={out}>
            <path d={d} stroke={`url(#beam${i})`} strokeWidth={10} fill="none" opacity={0.35} style={{filter: 'blur(6px)'}} />
            <path d={d} stroke={`url(#beam${i})`} strokeWidth={3} fill="none" />
          </g>;
        })()}
      </svg>
      {/* туған жер белгісі */}
      <div style={{position: 'absolute', left: dot.x, top: dot.y, transform: 'translate(-50%,-50%)', opacity: out}}>
        {[0, 1].map((k) => {
          const rr = ((lt * 0.9 + k * 0.5) % 1);
          return <div key={k} style={{position: 'absolute', left: -60 * rr, top: -60 * rr, width: 120 * rr, height: 120 * rr, borderRadius: '50%', border: `3px solid ${C.gold2}`, opacity: (1 - rr) * pin}} />;
        })}
        <div style={{position: 'absolute', left: -13, top: -13, width: 26, height: 26, borderRadius: '50%', background: 'radial-gradient(circle,#fffbe6,#f5c542 60%,#b07a10)', boxShadow: '0 0 24px 8px rgba(255,200,70,0.75)', transform: `scale(${pin})`}} />
      </div>
      <div style={{position: 'absolute', left: dot.x, top: dot.y + 30, transform: `translate(-50%,0) scale(${0.8 + 0.2 * pin})`, opacity: pin * out, whiteSpace: 'nowrap',
        fontFamily: FONT, fontWeight: 800, fontSize: 30, color: C.gold2, textShadow: '0 2px 8px #000, 0 0 3px #000', letterSpacing: 0.5}}>{short}</div>
      {/* портрет */}
      <div style={{position: 'absolute', left: cardX, top: CARD.y, width: CARD.w, height: CARD.h, perspective: 900, opacity: cardIn}}>
        <div style={{width: '100%', height: '100%', borderRadius: 22, overflow: 'hidden', position: 'relative', transform: `rotateY(${rotY}deg) scale(${0.86 + 0.14 * cardIn})`,
          boxShadow: '0 30px 60px rgba(0,0,0,0.65), 0 0 0 3px rgba(255,214,110,0.9), 0 0 40px rgba(255,200,80,0.35)', background: '#041027'}}>
          {!m.photo && <Monogram name={p.name} size={CARD.w} />}
          {m.photo && <Img src={staticFile(m.photo)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: m.pos || '50% 25%',
            transform: `scale(${1.1 + 0.05 * clamp(pl / dur)}) translateX(${(side === 'right' ? 1 : -1) * lerp(-10, 10, clamp(pl / dur))}px)`, filter: m.filter || 'contrast(1.05) saturate(1.05)'}} />}
          <div style={{position: 'absolute', inset: 0, background: `linear-gradient(${100 + 40 * clamp(pl / dur)}deg, rgba(255,255,255,0) 30%, rgba(255,240,200,0.22) 48%, rgba(255,255,255,0) 62%)`}} />
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 120, background: 'linear-gradient(0deg, rgba(4,16,39,0.85), rgba(4,16,39,0))'}} />
          <div style={{position: 'absolute', left: 18, bottom: 14, fontFamily: FONT, fontWeight: 800, fontSize: 22, color: C.gold2, letterSpacing: 2}}>{String(p.n).padStart(2, '0')} / 35</div>
        </div>
      </div>
      {/* жетістік кадры */}
      {m.extra && (
        <div style={{position: 'absolute', left: ex, top: ey, width: EW, height: EH, opacity: extraIn, transform: `translateY(${(1 - extraIn) * 40}px) rotate(${side === 'right' ? -3 : 3}deg)`}}>
          <div style={{width: EW, height: EH, borderRadius: 16, overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.7), 0 0 0 3px rgba(127,216,255,0.85)', background: '#041027'}}>
            <Extra e={m.extra} w={EW} h={EH} t={Math.max(0, lt - dur * 0.42)} />
          </div>
          {m.extra.caption && <div style={{marginTop: 8, fontFamily: FONT, fontWeight: 600, fontSize: 19, color: C.cyan, textShadow: '0 2px 6px #000', textAlign: side === 'right' ? 'left' : 'right'}}>{m.extra.caption}</div>}
        </div>
      )}
      {/* төменгі ақпарат */}
      <div style={{position: 'absolute', left: 60, top: 1092, width: 900}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, opacity: tin(0.1), transform: `translateX(${(1 - tin(0.1)) * -30}px)`}}>
          <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 24, color: C.navy, background: 'linear-gradient(180deg,#ffe59a,#f0b429)', borderRadius: 8, padding: '3px 12px'}}>{String(p.n).padStart(2, '0')}</div>
          <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 23, color: C.cyan, letterSpacing: 2, textTransform: 'uppercase'}}>{p.achievement}</div>
        </div>
        <div style={{marginTop: 8, fontFamily: FONT, fontWeight: 900, fontSize: nameSize, color: C.white, lineHeight: 1.08, opacity: tin(0.2), transform: `translateY(${(1 - tin(0.2)) * 24}px)`, textShadow: '0 4px 16px rgba(0,0,0,0.8)', whiteSpace: 'nowrap'}}>{p.name}</div>
        <div style={{marginTop: 6, display: 'flex', gap: 10, alignItems: 'flex-start', fontFamily: FONT, fontWeight: 700, fontSize: bpSize, color: C.gold, lineHeight: 1.2, opacity: tin(0.32), textShadow: '0 2px 8px rgba(0,0,0,0.9)'}}>
          <svg width={bpSize * 0.75} height={bpSize} viewBox="0 0 24 32" style={{flexShrink: 0, marginTop: 3}}><path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 20 12 20s12-11 12-20C24 5.4 18.6 0 12 0zm0 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10z" fill={C.gold} /></svg>
          <span>{p.birthplace}</span>
        </div>
        <div style={{marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: '8px 18px', alignItems: 'baseline'}}>
          {info.map((s, k) => {
            const a = tin(0.45 + k * 0.15);
            const big = k === 0;
            return <div key={k} style={{opacity: a, transform: `perspective(600px) rotateX(${(1 - a) * 70}deg) translateY(${(1 - a) * 16}px)`, transformOrigin: '50% 100%'}}>
              {big ? <Gold3D text={s} size={info.join('').length > 40 ? 34 : 42} depth={6} /> :
                <span style={{fontFamily: FONT, fontWeight: 700, fontSize: 29, color: '#e8f4ff', textShadow: '0 2px 8px #000'}}>{s}</span>}
            </div>;
          })}
        </div>
      </div>
    </>
  );
};
