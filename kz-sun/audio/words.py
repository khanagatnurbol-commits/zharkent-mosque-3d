import json
N=json.load(open('audio/narration.json'))
P={'s1':(0.4,1),'s2a':(9.2,1),'s2b':(11.6,1),'s2c':(14.8,1),'s2d':(18.0,1),'s2e':(21.2,1),'s2f':(23.1,1),
   's3':(28.0,1.04),'s4':(45.2,1.04),'s5':(59.1,1),'s6':(70.4,1)}
words=[]
for s in N:
  s['start'],s['tempo']=P[s['id']]
  a=json.load(open(f"audio/{s['id']}.align.json")); k=1/s['tempo']
  ch,st,en=a['characters'],a['character_start_times_seconds'],a['character_end_times_seconds']
  cur=''
  for c,b,e in list(zip(ch,st,en))+[(' ',0,0)]:
    if c.isspace():
      if cur: words.append({'seg':s['id'],'w':cur,'s':round(s['start']+t0*k,3),'e':round(s['start']+pe*k,3)});cur=''
      continue
    if not cur:t0=b
    cur+=c;pe=e
  s['end']=round(s['start']+en[-1]*k,3)
  print(s['id'],s['start'],'->',s['end'])
json.dump(N,open('audio/narration.json','w'),ensure_ascii=False,indent=1)
json.dump(words,open('audio/words.json','w'),ensure_ascii=False,indent=0)
