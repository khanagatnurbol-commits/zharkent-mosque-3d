import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, interpolate, Easing} from 'remotion';
import * as THREE from 'three';
import {Globe, GlobeView} from './scenes/Globe';
import {SatStack, LAYERS, GlyphOutline, toM} from './scenes/SatStack';
import {MapKZ} from './scenes/MapKZ';
import {Site3D, distForWidth, project, Pitch, Placed, Ground} from './scenes/Site3D';
import {Person, Stake, Rope, useSteppeTexture} from './scenes/Recon3D';
import {Subtitles} from './lib/Subtitles';
import {Tag, Heading, Stat, Vignette, Scrims, Grain, Fade, lerp, useIn, ease} from './lib/ui';
import {C, FONT_BODY, FONT_HEAD, SAFE} from './lib/theme';
import sat from '../data/sat.json';
import {GLYPHS} from './lib/glyphs';
import {PhotoCard} from './PhotoCard';
import {Img, staticFile} from 'remotion';

const S2 = (k: string) => {
  const p = (sat as any)[k].product as string;
  const d = p.split('_')[2];
  return `Copernicus Sentinel-2 · ${d.slice(6, 8)}.${d.slice(4, 6)}.${d.slice(0, 4)} · 10 м/пиксель`;
};

const site = (k: string) => (sat as any)[k];
const regionGround = (lat0: number, lon0: number): Ground => {
  const r = (sat as any).region;
  const a = toM(r.N, r.W, lat0, lon0), b = toM(r.S, r.E, lat0, lon0);
  return {file: 'sat/region.jpg', x0: a.x, z0: a.y, x1: b.x, z1: b.y};
};
const cropGround = (k: string, dx = 0): Ground => {
  const h = site(k).size_m / 2;
  return {file: `sat/${k}.jpg`, x0: -h + dx, z0: -h, x1: h + dx, z1: h};
};

/* ---------------- 1. Globe → Kazakhstan ---------------- */
const introW = (f: number) => {
  // visible width in metres along the whole intro (globe → satellite)
  if (f < 150) return 2055000 * (lerp(f, 0, 150, 3.4, 0.2044, Easing.bezier(0.5, 0, 0.3, 1)));
  return 420000 * Math.pow(1700 / 420000, lerp(f, 150, 300, 0, 1, Easing.bezier(0.3, 0, 0.3, 1)));
};
const globeIntro = (f: number): GlobeView => {
  const t = lerp(f, 0, 150, 0, 1, Easing.bezier(0.5, 0, 0.3, 1));
  return {
    lat: 20 + (50.6 - 20) * t, lon: 12 + (65.6 - 12) * t, dist: 1 + introW(f) / 2055000,
    kaz: lerp(f, 70, 100, 0, 1), kost: lerp(f, 105, 135, 0, 1) * lerp(f, 170, 200, 1, 0), per: 0, ica: 0, spin: 0,
  };
};

const SceneIntro: React.FC = () => {
  const f = useCurrentFrame();
  const W = introW(f);
  const u = site('ushtogay');
  const z = lerp(f, 150, 300, 0, 1);
  const view = {lat: lerp(z, 0, 0.6, 50.6, u.lat), lon: lerp(z, 0, 0.6, 65.6, u.lon), widthM: W};
  const cropO = lerp(W, 2000, 3500, 1, 0, (x) => x);
  return (
    <AbsoluteFill>
      <Fade from={0} to={215} inDur={1} outDur={6}><Globe view={globeIntro} /></Fade>
      <Fade from={160} to={330} inDur={40} outDur={8}>
        <SatStack transparent view={view} layers={[{...LAYERS.region, opacity: 1}, {...LAYERS.ushtogay_mid, opacity: lerp(W, 15000, 60000, 1, 0, (x) => x)}, {...LAYERS.ushtogay, opacity: cropO}]}>
          {(px, scale) => {
            const p = px(u.lat, u.lon);
            return <GlyphOutline glyph="ushtogay" cx={p.x} cy={p.y} scale={scale} progress={lerp(f, 268, 318, 0, 1)} dots={false} />;
          }}
        </SatStack>
        <Scrims />
        <Tag text="ШЫНАЙЫ СПУТНИКТІК СУРЕТ" sub={S2('ushtogay')} kind="real" start={190} end={330} />
      </Fade>
      <Heading kicker="ҚАЗАҚСТАН · ҚОСТАНАЙ ОБЛЫСЫ" title="ТОРҒАЙ ГЕОГЛИФТЕРІ" start={186} end={326} y={860} size={84} />
      <SubTitle text="Даланың «Наска» суреттері" start={200} end={326} y={1100} />
      {/* opening question card over the globe */}
      <Fade from={10} to={176} inDur={16}>
        <div style={{position: 'absolute', left: SAFE.left, top: 300, right: 1080 - SAFE.right}}>
          <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 64, color: C.white, lineHeight: 1.06, textShadow: '0 4px 24px rgba(0,0,0,0.9)'}}>
            Ғарыштан ғана<br />танылатын<br /><span style={{color: C.gold}}>алып таңбалар</span>
          </div>
        </div>
      </Fade>
    </AbsoluteFill>
  );
};

const SubTitle: React.FC<{text: string; start: number; end: number; y: number}> = ({text, start, end, y}) => {
  const f = useCurrentFrame();
  const o = Math.min(lerp(f, start, start + 15, 0, 1), lerp(f, end - 10, end, 1, 0));
  return <div style={{position: 'absolute', left: SAFE.left, top: y, opacity: o, fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 44, color: C.gold, textShadow: '0 3px 14px rgba(0,0,0,0.9)'}}>{text}</div>;
};

/* ---------------- generic: satellite → 3D for one geoglyph ---------------- */
const SatGlyph: React.FC<{k: string; glyph: string; dx?: number; w0: number; w1: number; len: number; title: string; kicker: string}> = ({k, glyph, dx = 0, w0, w1, len, title, kicker}) => {
  const f = useCurrentFrame();
  const s = site(k);
  const W = lerp(f, 0, len, w0, w1);
  const R = 6371000 * (Math.PI / 180);
  const glat = s.lat, glon = s.lon + dx / (R * Math.cos((s.lat * Math.PI) / 180));
  return (
    <AbsoluteFill>
      <SatStack view={{lat: glat, lon: glon, widthM: W}} layers={[{...(LAYERS as any)[k], opacity: 1}]}>
        {(px, scale) => {
          const p = px(glat, glon);
          return <GlyphOutline glyph={glyph} cx={p.x} cy={p.y} scale={scale} progress={lerp(f, 8, len - 8, 0, 1)} />;
        }}
      </SatStack>
      <Scrims />
      <Tag text="ШЫНАЙЫ СПУТНИКТІК СУРЕТ" sub={S2(k) + ' · контур — өлшемдер бойынша схема'} kind="real" />
      <Heading kicker={kicker} title={title} start={0} y={1110} size={62} />
    </AbsoluteFill>
  );
};

const ReconTag: React.FC<{start?: number; end?: number; extra?: string}> = ({start = 0, end = 99999, extra}) => (
  <Tag text="3D МОДЕЛЬ" sub={extra || 'Өлшемі мен үйінді саны — ғылыми дерек · биіктігі 3× үлкейтілген'} kind="recon" start={start} end={end} />
);

/* ---------------- 3. Ushtogay square ---------------- */
const SceneUshtogay: React.FC = () => {
  const f = useCurrentFrame(); // local frames 0..380
  const u = site('ushtogay');
  const grow = lerp(f, 95, 165, 0, 1, (x) => x);
  const tilt = lerp(f, 105, 200, 0, 52);
  const az = lerp(f, 105, 380, 0, 28, (x) => x);
  const fieldsT = lerp(f, 250, 300, 0, 1);
  const cam = {
    tx: lerp(fieldsT, 0, 1, 0, 170), tz: lerp(fieldsT, 0, 1, 0, 40),
    dist: lerp(f, 90, 200, distForWidth(760), distForWidth(560)) * (1 + 0.55 * fieldsT),
    tilt: tilt - 12 * fieldsT, az,
  };
  const placed: Placed[] = [{key: 'ushtogay', x: 0, z: 0, grow}];
  // football pitches: 3 x 4 grid of 105x68 m, last one half -> 11.5
  const pitches: {x: number; z: number; w: number}[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const i = r * 3 + c;
    const w = i === 11 ? 52.5 : 105;
    pitches.push({x: 200 + c * 107 + (i === 11 ? -26.25 : 0), z: -140 + 34 + r * 70, w});
  }
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={110}>
        <SatGlyph k="ushtogay" glyph="ushtogay" w0={1500} w1={760} len={110} title="ҮШТОҒАЙ ШАРШЫСЫ" kicker="№1 · АМАНГЕЛДІ АУДАНЫ" />
      </Sequence>
      <Fade from={92} to={381} inDur={16} outDur={1}>
        <Site3D
          cam={cam}
          placed={placed}
          grounds={[cropGround('ushtogay'), regionGround(u.lat, u.lon)]}
          fog={['#d9cbb0', 1500, 9000]}
          extras={pitches.map((p, i) => <Pitch key={i} x={p.x} z={p.z} w={p.w} h={68} opacity={lerp(f, 255 + i * 3, 268 + i * 3, 0, 1)} />)}
          overlay={(camera) => <UshtogayOverlay camera={camera} f={f} />}
        />
        <Scrims />
        <ReconTag start={100} />
      </Fade>
    </AbsoluteFill>
  );
};

const DimLine: React.FC<{a: {x: number; y: number}; b: {x: number; y: number}; label: string; o: number; side?: number}> = ({a, b, label, o, side = -1}) => {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', opacity: o}}>
        <line x1={a.x} y1={a.y} x2={a.x + (b.x - a.x) * o} y2={a.y + (b.y - a.y) * o} stroke="#fff" strokeWidth={4} strokeDasharray="14 8" />
        <circle cx={a.x} cy={a.y} r={8} fill="#fff" />
        <circle cx={b.x} cy={b.y} r={8 * o} fill="#fff" />
      </svg>
      <div style={{position: 'absolute', left: mx - 140, width: 280, top: my + side * 58 - 26, textAlign: 'center', opacity: o,
        fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 46, color: C.gold, textShadow: '0 2px 12px rgba(0,0,0,1), 0 0 4px #000'}}>{label}</div>
    </>
  );
};

const UshtogayOverlay: React.FC<{camera: THREE.PerspectiveCamera; f: number}> = ({camera, f}) => {
  const h = 143.5, y = 8;
  const P = (x: number, z: number) => project(camera, x, y, z);
  const side = lerp(f, 186, 204, 0, 1);
  const diag = lerp(f, 214, 232, 0, 1);
  const fade = lerp(f, 245, 258, 1, 0);
  return (
    <>
      {side > 0 && fade > 0 && <DimLine a={P(-h, h)} b={P(h, h)} label="287 м" o={side * fade} side={1} />}
      {diag > 0 && fade > 0 && <DimLine a={P(-h, -h)} b={P(h, h)} label="406 м" o={diag * fade} side={-1} />}
      <Stat value={101} label="топырақ үйіндісі" start={120} end={250} y={300} />
      <Stat value={8.24} decimals={2} unit="га" label="82 369 м² есептік аумақ" start={236} end={381} y={300} />
      <Stat value={11.5} decimals={1} prefix="≈" unit="" label="футбол алаңы (105 × 68 м)" start={262} end={381} y={470} size={70} />
      {f > 262 && <div style={{position: 'absolute', left: SAFE.left, top: 590, opacity: lerp(f, 268, 282, 0, 1), fontFamily: FONT_BODY, fontWeight: 500, fontSize: 24, color: '#d8f5dc', textShadow: '0 2px 8px #000'}}>
        ■ жасыл алаңдар — тек салыстыруға арналған инфографика</div>}
    </>
  );
};

/* ---------------- 4–7. other geoglyphs ---------------- */
const SceneGlyph: React.FC<{k: string; glyph: string; dx?: number; len: number; satLen: number; title: string; kicker: string; w: number; stats: React.ReactNode; extraPlaced?: Placed[]; camTarget?: [number, number]; wEnd?: number; tiltEnd?: number}> = ({
  k, glyph, dx = 0, len, satLen, title, kicker, w, stats, extraPlaced = [], camTarget = [0, 0], wEnd, tiltEnd = 55,
}) => {
  const f = useCurrentFrame();
  const s = site(k);
  const grow = lerp(f, satLen - 4, satLen + 40, 0, 1, (x) => x);
  const cam = {
    tx: lerp(f, satLen, len, 0, camTarget[0]), tz: lerp(f, satLen, len, 0, camTarget[1]),
    dist: lerp(f, satLen, len, distForWidth(w), distForWidth(wEnd || w * 0.9)),
    tilt: lerp(f, satLen + 6, len, 0, tiltEnd), az: lerp(f, satLen, len, 0, 40, (x) => x),
  };
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={satLen + 14}>
        <SatGlyph k={k} glyph={glyph} dx={dx} w0={w * 1.8} w1={w} len={satLen + 14} title={title} kicker={kicker} />
      </Sequence>
      <Fade from={satLen} to={len + 1} inDur={14} outDur={1}>
        <Site3D cam={cam} placed={[{key: glyph, x: 0, z: 0, grow}, ...extraPlaced.map((p) => ({...p, grow}))]}
          grounds={[cropGround(k, -dx), regionGround(s.lat, s.lon)]} fog={['#d9cbb0', 1500, 9000]} />
        <Scrims />
        <ReconTag />
        <Heading kicker={kicker} title={title} start={satLen} y={1110} size={62} />
        {stats}
      </Fade>
    </AbsoluteFill>
  );
};

/* ---------------- 7b. five glyphs at one scale ---------------- */
const SceneCompare: React.FC = () => {
  const f = useCurrentFrame();
  const order = ['ushtogay', 'triradial', 'bigcross', 'smallcross', 'ring'];
  const gap = 70;
  const total = order.reduce((a, k) => a + GLYPHS[k].extent, 0) + gap * 4;
  let z = -total / 2;
  const placed: Placed[] = order.map((k, i) => {
    const e = GLYPHS[k].extent;
    const p = {key: k, x: -175, z: z + e / 2, grow: lerp(f, i * 4, 20 + i * 4, 0, 1)};
    z += e + gap;
    return p;
  });
  const tex = useSteppeTexture();
  const W = total * 0.5625 + 120;
  const cam = {tx: 0, tz: 0, dist: distForWidth(lerp(f, 0, 90, W * 1.08, W)), tilt: lerp(f, 0, 90, 0, 8), az: 0};
  return (
    <AbsoluteFill>
      <Site3D cam={cam} placed={placed} grounds={[]} exag={3}
        extras={<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[6000, 6000]} /><meshStandardMaterial map={tex} roughness={1} /></mesh>}
        overlay={(camera) => (
          <>
            {placed.map((p, i) => {
              const q = project(camera, p.x + 245, 0, p.z);
              const g = GLYPHS[p.key];
              return (
                <div key={p.key} style={{position: 'absolute', left: q.x, top: q.y - 34, opacity: lerp(f, 8 + i * 4, 20 + i * 4, 0, 1), fontFamily: FONT_HEAD, textShadow: '0 2px 8px #000, 0 0 3px #000'}}>
                  <div style={{fontWeight: 800, fontSize: 26, color: C.white, width: 230, lineHeight: 1.1}}>{g.name}</div>
                  <div style={{fontWeight: 900, fontSize: 30, color: C.gold}}>{g.extent} м</div>
                </div>
              );
            })}
          </>
        )} />
      <Tag text="БІР МАСШТАБТА" sub="Бес геоглифтің 3D моделі · өлшемдер ғылыми дереккөз бойынша" kind="info" />
    </AbsoluteFill>
  );
};

/* ---------------- 8. reconstruction + dating + timeline ---------------- */
const SceneRecon: React.FC = () => {
  const f = useCurrentFrame(); // 0..560
  const tex = useSteppeTexture(1);
  // a 287 m square side runs along x at z=0; we watch the first mounds being built
  const n = 13, step = 287 / n;
  const done = lerp(f, 20, 470, 0.6, 9.5, (x) => x); // number of finished mounds (time-lapse)
  const people = Array.from({length: 14}, (_, i) => {
    const target = Math.min(Math.floor(done), n - 1) + (i % 3 === 2 ? 1 : 0) - (i % 5 === 4 ? 1 : 0);
    const mx = target * step - 40;
    const ph = f * 0.22 + i * 1.7;
    const tr = (Math.sin(f * 0.05 + i * 2.1) + 1) / 2; // shuttle between pit and mound
    const px = mx + Math.cos(i * 2.4) * 6 + tr * 10 * Math.cos(i);
    const pz = 6 + Math.sin(i * 1.3) * 5 + tr * 14;
    return {x: px, z: pz, rot: Math.PI + Math.sin(f * 0.05 + i) * 1.2, phase: ph, carry: i % 3 === 0, seed: i, bend: i % 4 === 1 ? 0.5 : 0};
  });
  const rise = lerp(f, 150, 520, 0, 1, Easing.bezier(0.5, 0, 0.3, 1));
  const active = Math.min(Math.floor(done), n - 1) * step - 40;
  const cam = {
    tx: lerp(rise, 0, 1, active - 4, 90), tz: lerp(rise, 0, 1, 6, -60), ty: lerp(rise, 0, 1, 1.2, 0),
    dist: lerp(rise, 0, 1, 34, 560), tilt: lerp(rise, 0, 1, 80, 42), az: lerp(f, 0, 560, 305, 330, (x) => x),
  };
  const mounds = Array.from({length: n}, (_, i) => {
    const k = Math.max(0, Math.min(1, done - i));
    return {x: i * step - 40, k};
  });
  const sunEl = lerp(f, 0, 560, 14, 40);
  return (
    <AbsoluteFill>
      <Site3D cam={cam} placed={[]} grounds={[]} sunAz={235} sunEl={sunEl}
        sky={`linear-gradient(180deg,#5b86b8 0%,#b9c8d4 42%,#e6cf9e 58%)`} fog={['#d9c9a8', 300, 2600]}
        extras={
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[8000, 8000]} /><meshStandardMaterial map={tex} roughness={1} /></mesh>
            {mounds.map((m, i) => m.k > 0 && (
              <mesh key={i} position={[m.x, 0, 0]} scale={[6.5 * (0.5 + 0.5 * m.k), 2 * m.k + 0.01, 6.5 * (0.5 + 0.5 * m.k)]} castShadow receiveShadow>
                <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#7d6142" roughness={1} />
              </mesh>
            ))}
            {Array.from({length: n + 1}, (_, i) => <Stake key={i} x={i * step - 40} z={-7.5} />)}
            <Rope pts={[[-40, 1.0, -7.5], [n * step - 40, 1.0, -7.5]]} />
            <Rope pts={[[-40, 0.05, 0], [n * step - 40, 0.05, 0]]} opacity={0.5} />
            {/* diagonal line starts from the corner */}
            <Stake x={-40 + 30} z={30} />
            <Rope pts={[[-40, 0.9, 0], [-10, 0.9, 30]]} opacity={0.8} />
            {rise < 0.7 && people.map((p, i) => <Person key={i} {...p} />)}
          </>
        } />
      <Vignette strength={0.45} />
      <Tag text="БОЛЖАМДЫ 3D РЕКОНСТРУКЦИЯ" sub="Құрылыс тәсілі ғылыми тұрғыдан дәлелденбеген" kind="recon" />
      {/* dating */}
      <Fade from={140} to={320} inDur={14}>
        <div style={{position: 'absolute', left: SAFE.left, top: 330}}>
          <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 40, color: C.white, letterSpacing: 4, textShadow: '0 3px 14px #000'}}>ШАМАМЕН</div>
          <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 170, lineHeight: 0.95, color: C.gold, textShadow: '0 6px 30px rgba(0,0,0,0.8)'}}>
            {Math.round(lerp(f, 146, 190, 0, 2800, Easing.out(Easing.cubic)))}
          </div>
          <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 64, color: C.white, textShadow: '0 3px 14px #000'}}>ЖЫЛ</div>
          <div style={{fontFamily: FONT_BODY, fontWeight: 700, fontSize: 29, color: 'rgba(255,255,255,0.92)', marginTop: 16, maxWidth: 760, textShadow: '0 2px 10px #000'}}>
            Ғылыми мерзімделген екі нысан бойынша<br /><span style={{fontWeight: 500, fontSize: 24, opacity: 0.85}}>OSL әдісі · б.з.д. ~800 және ~750 жж. · Seitov et al., 2016</span>
          </div>
        </div>
      </Fade>
      {/* timeline */}
      <Fade from={318} to={561} inDur={14} outDur={1}>
        <Timeline f={f - 318} />
      </Fade>
    </AbsoluteFill>
  );
};

const Timeline: React.FC<{f: number}> = ({f}) => {
  const items = [
    {y: 'б.з.д. ~800 ж.', t: 'Ерте темір дәуірі: мерзімделген екі геоглиф салынды'},
    {y: '2007', t: 'Дмитрий Дей геоглифтерді Google Earth суреттерінен байқады'},
    {y: '2015', t: 'NASA ғалымдары жариялаған спутниктік суреттер әлем назарын аударды'},
  ];
  const line = lerp(f, 0, 150, 0, 1);
  return (
    <div style={{position: 'absolute', left: SAFE.left, top: 300, width: 830, padding: '30px 32px', background: 'rgba(5,10,20,0.6)', borderRadius: 22, border: '1.5px solid rgba(242,193,78,0.4)'}}>
      <div style={{fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 28, letterSpacing: 5, color: C.gold, marginBottom: 22}}>УАҚЫТ ШКАЛАСЫ</div>
      <div style={{position: 'relative'}}>
        <div style={{position: 'absolute', left: 13, top: 12, width: 4, height: `${line * 88}%`, background: C.gold, borderRadius: 2}} />
        {items.map((it, i) => {
          const o = lerp(f, [0, 70, 120][i], [0, 70, 120][i] + 14, 0, 1);
          return (
            <div key={i} style={{display: 'flex', gap: 26, marginBottom: 26, opacity: o, transform: `translateX(${(1 - o) * 30}px)`}}>
              <div style={{width: 30, height: 30, borderRadius: 15, background: C.gold, flexShrink: 0, marginTop: 8, boxShadow: '0 0 18px #F2C14E'}} />
              <div>
                <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 54, color: C.white}}>{it.y}</div>
                <div style={{fontFamily: FONT_BODY, fontWeight: 500, fontSize: 30, color: 'rgba(255,255,255,0.9)', lineHeight: 1.3}}>{it.t}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 9. Peru / Nazca ---------------- */
const globeToPeru = (f: number): GlobeView => {
  const t = lerp(f, 0, 92, 0, 1, Easing.bezier(0.5, 0, 0.3, 1));
  const out = Math.sin(t * Math.PI);
  return {lat: 48 + (-14.7 - 48) * t, lon: 66 + (-75.1 - 66 - 0) * t, dist: 1.6 + 2.6 * out - 0.25 * t, kaz: 1 - t, kost: 0, per: lerp(f, 55, 75, 0, 1), ica: lerp(f, 72, 90, 0, 1)};
};

const SceneNazca: React.FC = () => {
  const f = useCurrentFrame(); // 0..330
  const n = site('nazca');
  const W = lerp(f, 88, 175, 7600, 4200);
  return (
    <AbsoluteFill>
      <Fade from={0} to={104} inDur={8}><Globe view={globeToPeru} /></Fade>
      <Fade from={88} to={216} inDur={14}>
        <AbsoluteFill style={{overflow: 'hidden', background: '#222'}}>
          <Img src={staticFile('photos/nazca_sat.jpg')} style={{position: 'absolute', left: -420, top: 0, width: 1920, height: 1920, transform: `scale(${lerp(f, 88, 216, 1.0, 1.18, (t) => t)})`, transformOrigin: '62% 58%'}} />
        </AbsoluteFill>
        <Scrims />
        <Tag text="ШЫНАЙЫ СПУТНИКТІК СУРЕТ" sub="Наска үстірті, Перу · ұзын сызықтар мен трапециялар" kind="real" />
        {[
          {src: 'photos/nazca_hummingbird.jpg', title: 'КОЛИБРИ'},
          {src: 'photos/nazca_spider.jpg', title: 'ӨРМЕКШІ'},
          {src: 'photos/nazca_monkey.jpg', title: 'МАЙМЫЛ'},
        ].map((c, i) => (
          <PhotoCard key={c.src} src={c.src} title={c.title} credit="Әуеден түсірілген фото" start={112 + i * 12} end={216} x={64 + i * 286} y={680} w={262} h={262} zoom={1.1} />
        ))}
      </Fade>
      <Heading kicker="ОҢТҮСТІК АМЕРИКА · ИКА ӨҢІРІ" title="ПЕРУ — НАСКА СЫЗЫҚТАРЫ" start={30} end={214} y={345} size={60} />
      <Fade from={204} to={331} inDur={14} outDur={1}><Compare f={f - 204} /></Fade>
    </AbsoluteFill>
  );
};

const Compare: React.FC<{f: number}> = ({f}) => {
  const up = lerp(f, 10, 50, 0, 1);
  const dig = lerp(f, 40, 85, 0, 1);
  const Panel: React.FC<{top: number; title: string; color: string; bullets: string[]; children: React.ReactNode; delay: number}> = ({top, title, color, bullets, children, delay}) => {
    const o = lerp(f, delay, delay + 14, 0, 1);
    return (
      <div style={{position: 'absolute', left: 40, right: 40, top, height: 520, borderRadius: 24, background: 'rgba(8,14,26,0.86)', border: `2px solid ${color}55`, opacity: o, transform: `translateY(${(1 - o) * 30}px)`, overflow: 'hidden'}}>
        <div style={{padding: '26px 32px 0'}}>
          <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 46, color}}>{title}</div>
          {bullets.map((b, i) => <div key={i} style={{fontFamily: FONT_BODY, fontWeight: 700, fontSize: 30, color: C.white, marginTop: 6}}>• {b}</div>)}
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 210}}>{children}</div>
      </div>
    );
  };
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#0b1424,#1a140c)'}}>
      <Panel top={210} title="ҚАЗАҚСТАН — ТОРҒАЙ" color={C.gold} delay={0} bullets={['Дала', 'Топырақ үйінділері', 'Шаршы, айқыш, шеңбер', '2 нысан ≈ 2800 жыл (OSL)']}>
        <svg width={1000} height={210}>
          <rect x={0} y={120} width={1000} height={90} fill="#6b5034" />
          <rect x={0} y={112} width={1000} height={10} fill="#8b8a52" />
          {[220, 500, 780].map((x, i) => (
            <path key={i} d={`M${x - 110},116 Q${x},${116 - 120 * up} ${x + 110},116 Z`} fill="#8a6a45" stroke="#c9a46c" strokeWidth={2} />
          ))}
          <text x={500} y={30} fill="#fff" fontFamily="Montserrat" fontWeight={800} fontSize={26} textAnchor="middle">ҚИМА: топырақ үйіледі ↑</text>
        </svg>
      </Panel>
      <Panel top={750} title="ПЕРУ — НАСКА" color={C.blue} delay={14} bullets={['Шөл', 'Үстіңгі қабатты аршу', 'Құстар, жануарлар, сызықтар', 'б.з.д. 500 – б.з. 500 жж. (UNESCO)']}>
        <svg width={1000} height={210}>
          <rect x={0} y={120} width={1000} height={90} fill="#e2c79a" />
          <rect x={0} y={104} width={1000} height={18} fill="#6e3a26" />
          <rect x={500 - 160 * dig} y={102} width={320 * dig} height={21} fill="#e2c79a" />
          {Array.from({length: 40}, (_, i) => {
            const x = (i * 97) % 1000;
            const inside = Math.abs(x - 500) < 160 * dig;
            return <circle key={i} cx={inside ? (x < 500 ? 500 - 175 * dig - (i % 5) * 6 : 500 + 175 * dig + (i % 5) * 6) : x} cy={inside ? 98 - (i % 3) * 5 : 108} r={6} fill="#4e2a1c" />;
          })}
          <text x={500} y={40} fill="#fff" fontFamily="Montserrat" fontWeight={800} fontSize={26} textAnchor="middle">ҚИМА: қара тастар алынып, ашық қабат ашылады ↓</text>
        </svg>
      </Panel>
      <div style={{position: 'absolute', left: 64, right: 170, top: 1282, fontFamily: FONT_BODY, fontWeight: 500, fontSize: 22, color: 'rgba(255,255,255,0.7)', opacity: lerp(f, 40, 55, 0, 1)}}>
        Екі ескерткіштің арасында тарихи байланыс дәлелденбеген · сызбалар шартты
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 10. Finale ---------------- */
const SceneFinale: React.FC = () => {
  const f = useCurrentFrame(); // 0..365
  const u = site('ushtogay');
  const rise = lerp(f, 150, 330, 0, 1, Easing.bezier(0.5, 0, 0.35, 1));
  const cam = {tx: 0, tz: 0, ty: 0, dist: lerp(rise, 0, 1, 470, 4800), tilt: lerp(rise, 0, 1, 79, 5), az: lerp(f, 0, 365, 52, 92, (x) => x)};
  const sunAz = 246, sunEl = lerp(f, 0, 240, 7, 2.2);
  const qs = ['Астрономиялық бақылау ма?', 'Ғұрыптық орын ба?', 'Ежелгі бағдарлау жүйесі ме?'];
  const glow = lerp(f, 200, 230, 0, 1) * lerp(f, 280, 310, 1, 0);
  return (
    <AbsoluteFill>
      <Site3D cam={cam} placed={[{key: 'ushtogay', x: 0, z: 0, grow: 1}]} grounds={[cropGround('ushtogay'), regionGround(u.lat, u.lon)]}
        sunAz={sunAz} sunEl={sunEl} groundTint="#ffc898" exag={3}
        sky="linear-gradient(180deg,#1c2850 0%,#7b5a78 30%,#e9915a 48%,#f6c27a 56%)" fog={['#d99a6a', 1200, 26000]}
        overlay={(camera) => {
          // sun disc + approximate sun path (illustrative)
          const sd = new THREE.Vector3(Math.sin(sunAz * Math.PI / 180), Math.sin(sunEl * Math.PI / 180), Math.cos(sunAz * Math.PI / 180)).multiplyScalar(60000);
          const sp = project(camera, sd.x, sd.y, sd.z);
          const arc = Array.from({length: 40}, (_, i) => {
            const el = 34 - (i / 39) * 36, a = sunAz - (el - sunEl) * 0.45;
            const v = new THREE.Vector3(Math.sin(a * Math.PI / 180) * Math.cos(el * Math.PI / 180), Math.sin(el * Math.PI / 180), Math.cos(a * Math.PI / 180) * Math.cos(el * Math.PI / 180)).multiplyScalar(60000);
            return project(camera, v.x, v.y, v.z);
          }).filter((p) => p.vis);
          const po = lerp(f, 20, 50, 0, 0.7) * lerp(f, 150, 175, 1, 0);
          const h = 143.5, P = (x: number, z: number) => project(camera, x, 8, z);
          const c = [P(-h, -h), P(h, -h), P(h, h), P(-h, h)];
          return (
            <>
              {sp.vis && <div style={{position: 'absolute', left: sp.x - 90, top: sp.y - 90, width: 180, height: 180, borderRadius: 90, background: 'radial-gradient(circle,#fff6d8 0%,#ffd27a 25%,rgba(255,170,80,0.0) 70%)', opacity: 1 - rise}} />}
              <svg width={1080} height={1920} style={{position: 'absolute'}}>
                <polyline points={arc.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#FFE39A" strokeWidth={3} strokeDasharray="10 10" opacity={po} />
                <g opacity={glow} style={{filter: 'drop-shadow(0 0 10px #F2C14E)'}}>
                  <polygon points={c.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={C.gold} strokeWidth={4} />
                  <line x1={c[0].x} y1={c[0].y} x2={c[2].x} y2={c[2].y} stroke={C.gold} strokeWidth={4} />
                  <line x1={c[1].x} y1={c[1].y} x2={c[3].x} y2={c[3].y} stroke={C.gold} strokeWidth={4} />
                </g>
              </svg>
              {po > 0.01 && <div style={{position: 'absolute', left: SAFE.left, top: 1220, opacity: po, fontFamily: FONT_BODY, fontWeight: 500, fontSize: 23, color: '#FFE9B0', textShadow: '0 2px 8px #000'}}>- - - күн жолының шартты сызбасы</div>}
            </>
          );
        }} />
      <Fade from={0} to={175} inDur={12}>
        <Tag text="ҒЫЛЫМИ БОЛЖАМДАР" sub="Нақты қызметі әлі анықталмаған" kind="info" />
        <div style={{position: 'absolute', left: SAFE.left, top: 360}}>
          {qs.map((q, i) => {
            const o = lerp(f, 20 + i * 38, 34 + i * 38, 0, 1);
            return <div key={i} style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 54, color: i === 0 ? C.gold : C.white, opacity: o, transform: `translateX(${(1 - o) * -40}px)`, marginBottom: 22, textShadow: '0 3px 16px rgba(0,0,0,0.9)'}}>{q}</div>;
          })}
        </div>
      </Fade>
      <Fade from={250} to={366} inDur={18} outDur={1}>
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,0.55) 100%)'}} />
        <div style={{position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: 780}}>
          <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 84, color: C.white, lineHeight: 1, textShadow: '0 4px 24px #000'}}>ТОРҒАЙ ГЕОГЛИФТЕРІ</div>
          <div style={{fontFamily: FONT_HEAD, fontWeight: 900, fontSize: 64, color: C.gold, marginTop: 20, opacity: lerp(f, 268, 282, 0, 1), textShadow: '0 3px 16px #000'}}>127 НЫСАН</div>
          <div style={{fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 42, color: C.white, marginTop: 14, lineHeight: 1.15, opacity: lerp(f, 285, 300, 0, 1), textShadow: '0 3px 16px #000'}}>ҰЛЫ ДАЛАНЫҢ<br />ӘЛІ АШЫЛМАҒАН ҚҰПИЯСЫ</div>
        </div>
        <div style={{position: 'absolute', left: SAFE.left, top: 1440, fontFamily: FONT_BODY, fontWeight: 500, fontSize: 20, color: 'rgba(255,255,255,0.7)', opacity: lerp(f, 300, 315, 0, 1)}}>
          Спутниктік суреттер: Copernicus Sentinel-2 (ESA) · Дауыс: ISSAI KazakhTTS
        </div>
      </Fade>
    </AbsoluteFill>
  );
};

/* ---------------- master timeline ---------------- */
export const Main: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Sequence from={0} durationInFrames={330}><SceneIntro /></Sequence>
    <Sequence from={322} durationInFrames={135}><Fade from={0} to={135} inDur={10} outDur={1}><MapKZ start={0} /></Fade></Sequence>
    <Sequence from={452} durationInFrames={381}><SceneUshtogay /></Sequence>
    <Sequence from={829} durationInFrames={186}>
      <SceneGlyph k="triradial" glyph="triradial" len={186} satLen={60} w={300} wEnd={210} title="ҮШ СӘУЛЕЛІ ТАҢБА" kicker="№2 · ТОРҒАЙ"
        stats={<><Stat value={94} prefix="≈" unit="м" label="диаметрі" start={80} y={300} /><Stat value={3} unit="" label="бір бағытқа иілген сәуле" start={110} y={460} size={70} /></>} />
    </Sequence>
    <Sequence from={1012} durationInFrames={150}>
      <SceneGlyph k="ashutasty" glyph="bigcross" dx={497} len={150} satLen={50} w={900} wEnd={700} title="ҮЛКЕН АШУТАС АЙҚЫШЫ" kicker="№3 · АРҚАЛЫҚ МАҢЫ"
        stats={<><Stat value={436} unit="м" label="ең үлкен ұзындығы" start={58} y={300} /><Stat value={41} label="топырақ үйіндісі" start={82} y={460} size={70} /></>} />
    </Sequence>
    <Sequence from={1160} durationInFrames={118}>
      <SceneGlyph k="ashutasty" glyph="smallcross" dx={-503} len={118} satLen={40} w={260} wEnd={1300} camTarget={[500, 0]} tiltEnd={35}
        extraPlaced={[{key: 'bigcross', x: 1000, z: 0, grow: 1}]} title="КІШІ АШУТАС АЙҚЫШЫ" kicker="№4 · ҮЛКЕН АЙҚЫШТАН ≈1 КМ БАТЫСТА"
        stats={<><Stat value={94} unit="м" label="ұзындығы" start={46} y={300} /><Stat value={17} label="топырақ үйіндісі" start={64} y={460} size={70} /></>} />
    </Sequence>
    <Sequence from={1276} durationInFrames={126}>
      <SceneGlyph k="ring" glyph="ring" len={126} satLen={45} w={480} wEnd={380} title="БЕСТАМ ШЕҢБЕРІ" kicker="№5 · ТОРҒАЙ (АШУТАС) ШЕҢБЕРІ"
        stats={<><Stat value={170} unit="м" label="диаметрі" start={50} y={300} /><Stat value={25} label="топырақ үйіндісі" start={70} y={460} size={70} /></>} />
    </Sequence>
    <Sequence from={1400} durationInFrames={72}><Fade from={0} to={72} inDur={10} outDur={10}><SceneCompare /></Fade></Sequence>
    <Sequence from={1462} durationInFrames={560}><Fade from={0} to={560} inDur={12} outDur={1}><SceneRecon /></Fade></Sequence>
    <Sequence from={2020} durationInFrames={330}><SceneNazca /></Sequence>
    <Sequence from={2335} durationInFrames={365}><Fade from={0} to={366} inDur={15} outDur={1}><SceneFinale /></Fade></Sequence>
    <Subtitles />

  </AbsoluteFill>
);
