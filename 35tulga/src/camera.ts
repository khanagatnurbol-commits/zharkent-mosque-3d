import persons from '../data/persons.json';
import mapData from '../assets/maps/regions_video.json';
import timeline from '../data/timeline.json';
import {STAGE, clamp, easeInOut, lerp} from './theme';

export type Cam = {cx: number; cy: number; s: number; tilt: number};
export const LINES: Record<string, any> = Object.fromEntries(timeline.lines.map((l: any) => [l.id, l]));
export const P = persons as any[];
const REG: Record<string, any> = Object.fromEntries(mapData.regions.map((r: any) => [r.pcode, r]));
export const FIN0 = LINES.outro1.segStart - 0.9;      // финалдың басы
export const P1 = LINES.p01.segStart - 0.5;          // бірінші тұлғаға ұшу
export const OVER: Cam = {cx: 300, cy: 170, s: 1.62, tilt: 0};

// тұлға кадрындағы карта жағы: тақ — сурет оң жақта, жұп — сол жақта
export const cardSide = (n: number) => (n % 2 === 1 ? 'right' : 'left');
export const personCam = (p: any): Cam => {
  const r = REG[p.region];
  const bw = r.bbox[2] - r.bbox[0], bh = r.bbox[3] - r.bbox[1];
  const s = clamp(470 / Math.max(bw, bh * 1.25, 18), 2.0, 9.5);
  const dotScreenX = cardSide(p.n) === 'right' ? 300 : 780;
  const dotScreenY = 800;
  return {cx: p.x + p.dx - (dotScreenX - STAGE.x) / s, cy: p.y + p.dy - (dotScreenY - STAGE.y) / s, s, tilt: 24};
};
export const segStart = (i: number) => P[i].segStart - 0.5;   // i: 0..34
export const segEnd = (i: number) => (i < 34 ? segStart(i + 1) : FIN0);
export const FLY = 0.95;

const mix = (a: Cam, b: Cam, t: number, arc = true): Cam => {
  const e = easeInOut(t);
  // логарифмдік масштаб + ұшу кезінде аздап алыстау
  let ls = lerp(Math.log(a.s), Math.log(b.s), e);
  if (arc) ls -= Math.sin(Math.PI * e) * 0.45;
  return {cx: lerp(a.cx, b.cx, e), cy: lerp(a.cy, b.cy, e), s: Math.exp(ls), tilt: lerp(a.tilt, b.tilt, e)};
};
export const FINCAM: Cam = {cx: 300, cy: 170 - 130 / 1.5, s: 1.5, tilt: 14};

export const camAt = (t: number): Cam => {
  if (t < P1) {
    // кіріспе: жоғарыдан жалпы көрініс, біртіндеп көлбеу
    const k = clamp((t - 4.4) / 4);
    return {...OVER, s: OVER.s * (1 + 0.06 * (t / P1)), tilt: lerp(0, 16, easeInOut(k))};
  }
  if (t >= FIN0) return mix(personCam(P[34]), FINCAM, clamp((t - FIN0) / 1.6), false);
  let i = 0;
  while (i < 34 && t >= segStart(i + 1)) i++;
  const target = personCam(P[i]);
  const from = i === 0 ? {...OVER, s: OVER.s * 1.06, tilt: 16} : personCam(P[i - 1]);
  const k = clamp((t - segStart(i)) / FLY);
  const c = mix(from, target, k);
  // тұрақты кезде баяу «дем алу» қозғалысы
  const hold = t - segStart(i) - FLY;
  if (hold > 0) c.s *= 1 + 0.018 * hold;
  return c;
};

// карта жазықтығындағы нүктені экранға проекциялау (CSS rotateX + perspective-пен бірдей)
export const project = (x: number, y: number, c: Cam) => {
  const X = (x - c.cx) * c.s, Y = (y - c.cy) * c.s;
  const a = (c.tilt * Math.PI) / 180;
  const k = STAGE.persp / (STAGE.persp - Y * Math.sin(a));
  return {x: STAGE.x + X * k, y: STAGE.y + Y * Math.cos(a) * k, k};
};
export const currentIndex = (t: number) => {
  if (t < P1 || t >= FIN0) return -1;
  let i = 0;
  while (i < 34 && t >= segStart(i + 1)) i++;
  return i;
};
