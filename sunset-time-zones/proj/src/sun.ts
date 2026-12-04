// NOAA-style solar position for 22 Dec 2026, UTC+5
export const DECL = -23.438;
export const EOT = 1.27; // minutes
const r = Math.PI / 180;
export type SunPos = {alt: number; az: number; dir: [number, number, number]};
// localMin: minutes since local midnight (UTC+5)
export function sunPos(lat: number, lon: number, localMin: number): SunPos {
  const tst = localMin + EOT + 4 * lon - 300;
  const H = (tst / 4 - 180) * r;
  const phi = lat * r, d = DECL * r;
  const sinAlt = Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H);
  let alt = Math.asin(sinAlt) / r;
  let az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(d) * Math.cos(phi)) / r + 180;
  // atmospheric refraction (apparent altitude)
  if (alt > -1.5) alt += 1.02 / Math.tan((alt + 10.3 / (alt + 5.11)) * r) / 60;
  const a = alt * r, z = az * r;
  return {alt, az, dir: [Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a)]};
}
export const hm = (h: number, m: number) => h * 60 + m;
export const fmt = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
