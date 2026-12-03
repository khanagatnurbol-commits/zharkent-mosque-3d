import React, {useLayoutEffect, useRef} from 'react';
import {useImg} from './useImg';
import {Img, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import {C, FONT} from './theme';
import {PHOTOS} from './photos';
import {PhotoCard} from './Photo';
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const Bg: React.FC<{id?: string}> = ({id}) => (
  <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 50%, #12346f 0%, ${C.navy} 75%)`}}>
    {id && PHOTOS[id] && <Img src={staticFile('photos/' + PHOTOS[id].file)} style={{position: 'absolute', inset: 0, width: 1080, height: 1920, objectFit: 'cover', opacity: 0.22, filter: 'blur(6px) saturate(0.6)'}} />}
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(6,18,43,0.95) 0%, rgba(6,18,43,0.4) 35%, rgba(6,18,43,0.4) 65%, rgba(6,18,43,0.95) 100%)'}} />
  </div>
);
export const WavingFlag: React.FC<{w: number; x: number; y: number; amp?: number}> = ({w, x, y, amp = 1}) => {
  const f = useCurrentFrame();
  const img = useImg('flag.png');
  const ref = useRef<HTMLCanvasElement>(null);
  const h = w / 2, pad = 40, N = 120;
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c || !img || !img.naturalWidth) return;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, c.width, c.height);
    const sw = img.naturalWidth / N, dw = w / N;
    for (let i = 0; i < N; i++) {
      const u = i / N;
      const ph = u * 9 - f * 0.16;
      const dy = Math.sin(ph) * 22 * u * amp * (w / 860);
      ctx.drawImage(img, i * sw, 0, sw + 0.5, img.naturalHeight, i * dw, pad + dy, dw + 0.6, h);
      const shade = 0.25 * Math.cos(ph);
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade * 0.35})` : `rgba(0,0,0,${-shade * 0.7})`;
      ctx.fillRect(i * dw, pad + dy, dw + 0.6, h);
    }
  });
  return <canvas ref={ref} width={Math.round(w)} height={Math.round(h + 2 * pad)} style={{position: 'absolute', left: x, top: y - 10, width: Math.round(w), height: Math.round(h + 2 * pad)}} />;
};
export const FlagShot: React.FC<{dur: number; label?: string}> = ({label}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 14], [0.85, 1], {...cl, easing: Easing.out(Easing.cubic)});
  const op = interpolate(f, [0, 10], [0, 1], cl);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Bg />
      <div style={{position: 'absolute', inset: 0, opacity: op, transform: `scale(${s})`}}>
        <div style={{position: 'absolute', left: 92, top: 760, width: 14, height: 620, background: 'linear-gradient(90deg,#8a7440,#f2d98e,#8a7440)', borderRadius: 7}} />
        <WavingFlag w={860} x={104} y={740} />
      </div>
      <div style={{position: 'absolute', top: 1300, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 40, color: C.gold2, letterSpacing: 3, opacity: interpolate(f, [12, 24], [0, 1], cl)}}>
        {label || 'ТУ · ЕЛТАҢБА · ӘНҰРАН'}
      </div>
    </div>
  );
};
export const CompareShot: React.FC<{dur: number; ids: string[]}> = ({dur, ids}) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [dur * 0.35, dur * 0.55], [0, 1], {...cl, easing: Easing.inOut(Easing.cubic)});
  const has0 = PHOTOS[ids[0]];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {has0 ? (
        <>
          <PhotoCard id={ids[1]} dur={dur} />
          <div style={{position: 'absolute', inset: 0, clipPath: `inset(0 ${t * 100}% 0 0)`}}><PhotoCard id={ids[0]} dur={dur} somber /></div>
        </>
      ) : <PhotoCard id={ids[1]} dur={dur} />}
      <div style={{position: 'absolute', top: 1130, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 96, letterSpacing: 6}}>
        <div style={{position: 'absolute', width: 1080, opacity: 1 - t, color: '#fff', textShadow: '0 6px 30px rgba(0,0,0,0.8)'}}>
          АҚМОЛА
          <div style={{position: 'absolute', left: 540 - 230, top: 58, height: 8, width: 460 * interpolate(f, [dur * 0.2, dur * 0.35], [0, 1], cl), background: '#e04848'}} />
        </div>
        <div style={{position: 'absolute', width: 1080, opacity: t, color: C.gold, textShadow: '0 6px 30px rgba(0,0,0,0.8)', transform: `scale(${0.8 + 0.2 * t})`}}>АСТАНА</div>
      </div>
    </div>
  );
};
const Node: React.FC<{x: number; y: number; label: string; icon: React.ReactNode; op: number}> = ({x, y, label, icon, op}) => (
  <div style={{position: 'absolute', left: x - 170, top: y - 110, width: 340, textAlign: 'center', opacity: op, transform: `scale(${0.8 + 0.2 * op})`}}>
    <div style={{margin: '0 auto', width: 150, height: 150, borderRadius: 75, background: 'rgba(10,31,77,0.9)', border: `4px solid ${C.gold}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 40px rgba(232,192,96,0.4)'}}>{icon}</div>
    <div style={{marginTop: 16, fontFamily: FONT, fontWeight: 800, fontSize: 34, color: '#fff', lineHeight: 1.15}}>{label}</div>
  </div>
);
export const FundShot: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const o = (a: number) => interpolate(f, [a, a + 10], [0, 1], cl);
  const flow = (a: number) => interpolate(f, [a, a + 14], [0, 1], cl);
  const nodes = [{x: 540, y: 760, l: 'Мұнай-газ кірістері'}, {x: 540, y: 1010, l: 'Ұлттық қор'}, {x: 540, y: 1260, l: 'Келешек ұрпақ'}];
  const icons = [
    <svg width="80" height="80" viewBox="0 0 80 80"><path d="M40 6 C40 6 14 40 14 54 a26 26 0 0 0 52 0 C66 40 40 6 40 6Z" fill={C.gold} /></svg>,
    <svg width="84" height="84" viewBox="0 0 84 84"><path d="M42 6 L78 24 H6Z" fill={C.gold} /><rect x="12" y="30" width="10" height="34" fill={C.gold} /><rect x="30" y="30" width="10" height="34" fill={C.gold} /><rect x="46" y="30" width="10" height="34" fill={C.gold} /><rect x="62" y="30" width="10" height="34" fill={C.gold} /><rect x="6" y="68" width="72" height="10" fill={C.gold} /></svg>,
    <svg width="90" height="80" viewBox="0 0 90 80"><circle cx="25" cy="22" r="12" fill={C.gold} /><circle cx="65" cy="22" r="12" fill={C.gold} /><circle cx="45" cy="38" r="10" fill={C.gold2} /><path d="M5 72 a20 22 0 0 1 40 0Z M45 72 a20 22 0 0 1 40 0Z" fill={C.gold} /></svg>,
  ];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Bg id="e15" />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        {[0, 1].map((i) => (
          <line key={i} x1={540} y1={nodes[i].y + 75} x2={540} y2={nodes[i].y + 75 + 100 * flow(10 + i * 14)} stroke={C.gold} strokeWidth={6} strokeDasharray="14 10" strokeDashoffset={-f * 2} />
        ))}
      </svg>
      {nodes.map((n, i) => <Node key={i} x={n.x} y={n.y} label={n.l} icon={icons[i]} op={o(i * 14)} />)}
    </div>
  );
};
const PRIOR = ['Ұлттық қауіпсіздік', 'Ішкі саяси тұрақтылық', 'Экономикалық өсу', 'Денсаулық, білім, әл-ауқат', 'Энергетика ресурстары', 'Инфрақұрылым', 'Кәсіби мемлекет'];
export const Plan2030: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const t = interpolate(f, [4, 60], [0, 1], {...cl, easing: Easing.inOut(Easing.cubic)});
  const pts = Array.from({length: 41}, (_, i) => { const u = i / 40; return [130 + u * 820, 1000 - 260 * Math.pow(u, 1.6) - 20 * Math.sin(u * 9) * (1 - u)]; });
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(' ');
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Bg id="e12" />
      <div style={{position: 'absolute', top: 660, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 64, color: C.gold, opacity: interpolate(f, [0, 10], [0, 1], cl)}}>ҚАЗАҚСТАН – 2030</div>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <line x1={130} y1={1010} x2={950} y2={1010} stroke="rgba(255,255,255,0.4)" strokeWidth={2} />
        <path d={d} fill="none" stroke={C.blue} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} strokeLinecap="round" />
        <text x={130} y={1050} fill="#fff" fontFamily={FONT} fontWeight={700} fontSize={28}>1997</text>
        <text x={950} y={1050} fill={C.gold} fontFamily={FONT} fontWeight={800} fontSize={28} textAnchor="end">2030</text>
      </svg>
      <div style={{position: 'absolute', top: 1080, left: 90, width: 900, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12}}>
        {PRIOR.map((p, i) => (
          <div key={i} style={{opacity: interpolate(f, [10 + i * 5, 18 + i * 5], [0, 1], cl), fontFamily: FONT, fontWeight: 600, fontSize: 25, color: '#fff', background: 'rgba(10,31,77,0.85)', border: `1.5px solid ${C.gold}`, borderRadius: 30, padding: '8px 18px'}}>{i + 1}. {p}</div>
        ))}
      </div>
    </div>
  );
};
const POP: [number, number][] = [[1991, 16.36], [1995, 15.82], [1999, 14.96], [2003, 14.87], [2007, 15.4], [2010, 16.2], [2013, 16.91], [2016, 17.67], [2019, 18.4], [2021, 18.88], [2023, 19.77], [2023.87, 20.0]];
export const PopChart: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const t = interpolate(f, [4, 70], [0, 1], {...cl, easing: Easing.inOut(Easing.quad)});
  const X = (y: number) => 140 + ((y - 1991) / 33) * 800;
  const Y = (v: number) => 1240 - ((v - 14) / 6.5) * 480;
  const d = POP.map((p, i) => (i ? 'L' : 'M') + X(p[0]) + ',' + Y(p[1])).join(' ');
  const cur = 14.87 + (20 - 14.87) * t;
  const counter = interpolate(f, [30, 80], [14.9, 20.0], cl);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Bg id="e31" />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        {[15, 16, 17, 18, 19, 20].map((v) => (
          <g key={v}>
            <line x1={140} x2={940} y1={Y(v)} y2={Y(v)} stroke="rgba(255,255,255,0.15)" strokeWidth={1.5} />
            <text x={128} y={Y(v) + 9} fill="rgba(255,255,255,0.7)" fontFamily={FONT} fontSize={24} textAnchor="end">{v}</text>
          </g>
        ))}
        {[1991, 2000, 2010, 2023].map((y) => <text key={y} x={X(y)} y={1285} fill="rgba(255,255,255,0.8)" fontFamily={FONT} fontWeight={600} fontSize={26} textAnchor="middle">{y}</text>)}
        <path d={d + ` L${X(2023.87)},1240 L140,1240 Z`} fill="rgba(31,182,232,0.18)" opacity={t} />
        <path d={d} fill="none" stroke={C.blue} strokeWidth={7} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} />
        <line x1={140} x2={940} y1={Y(20)} y2={Y(20)} stroke={C.gold} strokeWidth={3} strokeDasharray="12 10" opacity={interpolate(t, [0.8, 1], [0, 1], cl)} />
        <circle cx={X(2023.87)} cy={Y(20)} r={14} fill={C.gold} opacity={interpolate(t, [0.95, 1], [0, 1], cl)} />
      </svg>
      <div style={{position: 'absolute', top: 650, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 110, color: C.gold, textShadow: '0 0 40px rgba(232,192,96,0.4)'}}>
        {counter.toFixed(1).replace('.', ',')} <span style={{fontSize: 48, color: '#fff'}}>млн</span>
      </div>
      <div style={{position: 'absolute', top: 1320, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 500, fontSize: 22, color: 'rgba(255,255,255,0.7)'}}>Дереккөз: ҚР Ұлттық статистика бюросы (stat.gov.kz)</div>
    </div>
  );
};
export const KurultaiShot: React.FC<{dur: number}> = () => {
  const f = useCurrentFrame();
  const seats: [number, number][] = [];
  const rows = [17, 21, 25, 29, 33, 20];
  let total = 0;
  const rowsR = [200, 245, 290, 335, 380, 425];
  const counts = [15, 19, 23, 27, 31, 30];
  counts.forEach((n, r) => { for (let i = 0; i < n; i++) { const a = Math.PI - (i / (n - 1)) * Math.PI; seats.push([540 + Math.cos(a) * rowsR[r], 1180 - Math.sin(a) * rowsR[r]]); total++; } });
  seats.sort((a, b) => Math.atan2(1180 - a[1], a[0] - 540) - Math.atan2(1180 - b[1], b[0] - 540)).reverse();
  void rows; void total;
  const shown = Math.floor(interpolate(f, [4, 50], [0, 145], cl));
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Bg id="e35" />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        {seats.map((s, i) => <circle key={i} cx={s[0]} cy={s[1]} r={13} fill={i < shown ? C.blue : 'rgba(255,255,255,0.12)'} stroke={i < shown ? C.gold2 : 'none'} strokeWidth={2} />)}
      </svg>
      <div style={{position: 'absolute', top: 1060, width: 1080, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 96, color: C.gold}}>{shown}</div>
      <div style={{position: 'absolute', top: 1210, width: 1080, textAlign: 'center', fontFamily: FONT, color: '#fff'}}>
        <div style={{fontWeight: 900, fontSize: 52, letterSpacing: 4}}>ҚҰРЫЛТАЙ</div>
        <div style={{fontWeight: 600, fontSize: 28, opacity: interpolate(f, [30, 42], [0, 1], cl)}}>Бір палаталы парламент · 145 депутат</div>
      </div>
    </div>
  );
};
