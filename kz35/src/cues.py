import json
S=json.load(open('src/script.json'))
OFF={'hook':0.05,'metro':8.4,'koksaray':22.4,'moinak':32.4,'rail':42.4,'bakad':51.5,'semey':60.4,'bukh':69.4,'mosque':79.4,'adp':88.4,'lrt':97.4,'final':111.25}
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
json.dump({'off':OFF,'cues':cues},open('web/cues.json','w'),ensure_ascii=False,indent=0)
def ts(x):
    h=int(x//3600);m=int(x%3600//60);s=x%60; return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s-int(s))*1000)):03d}"
with open('out/kz35_10_qurylys.srt','w') as f:
    for i,c in enumerate(cues,1): f.write(f"{i}\n{ts(c['s'])} --> {ts(c['e'])}\n"+'\n'.join(c['lines'])+"\n\n")
for c in cues: print('%.2f-%.2f'%(c['s'],c['e']),' / '.join(c['lines']))
