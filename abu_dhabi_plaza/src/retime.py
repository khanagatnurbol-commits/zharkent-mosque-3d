import json, subprocess
W=json.load(open('words.json'))
# sentence starts (word index)
starts=[i for i,w in enumerate(W) if i==0 or W[i-1]['w'][-1] in '.?!']
print(len(starts),[W[i]['w'] for i in starts])
# gap AFTER sentence k (seconds)
GAP={1:1.2,2:1.5,3:2.5,4:0.8,5:2.0,7:2.2,9:0.8,10:0.8,11:0.8,13:1.2}
DUR=89.8
off=[];acc=0
for k in range(len(starts)): off.append(acc); acc+=GAP.get(k,0)
# assign sentence per word
sent=[0]*len(W)
for k,s in enumerate(starts):
    for i in range(s,len(W)): sent[i]=k
NW=[dict(w,s=round(w['s']+off[sent[i]],3),e=round(w['e']+off[sent[i]],3)) for i,w in enumerate(W)]
# audio cut points: midpoint between prev end and sentence start
cuts=[0.0]+[ (W[s-1]['e']+W[s]['s'])/2 for s in starts[1:] ]+[None]
parts=[]; fc=[]
for k in range(len(starts)):
    a=cuts[k]; b=cuts[k+1]
    trim=f"atrim=start={a}"+(f":end={b}" if b else "")
    fc.append(f"[0:a]{trim},asetpts=PTS-STARTPTS,adelay={int((a+off[k])*1000)}|{int((a+off[k])*1000)}[p{k}]")
    parts.append(f"[p{k}]")
fc.append("".join(parts)+f"amix=inputs={len(parts)}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[o]")
subprocess.run(['ffmpeg','-v','error','-y','-i','voice.mp3','-filter_complex',';'.join(fc),'-map','[o]','-ac','2','-ar','44100','voice2.wav'],check=True)
N=[NW[s]['s'] for s in starts]
S={'hook':[0,N[2]-.06],'geo':[N[2]-.06,N[3]-.06],'found':[N[3]-.06,N[5]-.06],'under':[N[5]-.06,N[6]-.06],
   'rise':[N[6]-.06,N[8]-.06],'wind':[N[8]-.06,N[10]-.06],'inside':[N[10]-.06,N[12]-.06],'comp':[N[12]-.06,N[14]-.06],'fin':[N[14]-.06,DUR]}
def wt(p,after=0):
    for w in NW:
        if w['s']>=after and w['w'].lower().strip('«»,.?!—').startswith(p): return w['s']
CL=[{'id':'aerial','start':S['geo'][0]+2.5,'end':S['geo'][1],'label':'Нақты фото · AI анимация'},
    {'id':'ai_piling','start':S['found'][0],'end':N[4]-.25,'label':'AI иллюстрация'},
    {'id':'ai_parking','start':S['under'][0]+3.5,'end':S['under'][1],'label':'AI иллюстрация'},
    {'id':'street_day','start':wt('тағы',N[7])-.2,'end':S['rise'][1],'label':'Нақты фото · AI анимация'},
    {'id':'street_night','start':S['fin'][0],'end':S['fin'][0]+5,'label':'Нақты фото · AI анимация'}]
for c in CL: print(c['id'],round(c['start'],2),round(c['end']-c['start'],2))
# chunks
chunks=[];cur=[]
def flush():
    global cur
    if cur: chunks.append(cur); cur=[]
for i,w in enumerate(NW):
    if cur and len(' '.join(x['w'] for x in cur+[w]))>40: flush()
    cur.append(dict(w,i=i))
    if w['w'][-1] in '.?!' or (w['w'][-1] in ',—' and len(' '.join(x['w'] for x in cur))>18): flush()
flush()
out=[]
for k,c in enumerate(chunks):
    s=c[0]['s']; e=chunks[k+1][0]['s'] if k+1<len(chunks) else c[-1]['e']+0.8
    e=min(e,c[-1]['e']+0.7); words=[x['w'] for x in c]; txt=' '.join(words)
    if len(txt)>22:
        b=min(range(1,len(words)),key=lambda j:abs(len(' '.join(words[:j]))-len(' '.join(words[j:])))); lines=[words[:b],words[b:]]
    else: lines=[words]
    out.append({'s':s,'e':e,'first':c[0]['i'],'lines':[[(x,c[0]['i']+sum(len(l) for l in lines[:li])+j) for j,x in enumerate(l)] for li,l in enumerate(lines)]})
json.dump({'words':NW,'chunks':out,'S':S,'clips':CL,'DUR':DUR},open('timing.json','w'),ensure_ascii=False)
def ts(t):
    ms=int(round(t*1000));return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"
with open('abu_dhabi_plaza_subtitles.srt','w') as f:
    for k,c in enumerate(out): f.write(f"{k+1}\n{ts(c['s'])} --> {ts(c['e'])}\n"+'\n'.join(' '.join(x for x,_ in l) for l in c['lines'])+"\n\n")
print({k:[round(a,2),round(b,2)] for k,(a,b) in S.items()})
