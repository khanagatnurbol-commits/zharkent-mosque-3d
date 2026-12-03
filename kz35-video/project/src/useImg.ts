import {continueRender, delayRender, staticFile} from 'remotion';
import {useEffect, useState} from 'react';
const cache: Record<string, HTMLImageElement> = {};
const prom: Record<string, Promise<HTMLImageElement>> = {};
export const useImg = (file: string): HTMLImageElement | null => {
  const [img, setImg] = useState<HTMLImageElement | null>(cache[file] || null);
  const [h] = useState(() => (cache[file] ? null : delayRender('img ' + file)));
  useEffect(() => {
    if (cache[file]) return;
    prom[file] = prom[file] || new Promise((res) => {
      const i = new Image();
      i.onload = () => i.decode().then(() => { cache[file] = i; res(i); });
      i.onerror = () => { res(i); };
      i.src = staticFile(file);
    });
    prom[file].then((i) => { setImg(i); if (h !== null) continueRender(h); });
  }, [file, h]);
  return img;
};
