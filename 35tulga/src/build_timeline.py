# Диктор аудиосын жолдарға бөліп, арасына кідіріс қосады; words/lines уақыттарын шығарады.
import json,subprocess,numpy as np,re
SR=44100
A=json.load(open('assets/audio/alignment.json')); t=A['text']; al=A['alignment']
cs,ce=al['character_start_times_seconds'],al['character_end_times_seconds']
L=json.load(open('data/lines.json'))
raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','assets/audio/narration_raw.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32)
PRE=1.2          # глобус, дауыссыз
EXTRA={'intro':0,'p01':2.2,'p10':0.3,'p11':0.4}   # p01 алдында тақырып кадры ұсталады
DEFAULT_GAP=0.06; OUTRO_GAP=1.2; TAIL=2.6
# жол шекаралары
# жеке озвучкаланған жолдар (l['audio']): өз аудиосы мен alignment-і
def load_line(lid):
    a=json.load(open(f'assets/audio/line_{lid}.json'))
    r=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'assets/audio/line_{lid}.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32)
    return a['text'],a['alignment']['character_start_times_seconds'],a['alignment']['character_end_times_seconds'],r
SRC=[]   # әр жол үшін (text, cs, ce, raw, i, j, cutA, cutB)
main=[];pos=0
for k,l in enumerate(L):
    if l.get('audio'): continue
    s=l.get('tts',l['text']); i=t.index(s,pos); j=i+len(s); main.append((k,i,j)); pos=j
mb=[(cs[i],ce[j-1]) for k,i,j in main]
mcuts=[0]+[(mb[m][1]+mb[m+1][0])/2 for m in range(len(main)-1)]+[len(raw)/SR]
def quiet(a,b):
    # [a,b] ішіндегі ең ұзын тыныштықтың ортасы (alignment шекаралары дәл емес)
    w=int(0.02*SR); xs=np.arange(a,b,0.02)
    q=[np.sqrt((raw[int(x*SR):int(x*SR)+w]**2).mean())<0.008 for x in xs]
    best=(0,0);k=0
    while k<len(q):
        if q[k]:
            e=k
            while e<len(q) and q[e]: e+=1
            if e-k>best[1]-best[0]: best=(k,e)
            k=e
        else: k+=1
    return float(xs[(best[0]+best[1])//2]) if best[1]>best[0] else (a+b)/2
# арасында алынып тасталған жол болса (мысалы, ауыстырылған тұлға) — тығыз кесеміз
CUTL=[mcuts[m] for m in range(len(main))]; CUTR=[mcuts[m+1] for m in range(len(main))]
for m in range(len(main)-1):
    if main[m+1][1]-main[m][2]>6:
        CUTR[m]=quiet(mb[m][1]-1.0,mb[m][1]+0.3); CUTL[m+1]=quiet(mb[m+1][0]-1.0,mb[m+1][0]+0.2)
        print('skip removed text between',L[main[m][0]]['id'],'and',L[main[m+1][0]]['id'])
SRC=[None]*len(L)
for m,(k,i,j) in enumerate(main): SRC[k]=(t,cs,ce,raw,i,j,CUTL[m],CUTR[m])
for k,l in enumerate(L):
    if l.get('audio'):
        tt,c1,c2,r=load_line(l['audio']); SRC[k]=(tt,c1,c2,r,0,len(tt),max(0,c1[0]-0.05),min(len(r)/SR,c2[-1]+0.15))
out=[np.zeros(int(PRE*SR),np.float32)]; cur=PRE; lines=[]; words=[]
for k,l in enumerate(L):
    gap=EXTRA.get(l['id'], OUTRO_GAP if l['id'].startswith('outro') else DEFAULT_GAP)
    if k>0: out.append(np.zeros(int(gap*SR),np.float32)); cur+=gap
    t,cs,ce,raw,i,j,a,b=SRC[k]; seg=raw[int(a*SR):int(b*SR)]
    off=cur-a
    disp=l['text']; 
    lines.append(dict(id=l['id'],text=disp,start=round(cs[i]+off,3),end=round(ce[j-1]+off,3),segStart=round(cur,3)))
    # сөз уақыттары (tts мәтіні бойынша), көрсетілетін мәтін сөздерімен сәйкестендіру
    tw=[(m.start(),m.end()) for m in re.finditer(r'\S+',t[i:j])]
    dw=disp.split()
    if len(tw)!=len(dw):  # «отыз бес» -> «35»
        tt=t[i:j].split(); merged=[];n=0
        while n<len(tt):
            if tt[n]=='отыз' and n+1<len(tt) and tt[n+1]=='бес': merged.append((tw[n][0],tw[n+1][1])); n+=2
            else: merged.append(tw[n]); n+=1
        tw=merged
    if len(tw)!=len(dw): print('WARN word mismatch',l['id'])
    for n,(p,q) in enumerate(tw):
        words.append(dict(line=l['id'],text=dw[n] if n<len(dw) else t[i+p:i+q],start=round(cs[i+p]+off,3),end=round(ce[i+q-1]+off,3)))
    seg=seg.copy(); f=min(len(seg)//4,int(0.012*SR))
    if f>0: seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    out.append(seg); cur+=len(seg)/SR
out.append(np.zeros(int(TAIL*SR),np.float32)); cur+=TAIL
audio=np.concatenate(out)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','assets/audio/narration.wav'],input=audio.tobytes(),check=True)
json.dump(dict(duration=round(len(audio)/SR,3),lines=lines,words=words),open('data/timeline.json','w'),ensure_ascii=False,indent=1)
print('duration',len(audio)/SR, 'frames',int(np.ceil(len(audio)/SR*30)))
