import json
a=json.load(open('audio/voice_v1.align.json'))
ch,st,en=a['characters'],a['character_start_times_seconds'],a['character_end_times_seconds']
words=[];cur='';s=None;e=None
for c,a1,b1 in zip(ch,st,en):
    if c.isspace():
        if cur: words.append({'w':cur,'s':s,'e':e}); cur=''
        if c=='\n': words.append({'w':'\n','s':a1,'e':b1})
        continue
    if not cur: s=a1
    cur+=c; e=b1
if cur: words.append({'w':cur,'s':s,'e':e})
json.dump(words,open('public/words.json','w'),ensure_ascii=False,indent=0)
# sentences
line=[];out=[]
for w in words:
    if w['w']=='\n':
        out.append(line);line=[];continue
    line.append(w)
out.append(line)
for l in out: print(f"{l[0]['s']:6.2f}-{l[-1]['e']:6.2f} {' '.join(x['w'] for x in l)[:70]}")
