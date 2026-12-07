import json,sys
sys.path.insert(0,'.')
from script import SEGS
import subprocess
def dur(i): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f"audio/{i}.mp3"]))
STARTS=dict(s1=0.25);STARTS['s1b']=STARTS['s1']+dur('s1')+0.45;STARTS['s2']=STARTS['s1b']+dur('s1b')+0.45
STARTS['s3']=max(27.4,STARTS['s2']+dur('s2')+0.5)
STARTS.update(s4=45.4,s5=75.4,s6=100.4,s7=120.4,s8=132.4)
print(STARTS)
tl=[];voice=[]
for s in SEGS:
    a=json.load(open(f"audio/{s['id']}.align.json"))
    ch=a['characters'];st=a['character_start_times_seconds'];en=a['character_end_times_seconds']
    text=''.join(ch); off=STARTS[s['id']]; pos=0
    spoken=' '.join(c[1] for c in s['chunks']); assert text==spoken or len(text)==len(spoken),(s['id'],len(text),len(spoken))
    for disp,sp in s['chunks']:
        i=spoken.index(sp,pos); j=i+len(sp)-1; pos=j+1
        tl.append(dict(t0=round(off+st[i],3),t1=round(off+en[j],3),text=disp,seg=s['id']))
    voice.append(dict(id=s['id'],start=off))
# extend each chunk's end to next chunk start if gap < 0.35 for continuity
for k in range(len(tl)-1):
    if 0<tl[k+1]['t0']-tl[k]['t1']<0.35: tl[k]['t1']=tl[k+1]['t0']
    tl[k]['t1']=round(tl[k]['t1']+0.12,3) if k==len(tl)-1 or tl[k+1]['t0']-tl[k]['t1']>0.2 else tl[k]['t1']
json.dump(dict(subs=tl,voice=voice),open("web/timeline.json","w"),ensure_ascii=False,indent=1)
print(len(tl),"chunks; last end",tl[-1]['t1'])
for t in tl[:6]: print(t)
