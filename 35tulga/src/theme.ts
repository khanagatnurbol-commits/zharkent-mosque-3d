import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
export const C = {
  navy: '#041027', navy2: '#0a2452', blue: '#0b3c8c', sky: '#36b6ff', cyan: '#7fd8ff',
  gold: '#f5c542', gold2: '#ffdf7e', goldDeep: '#a8740f', white: '#ffffff',
};
export const FONT = 'Montserrat, sans-serif';
export const STAGE = {x: 540, y: 780, persp: 1500};
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const prog = (t: number, a: number, d: number) => clamp((t - a) / d);
