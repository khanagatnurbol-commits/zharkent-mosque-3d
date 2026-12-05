import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import {MapScene} from './MapScene';
import {WaterScene} from './WaterScene';
import {LAKES, MAP_H, colH, px, pz} from './data';
import {FOV, project} from './camera';
import WORDS from './words.json';

export const TOTAL = Math.ceil(62.9 * 30);
const MAP_IN = 7.0, MAP_OUT = 59.8;
const F = 'Montserrat, sans-serif';
const W = WORDS as {w: string; s: number; e: number}[];
const fmt = (n: number) => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ');
const ease = (sec: number, a: number, b: number) => interpolate(sec, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
const fadeIO = (sec: number, a: number, b: number, d = 0.35) => Math.min(ease(sec, a, a + d), 1 - ease(sec, b - d, b));

// --- субтитр: сөз дауыспен бірге
const Captions: React.FC<{sec: number}> = ({sec}) => {
  const groups: (typeof W)[] = [];
  let cur: typeof W = [];
  W.forEach((w, i) => {
    cur.push(w);
    const end = /[.,:?!]$/.test(w.w) || cur.length >= 4 || (W[i + 1] && W[i + 1].s - w.e > 0.35);
    if (end) (groups.push(cur), (cur = []));
  });
  if (cur.length) groups.push(cur);
  const g = groups.find((g, i) => sec >= g[0].s - 0.05 && sec < (groups[i + 1]?.[0].s ?? 99) - 0.05);
  if (!g || sec > g[g.length - 1].e + 0.6) return null;
  return (
    <div style={{position: 'absolute', left: 70, right: 160, top: 1330, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: 'rgba(5,10,16,0.62)', borderRadius: 22, padding: '18px 28px', fontFamily: F, fontWeight: 800, fontSize: 52, lineHeight: 1.15, textAlign: 'center', color: 'white'}}>
        {g.map((w, i) => (
          <span key={i} style={{color: sec >= w.s ? '#ffd84a' : 'rgba(255,255,255,0.92)', marginRight: 14, display: 'inline-block'}}>
            {w.w.replace(/[«»]/g, '').toUpperCase()}
          </span>
        ))}
      </div>
    </div>
  );
};

// --- кіріспе тақырып + факт-тексеру
const Hook: React.FC<{sec: number}> = ({sec}) => {
  const {fps} = useVideoConfig();
  const f = sec * fps;
  const a = spring({frame: f - 3, fps, config: {damping: 15}});
  const b = spring({frame: f - 12, fps, config: {damping: 15}});
  const strike = ease(sec, 3.5, 4.0);
  const stamp = spring({frame: f - 3.9 * fps, fps, config: {damping: 9, mass: 0.7}});
  const out = 1 - ease(sec, 6.6, 7.1);
  return (
    <AbsoluteFill style={{opacity: out, fontFamily: F, color: 'white', textShadow: '0 6px 30px rgba(0,0,0,0.55)'}}>
      <div style={{position: 'absolute', top: 260, left: 70, right: 160}}>
        <div style={{fontWeight: 800, fontSize: 54, letterSpacing: 2, opacity: a, transform: `translateY(${(1 - a) * 40}px)`}}>АҚМОЛА ОБЛЫСЫНДА</div>
        <div style={{fontWeight: 900, fontSize: 112, lineHeight: 1.02, marginTop: 12, opacity: b, transform: `translateY(${(1 - b) * 60}px)`}}>
          КӨЛДЕР
          <br />
          <span style={{position: 'relative', display: 'inline-block', color: '#ffd84a'}}>
            САТЫЛЫМҒА
            <span style={{position: 'absolute', left: -6, top: '52%', height: 12, width: `${strike * 104}%`, background: '#ff3b3b', borderRadius: 6, transform: 'rotate(-4deg)'}} />
          </span>
          <br />
          ШЫҚТЫ
        </div>
        <div style={{marginTop: 40, display: 'inline-block', opacity: Math.min(1, stamp * 1.5), transform: `scale(${0.6 + 0.4 * stamp}) rotate(-3deg)`, transformOrigin: 'left center', border: '6px solid #4fe3a1', borderRadius: 18, padding: '14px 24px', background: 'rgba(8,30,22,0.7)'}}>
          <div style={{fontWeight: 900, fontSize: 46, color: '#4fe3a1'}}>ТЕКСЕРДІК:</div>
          <div style={{fontWeight: 800, fontSize: 44, lineHeight: 1.15}}>сатылмайды — 10 жылға<br />пайдалануға беріледі</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Tag: React.FC<{children: React.ReactNode; color?: string}> = ({children, color = '#2fb8ff'}) => (
  <span style={{display: 'inline-block', background: color, color: '#051018', fontWeight: 800, fontSize: 30, padding: '6px 16px', borderRadius: 10, marginRight: 12}}>{children}</span>
);

// --- карта үстіндегі жазулар (3D нүктелерге проекция)
const MapLabels: React.FC<{sec: number}> = ({sec}) => {
  const items = LAKES.filter((l) => sec >= l.t + 0.15);
  const ast = project(sec, new THREE.Vector3(px(71.45), MAP_H + 0.2, pz(51.17)));
  const showAst = sec > 9 && sec < 47;
  return (
    <AbsoluteFill style={{fontFamily: F}}>
      {showAst && ast.vis && (
        <div style={{position: 'absolute', left: ast.x, top: ast.y, transform: 'translate(-50%,-140%)', color: '#dfe7ef', fontWeight: 700, fontSize: 26, opacity: 0.85 * fadeIO(sec, 9, 47)}}>★ Астана</div>
      )}
      {items.map((l) => {
        const p = project(sec, new THREE.Vector3(px(l.lon), MAP_H + colH(l.ha) + 0.25, pz(l.lat)));
        if (!p.vis || p.x < -100 || p.x > 1180) return null;
        const o = ease(sec, l.t + 0.15, l.t + 0.6);
        const big = sec < 46.5;
        return (
          <div key={l.name} style={{position: 'absolute', left: p.x, top: p.y, transform: `translate(-50%,-100%) scale(${0.7 + 0.3 * o})`, opacity: o, textAlign: 'center', whiteSpace: 'nowrap'}}>
            <div style={{fontWeight: 900, fontSize: big ? 40 : 30, color: l.sport ? '#ffcf6a' : '#8fdcff', textShadow: '0 3px 12px #000'}}>{l.ha} га</div>
            {big && <div style={{fontWeight: 700, fontSize: 24, color: 'white', textShadow: '0 3px 10px #000'}}>{l.name}</div>}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// --- ағымдағы су айдынының карточкасы
const LakeCard: React.FC<{sec: number}> = ({sec}) => {
  const i = LAKES.findIndex((l, k) => sec >= l.t - 0.1 && sec < (LAKES[k + 1]?.t ?? 46.4) - 0.1);
  if (i < 0) return null;
  const l = LAKES[i];
  const end = (LAKES[i + 1]?.t ?? 46.4) - 0.1;
  const o = fadeIO(sec, l.t - 0.1, end, 0.25);
  const n = interpolate(sec, [l.t, l.t + 0.8], [0, l.ha], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const c = l.sport ? '#ffb02e' : '#2fb8ff';
  return (
    <div style={{position: 'absolute', top: 230, left: 70, right: 160, fontFamily: F, color: 'white', opacity: o, transform: `translateX(${(1 - o) * -40}px)`}}>
      <div style={{background: 'rgba(6,14,22,0.84)', borderLeft: `10px solid ${c}`, borderRadius: 20, padding: '22px 30px'}}>
        <div style={{fontSize: 30, fontWeight: 700, opacity: 0.8}}>{l.district} · {i + 1}/11</div>
        <div style={{fontSize: 60, fontWeight: 900, lineHeight: 1.08, marginTop: 6}}>{l.name} {l.kind}</div>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 6}}>
          <span style={{fontSize: 96, fontWeight: 900, color: c}}>{fmt(n)}</span>
          <span style={{fontSize: 44, fontWeight: 800}}>гектар</span>
        </div>
        <div style={{marginTop: 8}}>{l.sport ? <Tag color="#ffb02e">әуесқой (спорттық) балық аулау</Tag> : <Tag>кәсіпшілік балық аулау · 10 жыл</Tag>}</div>
      </div>
    </div>
  );
};

const Intro: React.FC<{sec: number}> = ({sec}) => {
  const o = fadeIO(sec, 7.3, 12.0);
  return (
    <div style={{position: 'absolute', top: 240, left: 70, right: 160, fontFamily: F, color: 'white', opacity: o}}>
      <div style={{fontSize: 34, fontWeight: 700, color: '#ffd36b'}}>ЕСІЛ ОБЛЫСАРАЛЫҚ БАССЕЙНДІК</div>
      <div style={{fontSize: 34, fontWeight: 700, color: '#ffd36b'}}>БАЛЫҚ ШАРУАШЫЛЫҒЫ ИНСПЕКЦИЯСЫ</div>
      <div style={{fontSize: 92, fontWeight: 900, marginTop: 14, lineHeight: 1}}>11 су айдыны</div>
      <div style={{fontSize: 40, fontWeight: 700, marginTop: 10}}>10 — кәсіпшілікке · 1 — әуесқойларға</div>
      <div style={{fontSize: 26, fontWeight: 600, marginTop: 14, opacity: 0.7}}>Дереккөз: kokshe_media, инспекция хабарландыруы</div>
    </div>
  );
};

const Total: React.FC<{sec: number}> = ({sec}) => {
  const o = fadeIO(sec, 46.5, 49.1);
  const n = interpolate(sec, [46.6, 48.4], [0, 1293], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <div style={{position: 'absolute', top: 250, left: 70, right: 160, fontFamily: F, color: 'white', opacity: o}}>
      <div style={{fontSize: 44, fontWeight: 800, color: '#ffd36b'}}>БАРЛЫҒЫ</div>
      <div style={{fontSize: 150, fontWeight: 900, lineHeight: 1}}>{fmt(n)} <span style={{fontSize: 64}}>га</span></div>
      <div style={{marginTop: 14}}><Tag>1 270 га — кәсіпшілік</Tag><Tag color="#ffb02e">23 га — әуесқой</Tag></div>
    </div>
  );
};

const Info: React.FC<{sec: number}> = ({sec}) => {
  const row = (t: number, label: string, value: React.ReactNode, color: string) => {
    const s = ease(sec, t, t + 0.45);
    return (
      <div style={{background: 'rgba(6,14,22,0.78)', borderRadius: 20, padding: '20px 28px', marginBottom: 22, borderLeft: `10px solid ${color}`, opacity: s, transform: `translateY(${(1 - s) * 40}px)`}}>
        <div style={{fontSize: 30, fontWeight: 700, opacity: 0.75}}>{label}</div>
        <div style={{fontSize: 54, fontWeight: 900, lineHeight: 1.1, marginTop: 4}}>{value}</div>
      </div>
    );
  };
  const o = 1 - ease(sec, 59.5, 59.9);
  return (
    <div style={{position: 'absolute', top: 240, left: 70, right: 160, fontFamily: F, color: 'white', opacity: o}}>
      {row(49.2, 'Өтінім қайда беріледі', 'e-qazyna.kz', '#2fb8ff')}
      {row(51.2, 'Соңғы мерзім', <>8 желтоқсан 2026<br /><span style={{color: '#ffd84a'}}>сағат 09:55-ке дейін</span></>, '#ffd84a')}
      {row(54.7, 'Кепілдік жарна · 100 АЕК', <span style={{color: '#4fe3a1'}}>432 500 ₸</span>, '#4fe3a1')}
    </div>
  );
};

const Cta: React.FC<{sec: number}> = ({sec}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: (sec - 59.9) * fps, fps, config: {damping: 12}});
  return (
    <AbsoluteFill style={{fontFamily: F, color: 'white', textShadow: '0 6px 30px rgba(0,0,0,0.6)', background: `rgba(4,8,14,${0.45 * s})`}}>
      <div style={{position: 'absolute', top: 420, left: 70, right: 160, textAlign: 'center', transform: `scale(${0.8 + 0.2 * s})`, opacity: s}}>
        <div style={{fontSize: 96, fontWeight: 900, lineHeight: 1.05}}>Сіз қалай<br />ойлайсыз?</div>
        <div style={{marginTop: 30, display: 'inline-block', background: '#ffd84a', color: '#111', fontWeight: 900, fontSize: 46, padding: '16px 30px', borderRadius: 16}}>💬 Пікір жазыңыз</div>
      </div>
    </AbsoluteFill>
  );
};

export const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const sec = frame / fps;
  const inMap = sec >= MAP_IN - 0.5 && sec < MAP_OUT + 0.5;
  const mapOpacity = fadeIO(sec, MAP_IN - 0.4, MAP_OUT + 0.4, 0.6);
  const infoDim = interpolate(sec, [48.8, 49.6], [0, 0.55], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#0b1118'}}>
      <Audio src={staticFile('voice.mp3')} />
      {(sec < MAP_IN + 0.3 || sec > MAP_OUT - 0.3) && (
        <AbsoluteFill>
          <ThreeCanvas width={width} height={height} camera={{fov: 55, near: 0.1, far: 1000}} gl={{antialias: true}}>
            <WaterScene offset={sec > 30 ? 22 : 0} />
          </ThreeCanvas>
          <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.35) 100%)'}} />
        </AbsoluteFill>
      )}
      {inMap && (
        <AbsoluteFill style={{opacity: mapOpacity}}>
          <ThreeCanvas width={width} height={height} shadows camera={{fov: FOV, near: 0.1, far: 500}} gl={{antialias: true}}>
            <MapScene />
          </ThreeCanvas>
          <AbsoluteFill style={{background: `rgba(5,10,16,${infoDim})`}} />
          <MapLabels sec={sec} />
          <div style={{position: 'absolute', top: 1272, left: 70, fontFamily: F, fontSize: 22, color: 'rgba(255,255,255,0.55)', opacity: fadeIO(sec, 12, 46.5)}}>Орналасуы аудан бойынша шамамен көрсетілген</div>
        </AbsoluteFill>
      )}
      {sec < 7.2 && <Hook sec={sec} />}
      {sec > 7 && sec < 12.2 && <Intro sec={sec} />}
      <LakeCard sec={sec} />
      {sec > 46.3 && sec < 49.3 && <Total sec={sec} />}
      {sec > 49 && sec < 60 && <Info sec={sec} />}
      {sec > 59.8 && <Cta sec={sec} />}
      <Captions sec={sec} />
    </AbsoluteFill>
  );
};
