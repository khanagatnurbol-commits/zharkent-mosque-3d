import json
S=json.load(open('src/script.json'))
import subprocess
OFF0={'hook':0.05,'metro':8.4,'koksaray':22.4,'moinak':32.4,'rail':42.4,'bakad':51.5,'semey':60.4,'bukh':69.4,'mosque':79.4,'adp':88.4,'lrt':97.4,'final':111.25}
dur=lambda i:float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'audio/{i}.mp3']))
SEG=[(s['id'],s['t0'],s['t1']) for s in S if s['id']!='intro']
INTRO_V=0.35; I=round(INTRO_V+dur('intro')+0.35,2)
D={i:dur(i) for i,_,_ in SEG}
slack={i:max(0,(b-a)-((OFF0[i]-a)+D[i])-0.3) for i,a,b in SEG}
c=I/sum(slack.values())
warp=[];n=I;OFF={'intro':INTRO_V}
for i,a,b in SEG:
    L=b-a; nl=L-c*slack[i]; k=nl/L
    o=n+(OFF0[i]-a)*k+D[i]*(1-k)/2   # centre voice drift
    o=min(o,n+nl-D[i]-0.12)
    OFF[i]=round(o,3); warp.append({'id':i,'t0':a,'t1':b,'n0':round(n,4),'n1':round(n+nl,4)}); n+=nl
    print(i,'k=%.3f'%k,'new %.2f-%.2f voice %.2f-%.2f'%(warp[-1]['n0'],warp[-1]['n1'],o,o+D[i]))
assert abs(n-120)<1e-6
json.dump({'I':I,'warp':warp,'off':OFF},open('web/timing.json','w'),indent=0)
S=[s for s in S if s['id']!='intro']
MAXL=28
cues=[]
for s in S:
    W=json.load(open(f"audio/{s['id']}.words.json")); o=OFF[s['id']]
    # display words: restore original text tokens (same split)
    toks=s['text'].split()
    assert len(toks)==len(W),(s['id'],len(toks),len(W))
    ws=[{'w':t,'s':w['s'],'e':w['e']} for t,w in zip(toks,W)]
    sents=[];cur=[]
    for w in ws:
        cur.append(w)
        if w['w'][-1] in '.?!': sents.append(cur);cur=[]
    if cur: sents.append(cur)
    L=lambda ws:len(' '.join(x['w'] for x in ws))
    def lines_of(ch):
        if L(ch)<=MAXL: return [' '.join(x['w'] for x in ch)]
        best=None
        for i in range(1,len(ch)):
            if ch[i]['w'] in ('—','–'): continue
            sc=max(L(ch[:i]),L(ch[i:]))+(0 if ch[i-1]['w'][-1] in ',' else 3)
            if best is None or sc<best[0]: best=(sc,i)
        i=best[1]; return [' '.join(x['w'] for x in ch[:i]),' '.join(x['w'] for x in ch[i:])]
    for se in sents:
        n=1
        while L(se)/n>2*MAXL-6: n+=1
        # split into n chunks balanced, prefer comma
        chunks=[];rest=se
        for k in range(n,1,-1):
            target=L(rest)/k; best=None
            for i in range(1,len(rest)):
                d=abs(L(rest[:i])-target)-(6 if rest[i-1]['w'][-1]==',' else 0)
                if rest[i]['w'] in ('—','–'): continue
                if L(rest[:i])>2*MAXL-2: break
                if best is None or d<best[0]: best=(d,i)
            chunks.append(rest[:best[1]]); rest=rest[best[1]:]
        chunks.append(rest)
        for ch in chunks:
            cues.append({'s':round(ch[0]['s']+o,3),'e':round(ch[-1]['e']+o,3),'lines':lines_of(ch),'seg':s['id'],
                 'words':[{'w':w['w'],'s':round(w['s']+o,3),'e':round(w['e']+o,3)} for w in ch]})
# extend cue ends to next start (max +0.6s), no overlap
for i,c in enumerate(cues):
    nxt=cues[i+1]['s'] if i+1<len(cues) else 120
    c['e']=round(min(c['e']+0.5,nxt-0.04),3)
cues.insert(0,{'s':0.3,'e':round(I-0.05,3),'lines':['Тәуелсіздіктің 35 жылы.','Қазақстанды өзгерткен 10 құрылыс'],'seg':'intro','words':[],'title':True})
json.dump({'off':OFF,'cues':cues},open('web/cues.json','w'),ensure_ascii=False,indent=0)
def ts(x):
    h=int(x//3600);m=int(x%3600//60);s=x%60; return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s-int(s))*1000)):03d}"
with open('out/kz35_10_qurylys.srt','w') as f:
    for i,c in enumerate(cues,1): f.write(f"{i}\n{ts(c['s'])} --> {ts(c['e'])}\n"+'\n'.join(c['lines'])+"\n\n")
for c in cues: print('%.2f-%.2f'%(c['s'],c['e']),' / '.join(c['lines']))
