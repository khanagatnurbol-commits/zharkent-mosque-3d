export const C = {
  gold: '#F2C14E',
  goldDeep: '#D99A2B',
  steppe: '#B9925A',
  green: '#2F5D46',
  space: '#06122B',
  blue: '#5FB4FF',
  white: '#FFFFFF',
  ink: 'rgba(6,10,20,0.62)',
};
export const FONT_HEAD = 'Montserrat, sans-serif';
export const FONT_BODY = '"Noto Sans", sans-serif';
export const FPS = 30;
export const s = (sec: number) => Math.round(sec * FPS);

// Layout safe zone for Shorts / Reels / TikTok (1080x1920)
export const SAFE = {top: 230, bottom: 1500, left: 64, right: 1080 - 170};
