import words from './words.json';
export const FPS = 30;
type W = {text: string; start: number; end: number};
export type Seg = {id: string; start: number; end: number; words: W[]};
export const SEGS = (words as any).segments as Seg[];
export const WORDS = (words as any).words as W[];
export const seg = (id: string) => SEGS.find((s) => s.id === id)!;
// time (s) of first word in segment containing substring (nth occurrence)
export const cue = (id: string, sub: string, nth = 0, which: 'start' | 'end' = 'start') => {
  const s = seg(id);
  const ws = s.words.filter((w) => w.text.toLowerCase().includes(sub.toLowerCase()));
  if (!ws[nth]) throw new Error(`cue not found ${id}/${sub}/${nth}`);
  return ws[nth][which];
};
export const f = (sec: number) => Math.round(sec * FPS);
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const merc = (lat: number, lon: number) => [
  (lon + 180) / 360,
  (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2,
];
export const GOLD = '#F2C14E';
export const RED = '#E3262B';
export const FONT = 'Montserrat';
