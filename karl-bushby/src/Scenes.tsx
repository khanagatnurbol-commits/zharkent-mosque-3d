import React from 'react';
import {Img, staticFile} from 'remotion';
import {FONT, GOLD, clamp, fadeIO, useT} from './Overlays';

const shadow = '0 4px 18px rgba(0,0,0,0.9)';

// Ken Burns photo with slight 2.5D parallax (scale + drift)
const KB: React.FC<{src: string; t0: number; t1: number; from?: [number, number, number]; to?: [number, number, number]; style?: React.CSSProperties}> = ({src, t0, t1, from = [1.08, 0, 0], to = [1.2, -20, -30], style}) => {
  const t = useT();
  const k = clamp((t - t0) / (t1 - t0));
  const s = from[0] + (to[0] - from[0]) * k, x = from[1] + (to[1] - from[1]) * k, y = from[2] + (to[2] - from[2]) * k;
  return (
    <div style={{position: 'absolute', overflow: 'hidden', ...style}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${x}px, ${y}px) scale(${s})`, filter: 'contrast(1.06) saturate(1.05)'}} />
    </div>
  );
};

// ---------------- HOOK 0–11.2 s ----------------
const YEARS: [number, number][] = [[0.6, 1998], [1.2, 2005], [1.8, 2010], [2.4, 2020], [3.0, 2026]];
export const Hook: React.FC = () => {
  const t = useT();
  if (t > 11.3) return null;
  const items: React.ReactNode[] = [];

  // 0–0.6: dark screen with a clock
  if (t < 3.7) {
    const o = t < 3.4 ? 1 : clamp((3.7 - t) / 0.3);
    items.push(<div key="bg" style={{position: 'absolute', inset: 0, background: '#04060b', opacity: o}} />);
  }
  if (t < 0.7) {
    const a = Math.floor(t * 4) * 30;
    items.push(
      <svg key="clock" width={300} height={300} viewBox="0 0 100 100" style={{position: 'absolute', left: 390, top: 750, opacity: clamp(t / 0.15) * clamp((0.7 - t) / 0.15)}}>
        <circle cx="50" cy="50" r="44" fill="none" stroke="white" strokeWidth="2.5" opacity="0.8" />
        {Array.from({length: 12}).map((_, i) => (
          <line key={i} x1="50" y1="9" x2="50" y2="14" stroke="white" strokeWidth="2" transform={`rotate(${i * 30} 50 50)`} />
        ))}
        <line x1="50" y1="50" x2="50" y2="18" stroke={GOLD} strokeWidth="2.5" transform={`rotate(${a} 50 50)`} />
        <line x1="50" y1="50" x2="50" y2="30" stroke="white" strokeWidth="3.5" />
      </svg>,
    );
  }
  // 0.4–3.6: then vs now
  if (t > 0.35 && t < 3.75) {
    const o = fadeIO(t, 0.35, 3.7, 0.3);
    const slide = (1 - clamp((t - 0.35) / 0.45)) * 80;
    let year = 1998;
    for (const [tt, y] of YEARS) if (t >= tt) year = y;
    const age = Math.round(29 + (57 - 29) * clamp((t - 0.6) / 2.4));
    const flip = YEARS.some(([tt]) => t >= tt && t < tt + 0.12);
    items.push(
      <div key="split" style={{position: 'absolute', inset: 0, opacity: o, fontFamily: FONT}}>
        <div style={{position: 'absolute', left: 60 - slide, top: 450, width: 440, height: 600, borderRadius: 20, overflow: 'hidden', border: '2px solid rgba(255,255,255,0.25)', background: '#e9e1cf', transform: 'rotate(-2deg)', boxShadow: '0 20px 60px rgba(0,0,0,0.7)'}}>
          <Img src={staticFile('photos/goliatexpeditionmap.jpg')} style={{position: 'absolute', left: -320, top: 40, height: 520, filter: 'sepia(0.55) contrast(1.05)'}} />
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, padding: '18px 20px', background: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.85))'}}>
            <div style={{color: GOLD, fontWeight: 900, fontSize: 44}}>1998 · 29 ЖАС</div>
            <div style={{color: 'white', fontWeight: 600, fontSize: 19, opacity: 0.85}}>Архив: экспедиция картасы (2006)</div>
          </div>
        </div>
        <div style={{position: 'absolute', left: 520 + slide, top: 430, width: 420, height: 620, borderRadius: 20, overflow: 'hidden', border: '2px solid rgba(255,255,255,0.25)', transform: 'rotate(2deg)', boxShadow: '0 20px 60px rgba(0,0,0,0.7)'}}>
          <Img src={staticFile('photos/portrait.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.05 + 0.08 * clamp((t - 0.4) / 3.3)})`}} />
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, padding: '18px 20px', background: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.85))'}}>
            <div style={{color: GOLD, fontWeight: 900, fontSize: 44}}>2026 · 57 ЖАС</div>
            <div style={{color: 'white', fontWeight: 600, fontSize: 19, opacity: 0.85}}>Халл, 2 қараша · Фото: Hullian111, CC BY-SA 4.0</div>
          </div>
        </div>
        <div style={{position: 'absolute', left: 60, width: 860, top: 1080, textAlign: 'center'}}>
          <div style={{fontSize: 150, fontWeight: 900, color: 'white', lineHeight: 1, letterSpacing: 4, textShadow: shadow, transform: `translateY(${flip ? -12 : 0}px)`, opacity: flip ? 0.6 : 1}}>{year}</div>
          <div style={{fontSize: 34, fontWeight: 800, color: GOLD, letterSpacing: 6, marginTop: 6}}>ЖАСЫ: {age}</div>
        </div>
      </div>,
    );
  }
  // 3.6–6.0: flashbacks (map close-ups + homecoming)
  const fb: [number, number, string][] = [[3.75, 4.2, 'ДАРЬЕН ДЖУНГЛИІ · 2001'], [4.2, 4.8, 'БЕРИНГ МҰЗДАРЫ · 2006'], [4.8, 5.4, 'КАСПИЙ ТЕҢІЗІ · 2024'], [5.4, 6.0, 'ҮЙДЕ · 2026']];
  for (const [a, b, s] of fb) {
    if (t >= a && t < b) {
      const k = (t - a) / (b - a);
      items.push(
        <div key={s} style={{position: 'absolute', left: 60, width: 860, top: 470, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 40, letterSpacing: 3, color: 'white', textShadow: shadow, opacity: clamp(k / 0.15)}}>
          <span style={{background: 'rgba(0,0,0,0.55)', padding: '10px 22px', borderRadius: 10, borderLeft: `6px solid ${GOLD}`}}>{s}</span>
        </div>,
      );
      items.push(<div key={s + 'f'} style={{position: 'absolute', inset: 0, background: 'white', opacity: clamp(1 - k / 0.12) * 0.5}} />);
    }
  }
  if (t >= 5.4 && t < 6.0) {
    items.unshift(<KB key="fam" src="photos/photo_op.jpg" t0={5.4} t1={6.0} from={[1.15, 0, 0]} to={[1.28, -10, -10]} style={{inset: 0}} />);
  }
  // 6.0–8.6: title
  if (t > 6.0 && t < 8.6) {
    const o = fadeIO(t, 6.05, 8.6, 0.3);
    const k = clamp((t - 6.05) / 0.6);
    items.push(
      <div key="title" style={{position: 'absolute', left: 60, width: 860, top: 470, textAlign: 'center', fontFamily: FONT, opacity: o}}>
        <div style={{fontSize: 72, fontWeight: 900, color: 'white', lineHeight: 1.05, letterSpacing: 2 + 6 * (1 - k), textShadow: shadow}}>ҮЙІНЕ ҚАЙТУ ҮШІН</div>
        <div style={{fontSize: 118, fontWeight: 900, color: GOLD, lineHeight: 1.05, textShadow: shadow, transform: `scale(${0.9 + 0.1 * k})`}}>28 ЖЫЛ</div>
        <div style={{fontSize: 72, fontWeight: 900, color: 'white', lineHeight: 1.05, textShadow: shadow}}>КЕТТІ</div>
      </div>,
    );
  }
  // 8.6–11.2: 28 / 50 000 / 1
  if (t > 8.65 && t < 11.3) {
    const rows: [number, string, string][] = [[8.75, '28', 'ЖЫЛ'], [9.4, '50 000', 'КМ'], [10.1, 'БІР', 'МАҚСАТ']];
    items.push(
      <div key="three" style={{position: 'absolute', left: 60, width: 860, top: 470, fontFamily: FONT, opacity: fadeIO(t, 8.65, 11.25, 0.25)}}>
        {rows.map(([tt, a, b]) => {
          const k = clamp((t - tt) / 0.3);
          return (
            <div key={b} style={{display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 22, opacity: k, transform: `translateX(${(1 - k) * -60}px)`, height: 150}}>
              <span style={{fontSize: 130, fontWeight: 900, color: GOLD, textShadow: shadow}}>{a}</span>
              <span style={{fontSize: 60, fontWeight: 900, color: 'white', textShadow: shadow}}>{b}</span>
            </div>
          );
        })}
      </div>,
    );
  }
  return <>{items}</>;
};

// ---------------- HOME 69.8–76.0 s ----------------
export const Home: React.FC = () => {
  const t = useT();
  if (t < 69.6 || t > 76.2) return null;
  const o = clamp((t - 69.6) / 0.5) * clamp((76.2 - t) / 0.35);
  const caption = t < 73.2 ? 'ХАЛЛ, АНГЛИЯ | 2026 ЖЫЛҒЫ 2 ҚАРАША' : 'АНАСЫ АНДЖЕЛАМЕН ҚАУЫШУ';
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o, background: '#000'}}>
      {t < 71.9 && <KB src="photos/house.jpg" t0={69.6} t1={71.9} from={[1.05, 0, 0]} to={[1.22, -60, 10]} style={{inset: 0}} />}
      {t >= 71.6 && t < 74.0 && <div style={{position: 'absolute', inset: 0, opacity: clamp((t - 71.6) / 0.3)}}><KB src="photos/photo_op.jpg" t0={71.6} t1={74.0} from={[1.05, 40, 0]} to={[1.25, 80, -20]} style={{inset: 0}} /></div>}
      {t >= 73.7 && <div style={{position: 'absolute', inset: 0, opacity: clamp((t - 73.7) / 0.3)}}><KB src="photos/family_photo.jpg" t0={73.7} t1={76.2} from={[1.02, 0, 0]} to={[1.14, 0, -40]} style={{inset: 0}} /></div>}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.75) 100%)'}} />
      <div style={{position: 'absolute', left: 60, width: 860, top: 340, fontFamily: FONT, fontWeight: 900, fontSize: 34, color: GOLD, letterSpacing: 2, textShadow: shadow, opacity: clamp((t - 70.0) / 0.3)}}>{caption}</div>
      <div style={{position: 'absolute', left: 60, top: 1240, fontFamily: FONT, fontWeight: 600, fontSize: 18, color: 'rgba(255,255,255,0.75)', opacity: clamp((t - 70.0) / 0.3)}}>Фото: Hullian111 / Wikimedia Commons, CC BY-SA 4.0</div>
    </div>
  );
};

// ---------------- FINALE stats 76.0–81.4 s ----------------
export const FinalStats: React.FC = () => {
  const t = useT();
  if (t < 75.9 || t > 81.5) return null;
  const o = fadeIO(t, 75.95, 81.4, 0.3);
  const cells: [number, string, string][] = [[76.0, '28', 'ЖЫЛ'], [77.4, '≈50 000', 'ШАҚЫРЫМ'], [78.7, '4', 'ҚҰРЛЫҚ'], [79.8, '29 → 57', 'ЖАС']];
  return (
    <div style={{position: 'absolute', left: 60, top: 400, width: 860, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, opacity: o, fontFamily: FONT}}>
      {cells.map(([tt, a, b]) => {
        const k = clamp((t - tt) / 0.3);
        return (
          <div key={b} style={{height: 170, borderRadius: 22, background: 'rgba(6,12,24,0.72)', border: '1px solid rgba(255,201,60,0.4)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: k, transform: `scale(${0.8 + 0.2 * k})`}}>
            <div style={{fontSize: a.length > 4 ? 60 : 86, fontWeight: 900, color: GOLD, lineHeight: 1}}>{a}</div>
            <div style={{fontSize: 26, fontWeight: 800, color: 'white', letterSpacing: 4, marginTop: 8}}>{b}</div>
          </div>
        );
      })}
    </div>
  );
};

// ---------------- END card 81.4–90 s ----------------
const IconBtn: React.FC<{d: React.ReactNode; label: string; t0: number}> = ({d, label, t0}) => {
  const t = useT();
  const k = clamp((t - t0) / 0.35);
  const bounce = 1 + 0.25 * Math.sin(clamp((t - t0) / 0.5) * Math.PI);
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, opacity: k, transform: `scale(${(0.6 + 0.4 * k) * bounce})`}}>
      <div style={{width: 120, height: 120, borderRadius: 60, background: 'rgba(255,255,255,0.12)', border: '2px solid rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <svg width={64} height={64} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{d}</svg>
      </div>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 24, color: 'white'}}>{label}</div>
    </div>
  );
};

export const EndCard: React.FC = () => {
  const t = useT();
  if (t < 81.3) return null;
  const dim = clamp((t - 81.3) / 0.8) * 0.55;
  const k = clamp((t - 84.4) / 0.6);
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: '#000', opacity: dim}} />
      <div style={{position: 'absolute', left: 60, width: 860, top: 480, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: k, transform: `translateY(${(1 - k) * 30}px)`}}>
        <Img src={staticFile('logo.png')} style={{width: 520, height: 162, objectFit: 'contain'}} />
        <div style={{marginTop: 28, fontFamily: FONT, fontWeight: 900, fontSize: 64, color: 'white', letterSpacing: 1, textShadow: shadow}}>
          <span style={{color: GOLD}}>@</span>qanagat_nurbol
        </div>
      </div>
      <div style={{position: 'absolute', left: 60, width: 860, top: 960, display: 'flex', justifyContent: 'center', gap: 70}}>
        <IconBtn t0={86.3} label="Пікір" d={<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" />} />
        <IconBtn t0={87.1} label="Лайк" d={<path d="M12 21s-7.5-4.6-9.3-9.2C1.4 8.4 3.6 5 7 5c2 0 3.3 1 5 3 1.7-2 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8C19.5 16.4 12 21 12 21z" fill="#ff3b5c" stroke="#ff3b5c" />} />
        <IconBtn t0={87.8} label="Бөлісу" d={<><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" /><path d="M12 3v12M7 8l5-5 5 5" /></>} />
      </div>
    </>
  );
};
