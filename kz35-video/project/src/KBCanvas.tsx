import React, {useLayoutEffect, useRef} from 'react';
import {useImg} from './useImg';
// Smooth Ken Burns drawn on canvas with sub-pixel source rect (no compositor snapping)
export const KBCanvas: React.FC<{file: string; w: number; h: number; zoom: number; panX?: number; panY?: number; filter?: string}> = ({file, w, h, zoom, panX = 0, panY = 0, filter}) => {
  const img = useImg(file);
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c || !img || !img.naturalWidth) return;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const cover = Math.max(w / iw, h / ih) * zoom;
    const sw = w / cover, sh = h / cover;
    const sx = (iw - sw) / 2 + panX * (iw - sw) / 2;
    const sy = (ih - sh) / 2 + panY * (ih - sh) / 2;
    ctx.filter = filter || 'none';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  });
  return <canvas ref={ref} width={Math.round(w)} height={Math.round(h)} style={{width: '100%', height: '100%', display: 'block'}} />;
};
