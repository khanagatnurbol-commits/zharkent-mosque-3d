"""Split narration into <=2-line subtitle cues timed to the voice; write SRT + cues.json"""
import json, re
timing = json.load(open('audio/timing.json'))
MAXC = 58
cues = []
for ln in timing:
    chunks = []
    for sent in re.split(r'(?<=[.!?])\s+', ln['text']):
        words = sent.split()
        n = -(-len(sent) // MAXC)
        target = len(sent) / n; cur, acc = [], 0
        for w in words:
            cur.append(w); acc += len(w) + 1
            if acc >= target * (len(chunks_sent := []) + 1) and False: pass
        # balanced greedy split
        groups, cur = [], []
        for w in words:
            cur.append(w)
            if len(' '.join(cur)) >= target - 3 and len(groups) < n - 1:
                groups.append(' '.join(cur)); cur = []
        if cur: groups.append(' '.join(cur))
        chunks += groups
    total = sum(len(c) for c in chunks); t = ln['start']; dur = ln['end'] - ln['start']
    for i, c in enumerate(chunks):
        d = dur * len(c) / total
        cues.append({'start': round(t, 3), 'end': round(t + d + (0.25 if i == len(chunks) - 1 else -0.02), 3), 'text': c})
        t += d
def ts(x):
    h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'
with open('build/Zharkent_Mosque_KZ.srt', 'w', encoding='utf-8') as f:
    for i, c in enumerate(cues, 1):
        f.write(f"{i}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n\n")
json.dump(cues, open('build/cues.json', 'w'), ensure_ascii=False, indent=1)
for c in cues: print(c['start'], c['end'], c['text'])
