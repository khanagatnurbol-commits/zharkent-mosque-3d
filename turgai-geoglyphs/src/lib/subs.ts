import lines from '../lines.json';

export type Cue = {start: number; end: number; text: string};

// Split a narration line into readable chunks (max ~46 chars => max 2 lines on screen)
const chunk = (text: string, max = 46): string[] => {
  const words = text.split(' ');
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (next.length > max && cur) {
      out.push(cur);
      cur = w;
    } else cur = next;
    // prefer to break after sentence end
    if ((/[.?!]$/.test(w) && cur.length > 18) || (/[,—]$/.test(w) && cur.length > 26)) {
      out.push(cur);
      cur = '';
    }
  }
  if (cur) out.push(cur);
  // merge a very short tail into the previous chunk (still fits 2 lines)
  if (out.length > 1 && out[out.length - 1].length < 16 && out[out.length - 2].length + out[out.length - 1].length < 58) {
    const tail = out.pop()!;
    out[out.length - 1] += ' ' + tail;
  }
  return out;
};

export const CUES: Cue[] = (lines as any[]).flatMap((l) => {
  const parts = chunk(l.sub);
  const total = parts.reduce((a, p) => a + p.length, 0);
  let t = l.start;
  return parts.map((p) => {
    const d = (l.dur * p.length) / total;
    const c = {start: t, end: t + d, text: p};
    t += d;
    return c;
  });
});

export const LINE = (id: string) => (lines as any[]).find((l) => l.id === id) as {start: number; dur: number};
