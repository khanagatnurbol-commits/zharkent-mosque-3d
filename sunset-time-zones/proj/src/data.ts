import {continueRender, delayRender, staticFile} from 'remotion';
import {useEffect, useState} from 'react';
const cache: Record<string, any> = {};
const pending: Record<string, Promise<any>> = {};
function load(name: string, kind: 'bin' | 'json') {
  if (!pending[name]) {
    pending[name] = fetch(staticFile(name)).then(async (r) => {
      const v = kind === 'bin' ? new Float32Array(await r.arrayBuffer()) : await r.json();
      cache[name] = v;
      return v;
    });
  }
  return pending[name];
}
export function useAsset<T = any>(name: string, kind: 'bin' | 'json'): T | null {
  const [v, setV] = useState<T | null>(cache[name] ?? null);
  const [h] = useState(() => (cache[name] ? null : delayRender('load ' + name)));
  useEffect(() => {
    if (cache[name]) return;
    load(name, kind).then((x) => {
      setV(x);
      if (h !== null) continueRender(h);
    });
  }, [name]);
  return v;
}
