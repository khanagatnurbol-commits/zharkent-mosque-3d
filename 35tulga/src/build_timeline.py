# Диктор аудиосын жолдарға бөліп, арасына кідіріс қосады; words/lines уақыттарын шығарады.
import json,subprocess,numpy as np,re
SR=44100
A=json.load(open('assets/audio/alignment.json')); t=A['text']; al=A['alignment']
cs,ce=al['character_start_times_seconds'],al['character_end_times_seconds']
L=json.load(open('data/lines.json'))
raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','assets/audio/narration_raw.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32)
PRE=1.2          # глобус, дауыссыз
EXTRA={'intro':0,'p01':2.2}   # p01 алдында тақырып кадры ұсталады
DEFAULT_GAP=0.06; OUTRO_GAP=1.2; TAIL=2.6
# жол шекаралары
spans=[];pos=0
for l in L:
    s=l.get('tts',l['text']); i=t.index(s,pos); j=i+len(s); spans.append((i,j)); pos=j
bounds=[]
for k,(i,j) in enumerate(spans):
    st=cs[i]; en=ce[j-1]; bounds.append([st,en])
cuts=[0]+[(bounds[k][1]+bounds[k+1][0])/2 for k in range(len(L)-1)]+[len(raw)/SR]
out=[np.zeros(int(PRE*SR),np.float32)]; cur=PRE; lines=[]; words=[]
for k,l in enumerate(L):
    gap=EXTRA.get(l['id'], OUTRO_GAP if l['id'].startswith('outro') else DEFAULT_GAP)
    if k>0: out.append(np.zeros(int(gap*SR),np.float32)); cur+=gap
    a,b=cuts[k],cuts[k+1]; seg=raw[int(a*SR):int(b*SR)]
    off=cur-a
    i,j=spans[k]
    disp=l['text']; 
    lines.append(dict(id=l['id'],text=disp,start=round(bounds[k][0]+off,3),end=round(bounds[k][1]+off,3),segStart=round(cur,3)))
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
    out.append(seg); cur+=len(seg)/SR
out.append(np.zeros(int(TAIL*SR),np.float32)); cur+=TAIL
audio=np.concatenate(out)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','assets/audio/narration.wav'],input=audio.tobytes(),check=True)
json.dump(dict(duration=round(len(audio)/SR,3),lines=lines,words=words),open('data/timeline.json','w'),ensure_ascii=False,indent=1)
print('duration',len(audio)/SR, 'frames',int(np.ceil(len(audio)/SR*30)))
