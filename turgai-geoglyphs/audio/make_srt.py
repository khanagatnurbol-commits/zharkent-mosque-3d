"""Write Kazakh SRT with the same chunking as src/lib/subs.ts"""
import json,re
from pathlib import Path
R=Path(__file__).resolve().parent.parent
L=json.load(open(R/'voice'/'lines.json'))
def chunk(text,mx=46):
    out=[];cur=''
    for w in text.split(' '):
        nxt=(cur+' '+w) if cur else w
        if len(nxt)>mx and cur: out.append(cur);cur=w
        else: cur=nxt
        if (re.search(r'[.?!]$',w) and len(cur)>18) or (re.search(r'[,—]$',w) and len(cur)>26): out.append(cur);cur=''
    if cur: out.append(cur)
    if len(out)>1 and len(out[-1])<16 and len(out[-2])+len(out[-1])<58: t_=out.pop(); out[-1]+=' '+t_
    return out
def ts(x):
    ms=int(round(x*1000));h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"
cues=[]
for l in L:
    parts=chunk(l['sub']);tot=sum(len(p) for p in parts);t=l['start']
    for p in parts:
        d=l['dur']*len(p)/tot;cues.append((t,t+d,p));t+=d
with open(R/'out'/'subtitles_kk.srt','w',encoding='utf-8') as f:
    for i,(a,b,p) in enumerate(cues,1): f.write(f"{i}\n{ts(a)} --> {ts(b)}\n{p}\n\n")
print(len(cues))
