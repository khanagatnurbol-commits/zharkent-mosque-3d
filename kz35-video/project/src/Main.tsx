import React from 'react';
import {AbsoluteFill, interpolate, Sequence, useCurrentFrame, Easing} from 'remotion';
import {EVENTS, Shot} from './data';
import anchors from '../scripts/anchors.json';
import words from '../audio/vo.words.json';
import {MapView} from './MapView';
import {PhotoCard} from './Photo';
import {CompareShot, FlagShot, FundShot, KurultaiShot, Plan2030, PopChart} from './Gfx';
import {Header, Logo, Subtitles, Timeline, TopShade, Vignette} from './Overlays';
import {CTA, Intro, Outro} from './IntroOutro';
import {PHOTOS} from './photos';
const FPS = 30;
const A = anchors as Record<string, number>;
const W = (words as any).words as {text: string; start: number; end: number}[];
export const VO_END = W[W.length - 1].end;
export const TOTAL = Math.ceil((VO_END + 2.8) * FPS);
const fr = (t: number) => Math.round(t * FPS);
const key = (n: number) => String(n).padStart(2, '0');
const evStart = EVENTS.map((e) => fr(A[key(e.n)]));
const evEnd = EVENTS.map((e, i) => (i < EVENTS.length - 1 ? evStart[i + 1] : fr(A.outro)));
const findWord = (txt: string, after: number) => W.find((w) => w.start >= after && w.text.startsWith(txt))!.start;
const resolveShots = (shots: Shot[]): Shot[] =>
  (((r) => (r.length ? r : [{kind: 'map', view: 'kz'}]))(shots.map((s) => (s.kind === 'photo' && !PHOTOS[s.id] ? null : s)).filter(Boolean)) as Shot[]);
const ShotView: React.FC<{s: Shot; dur: number; somber?: boolean; dir: number}> = ({s, dur, somber, dir}) => {
  switch (s.kind) {
    case 'map': return <MapView shot={s} dur={dur} />;
    case 'photo': return <PhotoCard id={s.id} dur={dur} somber={somber} dir={dir} />;
    case 'flag': return <FlagShot dur={dur} label={(s as any).label} />;
    case 'compare': return <CompareShot dur={dur} ids={s.ids!} />;
    case 'fund': return <FundShot dur={dur} />;
    case 'plan2030': return <Plan2030 dur={dur} />;
    case 'chart-pop': return <PopChart dur={dur} />;
    case 'kurultai': return <KurultaiShot dur={dur} />;
  }
  return null;
};
const XF = 8;
export const Main: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const outro = fr(A.outro), cta = fr(A.cta);
  let cur = -1;
  EVENTS.forEach((_, i) => { if (f >= evStart[i] && f < evEnd[i]) cur = i; });
  const years = EVENTS.map((e) => e.year);
  let year = 1991;
  if (cur >= 0) {
    const prev = cur > 0 ? EVENTS[cur - 1].year : 1991;
    year = interpolate(f - evStart[cur], [0, 14], [prev, EVENTS[cur].year], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  } else if (f >= outro) year = 2026;
  const tlOp = f >= outro ? interpolate(f, [outro, outro + 10], [1, 0], {extrapolateRight: 'clamp'}) : 1;
  return (
    <AbsoluteFill style={{background: '#06122b'}}>
      <Sequence from={0} durationInFrames={evStart[0] + XF}><Intro dur={evStart[0] + XF} /></Sequence>
      {EVENTS.map((e, i) => {
        const shots = resolveShots(e.shots);
        const len = evEnd[i] - evStart[i];
        const weights = shots.map((s) => (s.kind === 'map' && shots.length > 1 ? 1.25 : 1));
        const tot = weights.reduce((a, b) => a + b, 0);
        let acc = 0;
        return shots.map((s, j) => {
          const st = evStart[i] + Math.round((acc / tot) * len);
          acc += weights[j];
          const en = evStart[i] + Math.round((acc / tot) * len);
          const d = en - st + XF;
          return (
            <Sequence key={`${i}-${j}`} from={st} durationInFrames={d}>
              <Fade d={d}><ShotView s={s} dur={d} somber={e.somber} dir={i % 2 ? -1 : 1} /></Fade>
            </Sequence>
          );
        });
      })}
      <Sequence from={outro} durationInFrames={cta - outro + XF}><Fade d={cta - outro + XF}><Outro dur={cta - outro} amanatAt={fr(findWord('Тәуелсіздік', A.outro)) - outro} /></Fade></Sequence>
      <Sequence from={cta}><Fade d={TOTAL - cta + 10}><CTA dur={TOTAL - cta} marks={[fr(findWord('бөлісіп', A.cta)) - cta, fr(findWord('пікір', A.cta)) - cta]} /></Fade></Sequence>
      {cur >= 0 && <TopShade />}
      {cur >= 0 && <Flash local={f - evStart[cur]} somber={EVENTS[cur].somber} />}
      <Timeline year={year} years={years} op={tlOp} />
      {cur >= 0 && <Header n={EVENTS[cur].n} date={EVENTS[cur].date} title={EVENTS[cur].title} local={f - evStart[cur]} somber={EVENTS[cur].somber} />}
      <Vignette />
      <Logo />
      <Subtitles t={t} />
    </AbsoluteFill>
  );
};
const Fade: React.FC<{d: number; children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{opacity: interpolate(f, [0, XF], [0, 1], {extrapolateRight: 'clamp'})}}>{children}</AbsoluteFill>;
};
const Flash: React.FC<{local: number; somber?: boolean}> = ({local, somber}) => {
  if (somber || local > 10) return null;
  const o = interpolate(local, [0, 3, 10], [0, 0.35, 0]);
  return <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, rgba(255,230,170,1), rgba(255,230,170,0) 60%)', opacity: o, pointerEvents: 'none'}} />;
};
