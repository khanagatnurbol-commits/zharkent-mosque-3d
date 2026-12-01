"""Place narration lines on the 60 s timeline, build narration mix, SRT and timeline JSON for Remotion."""
import json, subprocess, os
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.dirname(here)
L={l['id']:l for l in json.load(open(f'{here}/lines_dur.json'))}
# fixed anchors (scene-aligned) or gap after previous line
plan=[(1,('at',0.5)),(2,('gap',0.2)),(3,('at',10.05)),(4,('gap',0.25)),(5,('gap',0.3)),(6,('at',19.3)),(7,('gap',0.25)),
      (8,('at',29.4)),(9,('gap',0.2)),(10,('at',37.3)),(11,('gap',0.45)),(12,('at',46.3)),(13,('gap',0.35))]
# subtitle splits: line id -> list of text chunks (must join to sub text)
splits={2:['мемлекетке 193 миллион 800 мың теңге шығын','келтірген әйел сотталды.'],
        6:['Заңсыз әрекет барысында кәсіпкерлердің','электрондық цифрлық қолтаңбалары пайдаланылып,'],
        7:['әлеуметтік төлем алуға қажетті','жалған еңбек қатынастары рәсімделген.'],
        13:['Онда мемлекетке 200 миллион теңгеден','астам шығын келген.']}
ttsw={2:['мемлекетке жүз тоқсан үш миллион сегіз жүз мың теңге шығын','келтірген әйел сотталды.'],
      13:['Онда мемлекетке екі жүз миллион теңгеден','астам шығын келген.']}
# split offsets measured with faster-whisper word timestamps (start of 1st word of 2nd chunk)
measured={2:3.68,6:2.22,7:1.74,13:2.18}
t=0; placed=[]
for i,(kind,v) in plan:
    start=v if kind=='at' else t+v
    assert start>=t-1e-6, (i,start,t)
    d=L[i]['dur']; placed.append({'id':i,'start':round(start,3),'end':round(start+d,3),'text':L[i]['sub'],'tts':L[i]['tts']}); t=start+d
cues=[]
for p in placed:
    chunks=splits.get(p['id'],[p['text']])
    assert ' '.join(chunks)==p['text'], p['id']
    # proportional split by spoken length (tts text letters), approximated with displayed chunk letters
    spoken=ttsw.get(p['id'],chunks)
    w=[len(c.replace(' ','')) for c in spoken]; tot=sum(w); s=p['start']
    for k,(c,wi) in enumerate(zip(chunks,w)):
        e=s+(p['end']-p['start'])*wi/tot
        if p['id'] in measured and k==0: e=p['start']+measured[p['id']]
        cues.append({'start':round(s,3),'end':round(e,3),'text':c}); s=e
# (weights use spoken form so numbers read as words are timed correctly)
# extend each cue slightly for readability but never overlapping next
for a,b in zip(cues,cues[1:]): a['end']=round(min(a['end']+0.25,b['start']-0.02),3)
cues[-1]['end']=round(cues[-1]['end']+0.6,3)
def ts(x):
    ms=int(round(x*1000)); h=ms//3600000; m=ms//60000%60; s=ms//1000%60; return f'{h:02d}:{m:02d}:{s:02d},{ms%1000:03d}'
os.makedirs(f'{root}/../deliverables',exist_ok=True)
with open(f'{root}/../deliverables/subtitles_kk.srt','w',encoding='utf-8') as f:
    for n,c in enumerate(cues,1): f.write(f"{n}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n\n")
json.dump({'lines':placed,'cues':cues},open(f'{root}/remotion/src/timeline.json','w'),ensure_ascii=False,indent=1)
# narration mix (60 s)
inputs=[]; flt=[]
for k,p in enumerate(placed):
    inputs+=['-i',f"{here}/lines/{p['id']:02d}.wav"]; ms=int(p['start']*1000)
    flt.append(f'[{k}:a]adelay={ms}|{ms},aformat=channel_layouts=mono[a{k}]')
mix=''.join(f'[a{k}]' for k in range(len(placed)))+f'amix=inputs={len(placed)}:normalize=0,apad=whole_dur=60,atrim=0:60'
mix+=',highpass=f=70,equalizer=f=180:t=q:w=1:g=2,equalizer=f=3500:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-16:TP=-1.5:LRA=7[out]'
subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',';'.join(flt)+';'+mix,'-map','[out]','-ar','44100','-ac','1',f'{here}/narration_kk.wav'],check=True)
print('narration',placed[0]['start'],'->',placed[-1]['end'],'speech span',round(placed[-1]['end']-placed[0]['start'],2))
for c in cues: print(c['start'],c['end'],c['text'])
