import data from './words.json';

export const FPS = 30;
export const LEAD = 0.25; // sec of silence before each scene's voice
const HOLD: Record<string, number> = {
  call: 0.8, hook: 1.0, almaty: 0.6, ussr: 0.8, council: 0.6, vote: 1.2,
  law: 0.8, map: 1.0, radio: 0.8, papers: 0.6, later: 1.0, final: 2.5,
};

export type Word = {text: string; start: number; end: number};
export type Scene = {id: string; voStart: number; voEnd: number; start: number; dur: number; words: Word[]};

let t = 0.2;
export const SCENES: Scene[] = (data as any).scenes.map((s: any) => {
  const dur = s.end - s.start + LEAD + (HOLD[s.id] ?? 2);
  // words in scene-local seconds
  const words = s.words.map((w: Word) => ({text: w.text, start: w.start - s.start + LEAD, end: w.end - s.start + LEAD}));
  const sc = {id: s.id, voStart: s.start, voEnd: s.end, start: t, dur, words};
  t += dur;
  return sc;
});
export const TOTAL = t;
export const sceneById = (id: string) => SCENES.find((s) => s.id === id)!;
// local time (sec) when the first word starting with prefix is spoken in scene
export const wt = (id: string, prefix: string, nth = 0) => {
  const ws = sceneById(id).words.filter((w) => w.text.toLowerCase().replace(/[«»,.!—]/g, '').startsWith(prefix.toLowerCase()));
  return ws[nth]?.start ?? 0;
};
