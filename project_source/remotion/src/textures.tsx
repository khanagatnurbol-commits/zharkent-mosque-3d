import {useCanvasTexture, roundRect, C} from './common';

/** Generic electronic document (conditional, no real system UI) */
export const useDocTexture = (variant: 'plain' | 'signed' | 'warn' | 'court' | 'finance' = 'plain', seed = 1) =>
  useCanvasTexture(
    420,
    560,
    (ctx, w, h) => {
      ctx.fillStyle = '#f4f6fa';
      roundRect(ctx, 0, 0, w, h, 14);
      ctx.fill();
      ctx.fillStyle = variant === 'court' ? '#3a2a14' : variant === 'warn' ? '#b3121f' : '#1d3d6e';
      ctx.fillRect(0, 0, w, 64);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 26px Montserrat';
      ctx.textBaseline = 'middle';
      const title = variant === 'court' ? 'СОТ ШЕШІМІ' : variant === 'finance' ? 'ТӨЛЕМ' : 'ЕҢБЕК ШАРТЫ';
      ctx.fillText(title, 24, 33);
      ctx.fillStyle = '#c3cbd8';
      for (let i = 0; i < 11; i++) {
        const lw = (0.55 + ((Math.sin(seed * 7 + i * 3.1) + 1) / 2) * 0.4) * (w - 48);
        ctx.fillRect(24, 100 + i * 30, lw, 11);
      }
      if (variant === 'finance') {
        ctx.fillStyle = '#1d3d6e';
        ctx.font = '800 64px Montserrat';
        ctx.fillText('₸', 24, 470);
      }
      if (variant === 'signed' || variant === 'warn') {
        // abstract signature mark (not a real signature system)
        ctx.strokeStyle = '#1d3d6e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x < 150; x += 3) ctx.lineTo(220 + x, 470 + Math.sin(x * 0.12 + seed) * 14 * Math.sin(x * 0.03));
        ctx.stroke();
        ctx.strokeStyle = '#3d7bd9';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(110, 470, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '800 26px Montserrat';
        ctx.fillStyle = '#3d7bd9';
        ctx.textAlign = 'center';
        ctx.fillText('ЭЦҚ', 110, 472);
        ctx.textAlign = 'left';
      }
      if (variant === 'court') {
        ctx.strokeStyle = '#8a6a2a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(w - 90, 470, 50, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (variant === 'warn') {
        ctx.strokeStyle = C.red;
        ctx.lineWidth = 12;
        roundRect(ctx, 6, 6, w - 12, h - 12, 12);
        ctx.stroke();
        ctx.fillStyle = C.red;
        ctx.beginPath();
        ctx.moveTo(w / 2, 170);
        ctx.lineTo(w / 2 + 110, 360);
        ctx.lineTo(w / 2 - 110, 360);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 130px Montserrat';
        ctx.textAlign = 'center';
        ctx.fillText('!', w / 2, 290);
        ctx.textAlign = 'left';
      }
    },
    [variant, seed]
  );

/** Generic employee card; 'void' adds red cross: registered but no actual work */
export const useCardTexture = (variant: 'ok' | 'void' = 'ok', seed = 1) =>
  useCanvasTexture(
    480,
    300,
    (ctx, w, h) => {
      ctx.fillStyle = 'rgba(14,34,66,0.92)';
      roundRect(ctx, 0, 0, w, h, 18);
      ctx.fill();
      ctx.strokeStyle = variant === 'void' ? C.red : 'rgba(120,170,255,0.9)';
      ctx.lineWidth = variant === 'void' ? 10 : 4;
      roundRect(ctx, 4, 4, w - 8, h - 8, 16);
      ctx.stroke();
      ctx.fillStyle = '#9fb6d9';
      ctx.font = '700 26px Montserrat';
      ctx.textBaseline = 'middle';
      ctx.fillText('ҚЫЗМЕТКЕР', 170, 52);
      // faceless avatar
      ctx.fillStyle = '#6f87ad';
      ctx.beginPath();
      ctx.arc(90, 120, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(90, 215, 62, 50, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#4b638c';
      for (let i = 0; i < 4; i++) ctx.fillRect(170, 100 + i * 36, 220 - ((seed * 37 + i * 53) % 90), 14);
      ctx.fillStyle = '#9fb6d9';
      ctx.font = '600 22px Montserrat';
      ctx.fillText('№ ' + String(seed).padStart(2, '0'), 380, 52);
      if (variant === 'void') {
        ctx.strokeStyle = C.red;
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(150, 70);
        ctx.lineTo(w - 150, h - 50);
        ctx.moveTo(w - 150, 70);
        ctx.lineTo(150, h - 50);
        ctx.stroke();
      }
    },
    [variant, seed]
  );

/** Stylised generic banknote (conditional illustration, not a real design) */
export const useNoteTexture = () =>
  useCanvasTexture(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#4f8f8a');
    g.addColorStop(1, '#2f5f73');
    ctx.fillStyle = g;
    roundRect(ctx, 0, 0, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * 0.5 + Math.sin(x * 0.03 + i * 0.5) * (20 + i * 3));
      ctx.globalAlpha = 0.25;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 6;
    roundRect(ctx, 12, 12, w - 24, h - 24, 10);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '800 120px Montserrat';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₸', w * 0.76, h * 0.52);
    ctx.font = '800 56px Montserrat';
    ctx.fillText('10 000', w * 0.3, h * 0.3);
    ctx.beginPath();
    ctx.arc(w * 0.3, h * 0.66, 38, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

/** Generic bank card */
export const useBankCardTexture = (hue = 0) =>
  useCanvasTexture(
    428,
    270,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, hue ? '#2b3e63' : '#3a4250');
      g.addColorStop(1, hue ? '#14213a' : '#1a1f28');
      ctx.fillStyle = g;
      roundRect(ctx, 0, 0, w, h, 22);
      ctx.fill();
      ctx.fillStyle = '#d9b45a';
      roundRect(ctx, 40, 90, 64, 48, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 28px Montserrat';
      ctx.fillText('•••• •••• •••• ' + (1000 + hue * 731).toString().slice(0, 4), 40, 200);
      ctx.font = '800 44px Montserrat';
      ctx.fillText('₸', w - 70, 60);
    },
    [hue]
  );

/** Minimal 2D grid floor texture */
export const useGridTexture = (color = 'rgba(80,130,220,0.35)', bg = '#050c18') =>
  useCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, w, h);
    },
    [color, bg]
  );
