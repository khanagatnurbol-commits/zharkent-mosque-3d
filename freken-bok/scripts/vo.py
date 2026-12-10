# Builds 60s voiceover WAV, words.json and SRT from lines.json + alignments.
import json,subprocess,os
L=json.load(open('storyboard/lines.json'))
inp,flt,words=[],[],[]
for i,l in enumerate(L):
  inp+=['-i',f"audio/{l['id']}.mp3"]
  f=f"[{i}:a]aresample=48000"
  if l.get('pitch'): f+=f",rubberband=pitch={2**(l['pitch']/12):.4f}:formant=preserved"
  vol=0.8 if l['id'] in('l11a','l11b') else 1.0
  f+=f",volume={vol},adelay={int(l['at']*1000)}:all=1[a{i}]";flt.append(f)
  a=json.load(open(f"audio/{l['id']}.align.json"))
  ch,st,en=a['characters'],a['character_start_times_seconds'],a['character_end_times_seconds']
  w,ws=' ',None
  cur=''
  for c,s,e in zip(ch,st,en):
    if c.isspace():
      if cur: words.append({'line':l['id'],'w':cur,'s':round(l['at']+ws,3),'e':round(l['at']+we,3)});cur=''
    else:
      if not cur: ws=s
      cur+=c;we=e
  if cur: words.append({'line':l['id'],'w':cur,'s':round(l['at']+ws,3),'e':round(l['at']+we,3)})
flt.append(''.join(f'[a{i}]' for i in range(len(L)))+f"amix=inputs={len(L)}:normalize=0,apad,atrim=0:60,alimiter=limit=0.89[out]")
subprocess.run(['ffmpeg','-y','-v','error',*inp,'-filter_complex',';'.join(flt),'-map','[out]','-ar','48000','build/voiceover.wav'],check=True)
json.dump(words,open('build/words.json','w'),ensure_ascii=False,indent=0)
# SRT: one cue per line (l11b merged into l11a), max 2 lines ~32 chars
def ts(t):h=int(t//3600);m=int(t%3600//60);s=t%60;return f"{h:02}:{m:02}:{int(s):02},{int(round((s%1)*1000)):03}"
cues=[]
for l in L:
  if l['id']=='l11b': continue
  ws=[w for w in words if w['line']==l['id']];txt=l.get('sub') or ' '.join(w['w'] for w in ws)
  if len(txt)>30:
    parts=txt.split(' ');best=min(range(1,len(parts)),key=lambda k:abs(len(' '.join(parts[:k]))-len(txt)/2))
    txt=' '.join(parts[:best])+'\n'+' '.join(parts[best:])
  cues.append((ws[0]['s'],ws[-1]['e']+0.35,txt))
cues=[(s,min(e,cues[i+1][0]-0.05) if i+1<len(cues) else e,t) for i,(s,e,t) in enumerate(cues)]
with open('build/freken_bok_subtitles.srt','w') as f:
  for i,(s,e,t) in enumerate(cues,1): f.write(f"{i}\n{ts(s)} --> {ts(e)}\n{t}\n\n")
print(len(words),'words',len(cues),'cues')
