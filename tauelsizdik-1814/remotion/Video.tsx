import React, {useMemo} from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing,
} from 'remotion';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/700.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import '@fontsource/pt-serif/400.css';
import '@fontsource/pt-serif/700.css';
import {geoOrthographic, geoPath, geoMercator, geoConicConformal, geoNaturalEarth1, geoInterpolate, geoGraticule10} from 'd3-geo';
import {feature} from 'topojson-client';
import world from 'world-atlas/countries-50m.json';
import {FPS, LEAD, SCENES, Scene, sceneById, wt} from './timeline';

// ---------- palette (style C: newspaper collage)
const PAPER = '#ece4d3', INK = '#141210', RED = '#e01b1b', MUTED = '#5d554a', YEL = '#ffd84a';
const GREEN = '#16a06a', OCHRE = '#c9a23a', GREY = '#8c857a', LIGHT = '#d6ccb8';
const HEAD = "'Oswald', sans-serif", BODY = "'Rubik', sans-serif";
const f = (p: string) => staticFile('1814/' + p);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);
const io = (t: number, a: number, b: number, from = 0, to = 1) => interpolate(t, [a, b], [from, to], {...clamp, easing: ease});

const COUNTRIES: any[] = (feature(world as any, (world as any).objects.countries) as any).features;
const byId = (id: number) => COUNTRIES.find((c) => +c.id === id);

// ---------- common pieces
const useT = () => useCurrentFrame() / FPS; // local seconds inside a Sequence

const Grain: React.FC = () => {
  const fr = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: 0.55, pointerEvents: 'none'}}>
      <filter id="gr"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={fr % 12} stitchTiles="stitch" />
        <feColorMatrix values="0 0 0 0 0.45 0 0 0 0 0.4 0 0 0 0 0.32 0 0 0 0.22 0" /></filter>
      <rect width="100%" height="100%" filter="url(#gr)" />
    </svg>
  );
};

const Paper: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(120% 80% at 50% 35%, #f3ecdd 0%, ${PAPER} 55%, #d8ccb3 100%)`}}>
    {/* faint newsprint columns */}
    <svg width={1080} height={1920} style={{position: 'absolute', opacity: 0.06}}>
      {[...Array(60)].map((_, i) => <rect key={i} x={80 + (i % 3) * 320} y={280 + Math.floor(i / 3) * 62} width={280 - ((i * 37) % 90)} height={10} fill={INK} />)}
    </svg>
  </AbsoluteFill>
);

const Logo: React.FC = () => (
  <div style={{position: 'absolute', top: 54, left: 540 - 270, width: 540, height: 176, background: INK, borderRadius: 18,
    boxShadow: '0 10px 30px rgba(0,0,0,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <Img src={f('logo.png')} style={{width: 500}} />
  </div>
);

const Tag: React.FC<{children: React.ReactNode; x?: number; y?: number; dark?: boolean}> = ({children, x = 80, y = 280, dark}) => (
  <div style={{position: 'absolute', left: x, top: y, font: `500 24px ${BODY}`, letterSpacing: 3, padding: '8px 16px', textTransform: 'uppercase',
    border: `2px solid ${RED}`, color: dark ? '#fff' : RED, background: dark ? RED : '#f7f2e6'}}>{children}</div>
);

const Title: React.FC<{a: string; b?: string; t: number; y?: number; size?: number}> = ({a, b, t, y = 330, size = 84}) => {
  const p = io(t, 0.1, 0.8);
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: y, opacity: p, transform: `translateY(${(1 - p) * 30}px)`}}>
      <div style={{display: 'inline-block', background: '#f7f2e6', padding: '10px 22px 14px', boxShadow: '0 8px 20px rgba(0,0,0,.12)'}}>
        <div style={{font: `700 ${size}px/1.02 ${HEAD}`, color: INK, textTransform: 'uppercase'}}>{a}</div>
        {b && <div style={{font: `700 ${size}px/1.02 ${HEAD}`, color: RED, textTransform: 'uppercase'}}>{b}</div>}
      </div>
    </div>
  );
};

const Src: React.FC<{children: React.ReactNode; y?: number}> = ({children, y = 1282}) => (
  <div style={{position: 'absolute', left: 80, right: 160, top: y, font: `400 23px ${BODY}`, color: MUTED}}>{children}</div>
);

// photo card with tape; children = media
const Card: React.FC<{x: number; y: number; w: number; h: number; rot?: number; t: number; delay?: number; label?: string; children: React.ReactNode; z?: number}> =
  ({x, y, w, h, rot = 0, t, delay = 0, label, children, z = 1}) => {
    const {fps} = useVideoConfig();
    const s = spring({frame: (t - delay) * fps, fps, config: {damping: 16, mass: 0.8}});
    return (
      <div style={{position: 'absolute', left: x, top: y, width: w, height: h, zIndex: z, opacity: Math.min(1, s * 1.5),
        transform: `translateY(${(1 - s) * 80}px) rotate(${rot + (1 - s) * 6}deg) scale(${0.9 + 0.1 * s})`,
        background: '#fbf8f1', padding: 14, paddingBottom: label ? 56 : 14, boxShadow: '0 30px 50px rgba(0,0,0,.35), 0 2px 0 rgba(0,0,0,.08)'}}>
        <div style={{width: '100%', height: '100%', overflow: 'hidden', position: 'relative', background: '#222'}}>{children}</div>
        {label && <div style={{position: 'absolute', left: 18, right: 18, bottom: 12, font: `500 24px ${BODY}`, color: INK, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{label}</div>}
        <div style={{position: 'absolute', top: -18, left: '50%', marginLeft: -70, width: 140, height: 36, background: 'rgba(235,225,190,.75)', transform: 'rotate(-3deg)', boxShadow: '0 1px 3px rgba(0,0,0,.15)'}} />
      </div>
    );
  };

// 3D clip that stretches over the scene
const Clip3D: React.FC<{src: string; dur: number; sepia?: boolean}> = ({src, dur, sepia}) => (
  <OffthreadVideo src={f('p3d/' + src)} muted playbackRate={Math.min(1, 6 / Math.max(dur, 0.1))}
    style={{width: '100%', height: '100%', objectFit: 'cover', filter: sepia ? 'sepia(.35) contrast(1.05)' : 'grayscale(1) contrast(1.08)'}} />
);
const Photo: React.FC<{src: string; sepia?: boolean; pos?: string}> = ({src, sepia, pos = 'center'}) => (
  <Img src={f(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, filter: sepia ? 'sepia(.35)' : 'grayscale(1) contrast(1.05)'}} />
);
const Badge3D: React.FC = () => (
  <div style={{position: 'absolute', right: 10, top: 10, font: `700 18px ${BODY}`, letterSpacing: 2, color: '#fff', background: RED, padding: '5px 10px'}}>3D</div>
);

// ---------- CLOCK (user photo, original hands removed, new hands drawn)
const PIV = {x: 749, y: 507}, OFF = 8;
const Clock: React.FC<{hours: number; t: number; zoom?: number}> = ({hours, t, zoom = 0}) => {
  const k = 1.6;
  const m = (hours % 1) * 60;
  const ha = (hours % 12) * 30 + OFF, ma = m * 6 + OFF;
  const sc = 1 + 0.06 * Math.min(t / 8, 1) + zoom;
  return (
    <div style={{position: 'absolute', left: 0, top: 270, width: 1080, height: 990, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 540 - PIV.x * k, top: 495 - PIV.y * k, width: 1290 * k, height: 860 * k,
        transform: `scale(${sc})`, transformOrigin: `${PIV.x * k}px ${PIV.y * k}px`}}>
        <Img src={f('clock_clean.jpg')} style={{width: '100%', height: '100%'}} />
        <svg viewBox="0 0 1290 860" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
          <g transform="translate(5 7)" fill="rgba(0,0,0,.38)">
            <g transform={`rotate(${ha} ${PIV.x} ${PIV.y})`}>
              <path d={`M${PIV.x - 5},${PIV.y + 22} L${PIV.x - 4},${PIV.y - 80} L${PIV.x - 14},${PIV.y - 92} L${PIV.x},${PIV.y - 118} L${PIV.x + 14},${PIV.y - 92} L${PIV.x + 4},${PIV.y - 80} L${PIV.x + 5},${PIV.y + 22}Z`} />
            </g>
            <g transform={`rotate(${ma} ${PIV.x} ${PIV.y})`}>
              <path d={`M${PIV.x - 4},${PIV.y + 70} L${PIV.x - 3},${PIV.y - 140} L${PIV.x - 10},${PIV.y - 140} L${PIV.x},${PIV.y - 166} L${PIV.x + 10},${PIV.y - 140} L${PIV.x + 3},${PIV.y - 140} L${PIV.x + 4},${PIV.y + 70}Z`} />
              <circle cx={PIV.x} cy={PIV.y + 66} r={10} />
            </g>
            <circle cx={PIV.x} cy={PIV.y} r={13} />
          </g>
          <g fill="#17120c">
            <g transform={`rotate(${ha} ${PIV.x} ${PIV.y})`}>
              <path d={`M${PIV.x - 5},${PIV.y + 22} L${PIV.x - 4},${PIV.y - 80} L${PIV.x - 14},${PIV.y - 92} L${PIV.x},${PIV.y - 118} L${PIV.x + 14},${PIV.y - 92} L${PIV.x + 4},${PIV.y - 80} L${PIV.x + 5},${PIV.y + 22}Z`} />
            </g>
            <g transform={`rotate(${ma} ${PIV.x} ${PIV.y})`}>
              <path d={`M${PIV.x - 4},${PIV.y + 70} L${PIV.x - 3},${PIV.y - 140} L${PIV.x - 10},${PIV.y - 140} L${PIV.x},${PIV.y - 166} L${PIV.x + 10},${PIV.y - 140} L${PIV.x + 3},${PIV.y - 140} L${PIV.x + 4},${PIV.y + 70}Z`} />
              <circle cx={PIV.x} cy={PIV.y + 66} r={10} />
            </g>
            <circle cx={PIV.x} cy={PIV.y} r={13} />
          </g>
          <circle cx={PIV.x} cy={PIV.y} r={5} fill="#8a6d3b" />
        </svg>
      </div>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(70% 70% at 50% 50%, transparent 55%, rgba(20,18,16,.55) 100%)'}} />
    </div>
  );
};

// ---------- SCENE: call (20:00 phone call Almaty -> Munich)
const CallMap: React.FC<{t: number}> = ({t}) => {
  const proj = useMemo(() => geoMercator().center([44, 50]).scale(1150).translate([460, 330]), []);
  const path = geoPath(proj);
  const alm: [number, number] = [76.95, 43.25], muc: [number, number] = [11.58, 48.14];
  const A = proj(alm)!, M = proj(muc)!;
  const p = io(t, 0.6, 2.4);
  const it = geoInterpolate(alm, muc);
  const pts = [...Array(41)].map((_, i) => {const q = proj(it(i / 40))!; return [q[0], q[1] - Math.sin(Math.PI * i / 40) * 120];});
  const n = Math.round(p * 40);
  const d = pts.slice(0, n + 1).map((q, i) => `${i ? 'L' : 'M'}${q[0]},${q[1]}`).join('');
  return (
    <svg width={920} height={660} style={{position: 'absolute', left: 80, top: 0}}>
      <rect width={920} height={660} fill="#ddd3bf" />
      {COUNTRIES.map((c) => <path key={c.id + c.properties.name} d={path(c) || ''} fill={+c.id === 398 ? RED : +c.id === 276 ? INK : '#c4b79c'} fillOpacity={+c.id === 398 ? 0.85 : +c.id === 276 ? 0.7 : 1} stroke={PAPER} strokeWidth={1} />)}
      <path d={d} fill="none" stroke={INK} strokeWidth={6} strokeDasharray="16 10" strokeDashoffset={-t * 60} />
      {[0, 1, 2].map((i) => {const r = ((t * 1.4 + i / 3) % 1); return <circle key={i} cx={A[0]} cy={A[1]} r={10 + r * 70} fill="none" stroke={RED} strokeWidth={4} opacity={(1 - r) * (t > 0.5 ? 1 : 0)} />;})}
      <circle cx={A[0]} cy={A[1]} r={13} fill="#fff" stroke={RED} strokeWidth={6} />
      <circle cx={M[0]} cy={M[1]} r={13} fill="#fff" stroke={INK} strokeWidth={6} opacity={io(t, 2.2, 2.6)} />
      <text x={A[0] - 20} y={A[1] + 58} textAnchor="middle" fontFamily="Oswald" fontWeight={700} fontSize={40} fill={INK}>АЛМАТЫ</text>
      <text x={M[0] + 20} y={M[1] + 58} textAnchor="middle" fontFamily="Oswald" fontWeight={700} fontSize={40} fill={INK} opacity={io(t, 2.2, 2.6)}>МЮНХЕН</text>
    </svg>
  );
};
const NameCard: React.FC<{name: string; role: string; city: string; t: number; d: number; red?: boolean; x: number; y: number}> = ({name, role, city, t, d, red, x, y}) => {
  const p = io(t, d, d + 0.6);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 420, opacity: p, transform: `translateY(${(1 - p) * 40}px)`,
      background: red ? RED : INK, color: '#fff', padding: '20px 24px', boxShadow: '0 20px 40px rgba(0,0,0,.3)'}}>
      <div style={{font: `500 22px ${BODY}`, letterSpacing: 3, opacity: 0.8, textTransform: 'uppercase'}}>{city}</div>
      <div style={{font: `700 46px/1.05 ${HEAD}`, textTransform: 'uppercase', marginTop: 6}}>{name}</div>
      <div style={{font: `400 25px/1.25 ${BODY}`, marginTop: 8}}>{role}</div>
    </div>
  );
};
const SCall: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  const tName = wt('call', 'журналист') - 0.3;
  const hours = 19 + 57 / 60 + io(t, 0.3, 3.2, 0, 3 / 60);
  const out = io(t, tName - 0.6, tName);
  return (
    <>
      <div style={{opacity: 1 - out}}>
        <Clock hours={hours} t={t} />
        <div style={{position: 'absolute', left: 80, top: 940, opacity: io(t, 0.5, 1.2)}}>
          <div style={{display: 'inline-block', background: INK, color: '#fff', padding: '10px 20px', font: `500 30px ${BODY}`, letterSpacing: 4}}>16 ЖЕЛТОҚСАН 1991</div>
          <div style={{font: `700 190px/0.95 ${HEAD}`, color: RED, textShadow: '0 6px 0 rgba(0,0,0,.15)'}}>20:00</div>
          <div style={{font: `500 30px ${BODY}`, color: INK, letterSpacing: 2}}>Алматы уақыты</div>
        </div>
      </div>
      <div style={{position: 'absolute', left: 0, top: 290, width: 1080, height: 660, opacity: out}}>
        <CallMap t={t - tName + 0.6} />
      </div>
      {t > tName - 0.6 && <>
        <NameCard name="Қиял Сабдалин" role="журналист, телефон соғады" city="Алматы" t={t} d={tName} red x={80} y={980} />
        <NameCard name="Хасен Оралтай" role="Азаттық радиосының директоры" city="Мюнхен" t={t} d={wt('call', 'хасен')} x={520} y={1100} />
        <div style={{position: 'absolute', left: 80, right: 160, top: 1250, opacity: io(t, wt('call', 'қазақстанның'), wt('call', 'қазақстанның') + 0.5)}}>
          <span style={{background: YEL, color: INK, font: `700 40px ${HEAD}`, padding: '6px 16px', textTransform: 'uppercase'}}>«Қазақстан тәуелсіздік алды!»</span>
        </div>
      </>}
      <Tag y={280} dark>Телефон қоңырауы · 20:00</Tag>
    </>
  );
};

// ---------- SCENE: hook (back to 18:14)
const SHook: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  const hours = 20 - io(t, 0.2, 3.0, 0, 1 + 46 / 60);
  const stamp = io(t, wt('hook', 'сағат') , wt('hook', 'сағат') + 0.35);
  return (
    <>
      <Clock hours={hours} t={t + 8} zoom={io(t, 0, 3) * 0.08} />
      <div style={{position: 'absolute', left: 80, top: 930}}>
        <div style={{display: 'inline-block', background: INK, color: '#fff', padding: '10px 20px', font: `500 30px ${BODY}`, letterSpacing: 4}}>ЕКІ САҒАТҚА ЖУЫҚ БҰРЫН</div>
        <div style={{font: `700 190px/0.95 ${HEAD}`, color: RED, transform: `scale(${1.6 - 0.6 * stamp}) rotate(${-4 * stamp}deg)`, transformOrigin: 'left center', opacity: stamp}}>18:14</div>
        <div style={{display: 'inline-block', font: `700 40px ${HEAD}`, color: '#fff', background: INK, padding: '6px 16px', marginTop: 8, textTransform: 'uppercase', opacity: stamp}}>Тәуелсіздік туралы заң қабылданды</div>
      </div>
      <Src y={1262}>* 18:14 уақыты — куәгерлер естелігі бойынша</Src>
    </>
  );
};

// ---------- photo scenes
const SAlmaty: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  return (
    <>
      <Title a="Алматы" b="16 желтоқсан 1991" t={t} size={76} y={290} />
      <Card x={70} y={530} w={860} h={500} rot={-1.5} t={t} delay={0.2}><Clip3D src="press.mp4" dur={s.dur} /><Badge3D /></Card>
      <Card x={560} y={950} w={370} h={260} rot={4} t={t} delay={1.4} label="Түпнұсқа фото" z={2}><Photo src="press.jpg" /></Card>
      <Card x={110} y={1010} w={380} h={230} rot={-3} t={t} delay={wt('almaty', 'журналистер') - 0.2} label="Архив фото" z={2}><Clip3D src="cameraman.mp4" dur={s.dur} sepia /></Card>
      <Src>Архив фото · 3D параллакс</Src>
    </>
  );
};

const USSR_IDS = [440, 268, 233, 428, 804, 112, 498, 417, 860, 762, 51, 31, 795, 643, 398];
const SUssr: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  const feats = USSR_IDS.map(byId);
  const proj = useMemo(() => geoConicConformal().rotate([-75, 0]).parallels([40, 68]).fitExtent([[40, 20], [880, 560]], {type: 'FeatureCollection', features: feats} as any), []);
  const path = geoPath(proj);
  const t0 = wt('ussr', 'одақтас'), t1 = wt('ussr', 'қазақстан');
  return (
    <>
      <Title a="КСРО ыдырауы" b="1991" t={t} size={76} y={290} />
      <svg width={920} height={600} style={{position: 'absolute', left: 80, top: 520}}>
        {COUNTRIES.map((c) => <path key={c.id + c.properties.name} d={path(c) || ''} fill="#d8ccb3" stroke={PAPER} strokeWidth={1} />)}
        {feats.map((c, i) => {
          const on = c && +c.id === 398 ? io(t, t1, t1 + 0.5) : io(t, t0 + i * 0.28, t0 + i * 0.28 + 0.4);
          const isKz = +c.id === 398;
          return <path key={c.id} d={path(c) || ''} fill={isKz ? RED : INK} fillOpacity={isKz ? on : 0.15 + on * 0.55} stroke={PAPER} strokeWidth={1.5} />;
        })}
        {(() => {const p = proj([67, 48])!; const o = io(t, t1 + 0.3, t1 + 0.8); return <g opacity={o}>
          <rect x={p[0] - 150} y={p[1] - 150} width={300} height={56} fill={INK} />
          <text x={p[0]} y={p[1] - 110} textAnchor="middle" fontFamily="Oswald" fontWeight={700} fontSize={34} fill="#fff">СОҢҒЫ · 16.12.1991</text></g>;})()}
      </svg>
      <Card x={530} y={1010} w={400} h={230} rot={2} t={t} delay={0.8} z={2}><Clip3D src="congress.mp4" dur={s.dur} /><Badge3D /></Card>
      <div style={{position: 'absolute', left: 80, top: 1080, width: 400, font: `400 24px/1.3 ${BODY}`, color: MUTED, opacity: io(t, 1.2, 1.8)}}>КСРО халық депутаттарының съезі, Мәскеу, 1991. Архив фото</div>
    </>
  );
};

const SCouncil: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  return (
    <>
      <Title a="Жоғарғы Кеңес" b="Заң жобасы" t={t} size={76} y={290} />
      <Card x={70} y={530} w={860} h={560} rot={1.2} t={t} delay={0.2}><Clip3D src="interview.mp4" dur={s.dur} /><Badge3D /></Card>
      <Card x={600} y={1010} w={330} h={220} rot={-4} t={t} delay={1.6} label="Түпнұсқа фото" z={2}><Photo src="interview.jpg" /></Card>
      <Card x={110} y={1050} w={360} h={200} rot={3} t={t} delay={wt('council', 'депутаттар') - 0.2} z={2}><Clip3D src="oath.mp4" dur={s.dur} /><Badge3D /></Card>
      <Src y={1290}>Архив фото · 3D параллакс</Src>
    </>
  );
};

// ---------- SCENE: vote (button press + hemicycle)
const seatsCache = (() => {
  const total = 360, rows = 10, r0 = 170, r1 = 430;
  const radii = [...Array(rows)].map((_, i) => r0 + (r1 - r0) * i / (rows - 1));
  const sum = radii.reduce((a, b) => a + b, 0);
  const counts = radii.map((r) => Math.round(total * r / sum));
  counts[rows - 1] += total - counts.reduce((a, b) => a + b, 0);
  const pts: {a: number; x: number; y: number}[] = [];
  radii.forEach((r, i) => {for (let k = 0; k < counts[i]; k++) {const a = Math.PI * (1 - k / (counts[i] - 1)); pts.push({a, x: r * Math.cos(a), y: -r * Math.sin(a)});}});
  pts.sort((p, q) => q.a - p.a);
  return pts;
})();

const Console: React.FC<{t: number}> = ({t}) => {
  // finger comes down, presses green button at tp
  const tp = 1.6;
  const down = io(t, 0.4, tp, 0, 1) - io(t, tp + 0.5, tp + 1.2, 0, 0.6);
  const pressed = t > tp - 0.05 && t < tp + 0.55 ? 1 : 0;
  const lit = io(t, tp - 0.05, tp + 0.1);
  const btn = (label: string, col: string, on: number, isPress = false) => (
    <div style={{width: 210, textAlign: 'center'}}>
      <div style={{width: 170, height: 170, margin: '0 auto', borderRadius: 18, background: 'linear-gradient(#4a4a48,#1d1d1c)', padding: 14,
        boxShadow: 'inset 0 4px 10px rgba(0,0,0,.8), 0 2px 0 rgba(255,255,255,.15)'}}>
        <div style={{width: '100%', height: '100%', borderRadius: 12,
          background: on ? `radial-gradient(circle at 50% 40%, #b8ffd9, ${col} 60%)` : `linear-gradient(160deg, ${col}cc, ${col}66)`,
          transform: isPress && pressed ? 'translateY(8px) scale(.97)' : 'none',
          boxShadow: on ? `0 0 60px 18px ${col}, inset 0 -6px 0 rgba(0,0,0,.25)` : 'inset 0 -10px 0 rgba(0,0,0,.35), 0 8px 0 #0b0b0b'}} />
      </div>
      <div style={{font: `700 34px ${HEAD}`, color: '#e9e2cf', marginTop: 22, letterSpacing: 2}}>{label}</div>
    </div>
  );
  return (
    <div style={{position: 'absolute', left: 0, top: 260, width: 1080, height: 1020, overflow: 'hidden', background: '#2a1a10'}}>
      {/* wooden desk */}
      <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(97deg, #5b3419 0 18px, #4d2c14 18px 31px, #63391b 31px 44px)', filter: 'blur(.6px)'}} />
      <div style={{position: 'absolute', inset: 0}}>
        <div style={{position: 'absolute', left: 90, top: 250, width: 900, height: 520, transform: `scale(${1.05 + t * 0.02}, ${(1.05 + t * 0.02) * 0.78})`, transformOrigin: '50% 60%', clipPath: 'polygon(4% 0, 96% 0, 100% 100%, 0 100%)',
          background: 'linear-gradient(#3b3b39,#262625)', borderRadius: 20, boxShadow: '0 50px 80px rgba(0,0,0,.7), inset 0 2px 0 rgba(255,255,255,.12)',
          display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '0 30px'}}>
          {btn('ИӘ', GREEN, lit, true)}{btn('ҚАРСЫ', '#c0392b', 0)}{btn('ҚАЛЫС', '#c9a23a', 0)}
        </div>
      </div>
      {/* finger */}
      <svg width={1080} height={1020} style={{position: 'absolute', inset: 0, filter: 'drop-shadow(-20px 30px 18px rgba(0,0,0,.55))'}}>
        <defs>
          <linearGradient id="skin" x1="0" x2="1"><stop offset="0" stopColor="#b9805c" /><stop offset=".5" stopColor="#e0a982" /><stop offset="1" stopColor="#a8704f" /></linearGradient>
          <linearGradient id="sleeve" x1="0" x2="1"><stop offset="0" stopColor="#111" /><stop offset=".5" stopColor="#2b2b30" /><stop offset="1" stopColor="#0c0c0e" /></linearGradient>
          <filter id="fs"><feDropShadow dx="-20" dy="30" stdDeviation="18" floodOpacity=".55" /></filter>
        </defs>
        <g transform={`translate(${150 - 120 * (1 - down)}, ${-1080 + 640 * down}) rotate(${-10 + 4 * down} 120 900)`}>
          <path d="M40,0 L230,0 L225,520 L45,520 Z" fill="url(#sleeve)" />
          <rect x={30} y={500} width={210} height={40} rx={8} fill="#e8e4da" />
          <path d="M55,530 C40,620 60,700 70,760 L170,770 C190,700 215,620 210,530 Z" fill="url(#skin)" />
          <path d="M95,700 C88,790 92,860 112,900 C130,930 158,920 160,880 C166,830 166,760 160,700 Z" fill="url(#skin)" />
          <path d="M112,860 C112,830 154,830 152,862 C150,890 116,892 112,860Z" fill="#f2cdb3" opacity=".8" />
          <path d="M100,800 C120,795 140,795 160,800" stroke="#9b6446" strokeWidth={3} fill="none" opacity=".6" />
        </g>
      </svg>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(70% 60% at 55% 55%, transparent 40%, rgba(0,0,0,.65) 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, background: `rgba(22,160,106,${lit * 0.08})`}} />
      <div style={{position: 'absolute', left: 80, top: 20}}><div style={{font: `500 22px ${BODY}`, letterSpacing: 3, color: '#fff', background: RED, padding: '8px 14px'}}>3D РЕКОНСТРУКЦИЯ</div></div>
    </div>
  );
};

const SVote: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  const tB = 3.2; // switch to hemicycle
  const showB = io(t, tB, tB + 0.6);
  const groups: [string, number, string, string][] = [[GREEN, 270, 'Қолдады', 'жүз'], ['#d63a2f', 12, 'Қарсы дауыс берді', 'он'], [OCHRE, 2, 'Қалыс қалды', 'екі'], [GREY, 3, 'Қатыспады', 'үш'], [LIGHT, 73, 'Эфирде көрсетілмеген', '']];
  const times = [wt('vote', 'жүз'), wt('vote', 'он'), wt('vote', 'екі', 1), wt('vote', 'үш'), wt('vote', 'үш') + 1.5];
  const col: string[] = []; groups.forEach(([c, n]) => {for (let i = 0; i < n; i++) col.push(c);});
  const fillStart = Math.max(tB + 0.4, times[0] - 0.6);
  const filled = (i: number) => {
    if (i < 270) return io(t, fillStart + (i / 270) * 2.2, fillStart + (i / 270) * 2.2 + 0.2);
    let g = 1, acc = 282; if (i < 282) g = 1; else if (i < 284) g = 2; else if (i < 287) g = 3; else g = 4;
    return io(t, times[g], times[g] + 0.4);
  };
  const yesN = Math.round(io(t, fillStart, fillStart + 2.2, 0, 270));
  const passed = io(t, wt('vote', 'осылайша'), wt('vote', 'осылайша') + 0.4);
  return (
    <>
      <div style={{opacity: 1 - showB}}><Console t={t} /></div>
      <div style={{opacity: showB}}>
        <div style={{position: 'absolute', left: 80, top: 285, font: `500 26px ${BODY}`, letterSpacing: 5, color: MUTED}}>ЖОҒАРҒЫ КЕҢЕС · 16.12.1991</div>
        <Title a="Дауыс беру" b="нәтижесі" t={t - tB} size={72} y={325} />
        <div style={{position: 'absolute', left: 0, top: 490, width: 1080, height: 520}}>
          <svg width={1080} height={520} viewBox="-540 -470 1080 520" style={{transform: `scaleY(${Math.cos(io(t, tB, tB + 3, 38, 22) * Math.PI / 180)})`, transformOrigin: '50% 90%'}}>
            <ellipse cx={0} cy={30} rx={480} ry={36} fill={INK} opacity={0.08} />
            {seatsCache.map((p, i) => {const on = filled(i); return <circle key={i} cx={p.x} cy={p.y} r={11.5} fill={on > 0.05 ? col[i] : '#cfc5b1'} opacity={0.35 + on * 0.65} transform={`translate(0 ${(1 - on) * -6})`} />;})}
            <text x={0} y={-40} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={124} fill={INK}>{yesN}</text>
            <text x={0} y={10} textAnchor="middle" fontFamily="Rubik" fontWeight={500} fontSize={28} fill={MUTED} letterSpacing={4}>360 ОРЫННАН</text>
          </svg>
        </div>
        <div style={{position: 'absolute', left: 110, top: 1010}}>
          {groups.map(([c, n, l], i) => {const o = io(t, times[i], times[i] + 0.4); return (
            <div key={l} style={{display: 'flex', alignItems: 'center', gap: 20, height: i === 0 ? 64 : 44, opacity: o, transform: `translateX(${(1 - o) * -40}px)`}}>
              <div style={{width: 28, height: 28, borderRadius: 14, background: c, border: i === 4 ? `2px solid ${GREY}` : 'none'}} />
              <div style={{font: `900 ${i === 0 ? 64 : 42}px Montserrat`, width: i === 0 ? 150 : 110, color: i === 0 ? GREEN : INK}}>{n}</div>
              <div style={{font: `400 30px ${BODY}`, color: MUTED}}>{l}</div>
            </div>);})}
        </div>
        <div style={{position: 'absolute', right: 160, top: 1080, transform: `rotate(-8deg) scale(${1.5 - 0.5 * passed})`, opacity: passed,
          border: `6px solid ${RED}`, color: RED, font: `700 46px/1 ${HEAD}`, padding: '14px 18px', textAlign: 'center', textTransform: 'uppercase'}}>Заң<br />қабылданды</div>
        <Src y={1290}>Дереккөз: Азаттық радиосы, эфир 17.12.1991</Src>
      </div>
    </>
  );
};

// ---------- SCENE: law document
const ARTS: [string, string][] = [['1-бап', 'Дербес мемлекет'], ['5-бап', 'Аумақтық тұтастық'], ['6-бап', 'Азаматтардың тең құқығы'], ['9-бап', 'Мемлекеттік билік'],
  ['12-бап', 'Дербес экономика мен қаржы'], ['13-бап', 'Сыртқы саясат'], ['16-бап', 'Өз Қарулы күштері'], ['17-бап', 'Рәміздер, астана — Алматы'], ['18-бап', 'Жаңа Конституцияның негізі']];
const SLaw: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  const step = (s.dur - 2) / ARTS.length;
  const cur = Math.min(ARTS.length - 1, Math.max(0, Math.floor((t - 1.2) / step)));
  const lines = (n: number, w = [100, 96, 92, 98, 72]) => [...Array(n)].map((_, i) => <div key={i} style={{height: 12, margin: '12px 0', width: `${w[i % w.length]}%`, background: INK, opacity: 0.2, borderRadius: 3}} />);
  const ry = interpolate(t, [0, s.dur], [16, -8]);
  return (
    <>
      <div style={{position: 'absolute', left: 80, right: 160, top: 285, display: 'flex', gap: 18}}>
        {[['7', 'тарау'], ['18', 'бап'], ['1007-XII', 'заң нөмірі']].map(([a, b], i) => {const o = io(t, 0.2 + i * 0.25, 0.7 + i * 0.25); return (
          <div key={b} style={{flex: i === 2 ? 1.6 : 1, padding: '14px 20px', border: `3px solid ${RED}`, background: '#f7f2e6', opacity: o, transform: `translateY(${(1 - o) * 30}px)`}}>
            <div style={{font: `700 ${i === 2 ? 56 : 76}px/1 ${HEAD}`, color: RED}}>{a}</div>
            <div style={{font: `500 24px ${BODY}`, color: MUTED, letterSpacing: 3, textTransform: 'uppercase', marginTop: 6}}>{b}</div></div>);})}
      </div>
      <div style={{position: 'absolute', left: 150, top: 480, width: 660, height: 760}}>
        <div style={{position: 'absolute', inset: 0, transform: `translateY(${io(t, 0, 1, 200, 0)}px) rotate(-3deg) skewY(${ry * 0.25}deg) scale(${1 - Math.abs(ry) * 0.004}, 0.97)`, opacity: io(t, 0, 0.6),
          background: '#f7f2e6', padding: '46px 46px', boxShadow: '0 60px 90px rgba(0,0,0,.45)', color: INK}}>
          <div style={{textAlign: 'center', font: `700 24px/1.35 'PT Serif'`, textTransform: 'uppercase'}}>Қазақстан Республикасының<br />мемлекеттік тәуелсіздігі туралы<br />Конституциялық заң</div>
          <div style={{textAlign: 'center', font: `400 20px 'PT Serif'`, margin: '12px 0 18px', opacity: 0.75}}>Алматы, 1991 жылғы 16 желтоқсан, № 1007-XII</div>
          {lines(3)}
          <div style={{margin: '18px -14px', padding: '12px 14px', background: 'rgba(224,27,27,.14)', borderLeft: `8px solid ${RED}`}}>
            <div style={{font: `700 28px 'PT Serif'`}}>{ARTS[cur][0]}</div>{lines(2, [100, 64])}
          </div>
          {lines(9)}
        </div>
      </div>
      {(() => {const lt = (t - 1.2) - cur * step; const o = io(lt, 0, 0.35); return (
        <div style={{position: 'absolute', right: 160, top: 1000, width: 440, transform: `translateX(${(1 - o) * 60}px)`, opacity: t > 1.2 ? o : 0,
          background: INK, color: '#fff', padding: '18px 24px', boxShadow: '0 20px 40px rgba(0,0,0,.35)'}}>
          <div style={{font: `700 46px ${HEAD}`, color: YEL}}>{ARTS[cur][0]}</div>
          <div style={{font: `500 30px/1.2 ${BODY}`}}>{ARTS[cur][1]}</div>
        </div>);})()}
      <Tag x={80} y={1210}>3D анимация</Tag>
      <Src y={1290}>Дереккөз: «Әділет» АҚЖ, adilet.zan.kz</Src>
    </>
  );
};

// ---------- SCENE: recognition globe
const SMap: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  const rot = interpolate(t, [0, 3, s.dur], [-20, -48, -52], clamp);
  const proj = geoOrthographic().rotate([rot, -42, 0]).scale(700).translate([540, 830]).clipAngle(90);
  const path = geoPath(proj);
  const alm: [number, number] = [76.95, 43.25];
  const C: [string, number, [number, number], string, number][] = [
    ['ТҮРКИЯ', 792, [32.85, 39.93], '16.12.1991 · бірінші', wt('map', 'түркия')],
    ['РУМЫНИЯ', 642, [26.1, 44.43], '17.12.1991', wt('map', 'румыния')],
    ['РЕСЕЙ', 643, [37.62, 55.75], '16–17.12.1991*', wt('map', 'ресейдің')],
  ];
  const active = C.filter((c) => t >= c[4]).length - 1;
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <circle cx={540} cy={830} r={712} fill={INK} opacity={0.12} />
        <circle cx={540} cy={830} r={700} fill="#ddd3bf" />
        <path d={path(geoGraticule10()) || ''} fill="none" stroke={INK} strokeOpacity={0.08} />
        {COUNTRIES.map((c) => {
          const id = +c.id; const hit = C.find((x) => x[1] === id); const o = hit ? io(t, hit[4], hit[4] + 0.5) : 0;
          return <path key={c.id + c.properties.name} d={path(c) || ''} fill={id === 398 ? RED : hit ? INK : '#c4b79c'} fillOpacity={id === 398 ? 1 : hit ? 0.15 + 0.55 * o : 1} stroke={PAPER} strokeWidth={1} />;
        })}
        {C.map(([n, id, c, d, ts]) => {
          const it = geoInterpolate(c, alm); const p = io(t, ts, ts + 1.4); const k = Math.round(p * 40);
          const pts = [...Array(k + 1)].map((_, i) => {const q = proj(it(i / 40))!; return `${i ? 'L' : 'M'}${q[0]},${q[1] - Math.sin(Math.PI * i / 40) * 90}`;}).join('');
          const q = proj(c)!;
          return <g key={n}>{k > 0 && <path d={pts} fill="none" stroke={RED} strokeWidth={6} strokeDasharray="14 9" strokeLinecap="round" />}
            <circle cx={q[0]} cy={q[1]} r={10} fill={INK} opacity={io(t, ts, ts + 0.3)} /></g>;
        })}
        {(() => {const a = proj(alm)!; return <g><circle cx={a[0]} cy={a[1]} r={34} fill={RED} opacity={0.25} /><circle cx={a[0]} cy={a[1]} r={13} fill="#fff" stroke={RED} strokeWidth={6} />
          <text x={a[0]} y={a[1] - 30} textAnchor="middle" fontFamily="Oswald" fontWeight={700} fontSize={42} fill={INK} stroke={PAPER} strokeWidth={8} paintOrder="stroke">АЛМАТЫ</text></g>;})()}
      </svg>
      <Title a="Алғаш" b="мойындағандар" t={t} size={66} y={285} />
      {active >= 0 && (() => {const [n, , , d, ts] = C[active]; const o = io(t, ts, ts + 0.35); return (
        <div style={{position: 'absolute', left: 80, top: 1130, background: INK, color: '#fff', padding: '16px 24px', opacity: o, transform: `translateY(${(1 - o) * 30}px)`}}>
          <span style={{font: `700 50px ${HEAD}`, color: YEL}}>{n}</span><span style={{font: `500 34px ${BODY}`, marginLeft: 18}}>{d}</span></div>);})()}
      <Src y={1262}>Дереккөз: ҚР СІМ, factcheck.kz · *Ресей күні газеттерде әртүрлі</Src>
    </>
  );
};

// ---------- SCENE: radio
const SRadio: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  return (
    <>
      <Title a="Азаттық радиосы" b="Мюнхен" t={t} size={72} y={290} />
      <Card x={70} y={530} w={860} h={500} rot={-1} t={t} delay={0.1}><Clip3D src="radio.mp4" dur={s.dur} sepia /><Badge3D /></Card>
      <svg width={800} height={160} style={{position: 'absolute', left: 120, top: 1080}}>
        {[...Array(50)].map((_, i) => {const a = 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + t * 9) * Math.sin(i * 0.37 + t * 3.1)); return <rect key={i} x={i * 16} y={80 - a * 70} width={9} height={a * 140} rx={4} fill={i % 7 === 0 ? RED : INK} />;})}
      </svg>
      <div style={{position: 'absolute', left: 80, top: 1255, font: `700 40px ${HEAD}`, color: '#fff', background: RED, padding: '6px 16px'}}>ЭФИР · 17.12.1991</div>
    </>
  );
};

// ---------- SCENE: papers / spread
const SPapers: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  const st = io(t, 0.6, 1.0);
  return (
    <>
      <Title a="Жаңалық" b="елге тарады" t={t} size={76} y={290} />
      <Card x={90} y={540} w={560} h={420} rot={-3} t={t} delay={0.2}><Clip3D src="cameraman.mp4" dur={s.dur} sepia /><Badge3D /></Card>
      <Card x={470} y={760} w={460} h={360} rot={4} t={t} delay={0.8} z={2}><Clip3D src="portrait_bw.mp4" dur={s.dur} /><Badge3D /></Card>
      <div style={{position: 'absolute', left: 120, top: 1040, transform: `rotate(-7deg) scale(${1.6 - 0.6 * st})`, opacity: st, zIndex: 5,
        border: `6px solid ${RED}`, color: RED, font: `700 64px/1 ${HEAD}`, padding: '12px 18px', background: 'rgba(247,242,230,.85)'}}>17 ЖЕЛТОҚСАН</div>
      <Src y={1290}>Архив фото · 3D параллакс</Src>
    </>
  );
};

// ---------- SCENE: later recognition (USA) + year counter
const SLater: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  const proj = useMemo(() => geoNaturalEarth1().rotate([-10, 0]).fitExtent([[20, 0], [1060, 600]], {type: 'Sphere'} as any), []);
  const path = geoPath(proj);
  const was: [number, number] = [-77.04, 38.9], alm: [number, number] = [76.95, 43.25];
  const ts = wt('later', 'америка') - 0.2;
  const p = io(t, ts, ts + 1.8);
  const it = geoInterpolate(was, alm);
  const pts = [...Array(Math.round(p * 60) + 1)].map((_, i) => {const q = proj(it(i / 60))!; return `${i ? 'L' : 'M'}${q[0]},${q[1]}`;}).join('');
  const yr = Math.round(io(t, s.dur - 3.6, s.dur - 0.8, 1991, 2026));
  return (
    <>
      <Title a="Кейінгі" b="мойындау" t={t} size={72} y={290} />
      <svg width={1080} height={600} style={{position: 'absolute', left: 0, top: 520}}>
        <path d={path({type: 'Sphere'} as any) || ''} fill="#ddd3bf" />
        {COUNTRIES.map((c) => <path key={c.id + c.properties.name} d={path(c) || ''} fill={+c.id === 398 ? RED : +c.id === 840 ? INK : '#c4b79c'} fillOpacity={+c.id === 840 ? 0.15 + 0.6 * io(t, ts, ts + 0.5) : 1} stroke={PAPER} strokeWidth={0.8} />)}
        <path d={pts} fill="none" stroke={RED} strokeWidth={5} strokeDasharray="12 8" />
      </svg>
      <div style={{position: 'absolute', left: 80, top: 1140, background: INK, color: '#fff', padding: '14px 22px', opacity: io(t, ts, ts + 0.4)}}>
        <span style={{font: `700 48px ${HEAD}`, color: YEL}}>АҚШ</span><span style={{font: `500 34px ${BODY}`, marginLeft: 16}}>25.12.1991</span></div>
      <div style={{position: 'absolute', right: 160, top: 1110, font: `700 110px ${HEAD}`, color: RED, opacity: io(t, s.dur - 3.6, s.dur - 3.2)}}>{yr}</div>
    </>
  );
};

// ---------- SCENE: final
const SFinal: React.FC<{s: Scene}> = ({s}) => {
  const t = useT();
  const {fps} = useVideoConfig();
  const sp = spring({frame: t * fps, fps, config: {damping: 12}});
  const q = io(t, wt('final', 'тәуелсіздік') - 0.2, wt('final', 'тәуелсіздік') + 0.4);
  const h = io(t, wt('final', 'ақпарат') - 0.2, wt('final', 'ақпарат') + 0.4);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 290, textAlign: 'center'}}>
      <div style={{font: `500 40px ${BODY}`, letterSpacing: 12, color: MUTED}}>1991 — 2026</div>
      <div style={{font: `700 400px/1 ${HEAD}`, color: RED, transform: `scale(${sp})`, letterSpacing: -6, marginTop: 6}}>35</div>
      <div style={{font: `700 96px/1 ${HEAD}`, textTransform: 'uppercase', color: INK, marginTop: -10}}>жыл</div>
      <div style={{font: `400 38px/1.4 ${BODY}`, margin: '44px 160px 0 80px', color: INK, opacity: q}}>Өткеннің аманаты,<br />бүгіннің жауапкершілігі,<br />болашақтың бағдары</div>
      <div style={{display: 'inline-block', marginTop: 54, padding: '18px 44px', borderRadius: 60, background: RED, color: '#fff', font: `800 50px Montserrat`, opacity: h, transform: `scale(${0.8 + 0.2 * h})`}}>@qanagat_nurbol</div>
    </div>
  );
};

const COMP: Record<string, React.FC<{s: Scene}>> = {
  call: SCall, hook: SHook, almaty: SAlmaty, ussr: SUssr, council: SCouncil, vote: SVote, law: SLaw, map: SMap, radio: SRadio, papers: SPapers, later: SLater, final: SFinal,
};

// ---------- subtitles (global)
type Chunk = {words: {text: string; start: number; end: number}[]; start: number; end: number};
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  for (const s of SCENES) {
    let cur: any[] = [];
    const flush = () => {if (cur.length) out.push({words: cur, start: cur[0].start, end: cur[cur.length - 1].end}); cur = [];};
    for (const w of s.words) {
      cur.push({text: w.text, start: s.start + w.start, end: s.start + w.end});
      const len = cur.map((x) => x.text).join(' ').length;
      if (/[.,!?—:]$/.test(w.text) || cur.length >= 4 || len > 26) flush();
    }
    flush();
  }
  out.forEach((c, i) => {c.end = Math.min(c.end + 0.35, out[i + 1]?.start ?? c.end + 0.35);});
  return out;
})();
const Subs: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const c = CHUNKS.find((x) => t >= x.start && t < x.end);
  if (!c) return null;
  const p = io(t, c.start, c.start + 0.12);
  return (
    <div style={{position: 'absolute', left: 60, right: 140, top: 1340, display: 'flex', justifyContent: 'center', zIndex: 50}}>
      <div style={{background: 'rgba(20,18,16,.93)', borderRadius: 22, padding: '18px 28px', textAlign: 'center', maxWidth: 880,
        font: `800 52px/1.2 Montserrat`, color: '#fff', transform: `scale(${0.94 + 0.06 * p})`, opacity: p}}>
        {c.words.map((w, i) => <span key={i} style={{color: t >= w.start && t < w.end + 0.08 ? YEL : '#fff'}}>{w.text}{' '}</span>)}
      </div>
    </div>
  );
};

// ---------- main
export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const radio = sceneById('radio');
  const duck = interpolate(t, [radio.start - 0.3, radio.start, radio.start + radio.dur - 0.5, radio.start + radio.dur], [1, 0.35, 0.35, 1], clamp);
  return (
    <AbsoluteFill style={{background: PAPER, fontFamily: BODY}}>
      <Paper />
      {SCENES.map((s) => {
        const C = COMP[s.id];
        return (
          <Sequence key={s.id} from={Math.round(s.start * FPS)} durationInFrames={Math.round(s.dur * FPS) + 8}>
            <SceneWrap dur={s.dur}><C s={s} /></SceneWrap>
            <Audio src={f('vo/vo.mp3')} startFrom={Math.max(0, Math.round((s.voStart - LEAD) * FPS))} endAt={Math.round((s.voEnd + 0.15) * FPS)} />
          </Sequence>
        );
      })}
      <Audio src={f('sfx/pad.wav')} volume={(fr) => 0.22 * duck * interpolate(fr / FPS, [0, 2, sceneById('final').start + sceneById('final').dur - 2.5, sceneById('final').start + sceneById('final').dur], [0, 1, 1, 0], clamp)} />
      <Sequence from={Math.round((sceneById('call').start + wt('call', 'журналист') - 0.6) * FPS)}><Audio src={f('sfx/ring.wav')} volume={0.35} /></Sequence>
      <Sequence from={Math.round((sceneById('hook').start + 0.1) * FPS)}><Audio src={f('sfx/whoosh.wav')} volume={0.6} /></Sequence>
      <Sequence from={Math.round((sceneById('vote').start + 1.6) * FPS)}><Audio src={f('sfx/click.wav')} volume={0.9} /></Sequence>
      <Sequence from={Math.round(radio.start * FPS)}><Audio src={f('sfx/static.wav')} volume={0.22} /></Sequence>
      {SCENES.filter((s) => s.id !== 'call').map((s) => <Sequence key={'w' + s.id} from={Math.round((s.start - 0.15) * FPS)} durationInFrames={30}><Audio src={f('sfx/whoosh.wav')} volume={0.18} /></Sequence>)}
      <Subs />
      <Grain />
      <Logo />
    </AbsoluteFill>
  );
};

const SceneWrap: React.FC<{dur: number; children: React.ReactNode}> = ({dur, children}) => {
  const t = useT();
  const o = interpolate(t, [0, 0.25, dur, dur + 0.25], [0, 1, 1, 0], clamp);
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};
