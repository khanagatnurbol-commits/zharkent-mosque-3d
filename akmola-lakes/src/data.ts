import geo from './src_geo.json';
export const G = geo as Record<string, [number, number][]>;
export const C_LON = 69.85, C_LAT = 51.84, K = 2.2, COSL = Math.cos((52 * Math.PI) / 180);
export const px = (lon: number) => (lon - C_LON) * COSL * K;
export const pz = (lat: number) => -(lat - C_LAT) * K;
export const MAP_H = 0.45;
export type Lake = {name: string; kind: string; district: string; ha: number; t: number; lon: number; lat: number; sport?: boolean};
// t = дикторд атауы айтылатын секунд (words.json)
export const LAKES: Lake[] = [
  {name: 'Дәулет', kind: 'көлі', district: 'Зеренді ауданы', ha: 476, t: 13.8, lon: 69.45, lat: 52.75},
  {name: 'Костомар', kind: 'көлі', district: 'Зеренді ауданы', ha: 73, t: 17.0, lon: 69.15, lat: 53.05},
  {name: 'Пятихатка', kind: 'бөгені', district: 'Атбасар ауданы', ha: 350, t: 20.4, lon: 68.55, lat: 51.85},
  {name: 'Флоровский (Озерное)', kind: 'тоғаны', district: 'Бурабай ауданы', ha: 103, t: 24.8, lon: 70.45, lat: 53.05},
  {name: 'Сұлықамыс', kind: 'көлі', district: 'Бурабай ауданы', ha: 80, t: 26.9, lon: 69.95, lat: 53.25},
  {name: 'Мәдениет', kind: 'бөгені', district: 'Бурабай ауданы', ha: 80, t: 27.8, lon: 70.1, lat: 52.85},
  {name: 'Новокавказский', kind: 'тоғаны', district: 'Шортанды ауданы', ha: 43, t: 31.0, lon: 70.95, lat: 51.6},
  {name: 'Жасыл ел', kind: 'бөгені', district: 'Целиноград ауданы', ha: 42, t: 34.1, lon: 71.6, lat: 51.15},
  {name: 'Бөшекөл', kind: 'көлі', district: 'Біржан сал ауданы', ha: 13, t: 37.4, lon: 71.1, lat: 52.95},
  {name: 'Нестер', kind: 'бөгені', district: 'Бұланды ауданы', ha: 10, t: 39.6, lon: 70.6, lat: 52.45},
  {name: 'Ерназар', kind: 'бөгені', district: 'Ақкөл ауданы', ha: 23, t: 42.6, lon: 70.85, lat: 52.1, sport: true},
];
export const colH = (ha: number) => 0.3 + (ha / 476) * 2.8;
