# subtitles.srt + narration.txt (видеодағы субтитр бөліктерімен бірдей логика)
import json,re
T=json.load(open('data/timeline.json'))
by={}
for w in T['words']: by.setdefault(w['line'],[]).append(w)
chunks=[]
for ws in by.values():
    cur=[];ln=0
    def flush():
        global cur,ln
        if cur: chunks.append(cur)
        cur=[];ln=0
    for w in ws:
        if ln+len(w['text'])>58 and cur: flush()
        cur.append(w); ln+=len(w['text'])+1
        if re.search(r'[.!?]$',w['text']) and ln>25: flush()
    flush()
def ts(x):
    ms=int(round(x*1000)); return f'{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}'
out=[]
for k,c in enumerate(chunks,1):
    end=min(c[-1]['end']+0.4, chunks[k][0]['start']-0.05) if k<len(chunks) else c[-1]['end']+0.6
    out.append(f"{k}\n{ts(c[0]['start'])} --> {ts(end)}\n{' '.join(w['text'] for w in c)}\n")
open('subtitles.srt','w').write('\n'.join(out))
open('narration.txt','w').write('\n\n'.join(l['text'] for l in json.load(open('data/lines.json')))+'\n')
print(len(chunks),'subtitle blocks')
