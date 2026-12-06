import json,re,subprocess
S=json.load(open('src/script.json'))
APP={'metro':12,'koksaray':25.3,'moinak':35.2,'rail':45.4,'bakad':54.4,'semey':62.6,'bukh':72.0,'mosque':81.6,'adp':90.4,'lrt':101}  # tMapEnd (old)
OFF0={'hook':0.05,'metro':8.4,'koksaray':22.4,'moinak':32.4,'rail':42.4,'bakad':51.5,'semey':60.4,'bukh':69.4,'mosque':79.4,'adp':88.4,'lrt':97.4,'final':111.25}
MAXL=28
dur=lambda i:float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'audio/{i}.mp3']))
D={s['id']:dur(s['id']) for s in S}
SEG=[s for s in S if s['id'] in OFF0]
OFF={'intro':0.35}; I=round(0.35+D['intro']+0.35,2); n=I; warp=[]
def piece(i,a,b,L):
    global n; warp.append({'id':i,'t0':a,'t1':b,'n0':round(n,4),'n1':round(n+L,4)}); n+=L
for s in SEG:
    i,a,b=s['id'],s['t0'],s['t1']
    if i in APP:
        m=APP[i]
        A=max(m-a, 0.45+D[i+'_o']+0.9)          # map phase: location first, order + start year spoken
        OFF[i+'_o']=round(n+0.45,3); piece(i,a,m,A)
        B=max(b-m, 0.2+D[i]+0.8)                 # build phase: the facts
        OFF[i]=round(n+0.2,3); piece(i,m,b,B)
    else:
        OFF[i]=round(n+(OFF0[i]-a),3); piece(i,a,b,b-a)
TOTAL=round(n,3)
for w in warp: print(w['id'],'%.2f-%.2f (old %.1f-%.1f)'%(w['n0'],w['n1'],w['t0'],w['t1']))
print('TOTAL',TOTAL)
OEND={k[:-2]:round(OFF[k]+D[k],3) for k in OFF if k.endswith('_o')}
json.dump({'I':I,'T':TOTAL,'warp':warp,'off':OFF,'oend':OEND},open('web/timing.json','w'),indent=0)
cues=[]
def tokens(text,W):
    # display tokens: {disp|spoken} groups map several spoken words onto display words
    out=[];k=0
    for m in re.finditer(r'\{([^|}]*)\|([^}]*)\}|(\S+)',text):
        if m.group(3) and all(ch in ':.,' for ch in m.group(3)):
            out[-1]['w']+=m.group(3)
        elif m.group(3):
            out.append({'w':m.group(3),'s':W[k]['s'],'e':W[k]['e']});k+=1
        else:
            d=m.group(1).split();sp=len(m.group(2).split())
            # trailing punctuation glued after the group (e.g. "}:") belongs to the next plain token
            for j,dw in enumerate(d):
                a=k+j*sp//len(d);b=k+(j+1)*sp//len(d)-1
                out.append({'w':dw,'s':W[a]['s'],'e':W[b]['e']})
            k+=sp
    assert k==len(W),(text,k,len(W))
    return out
for s in S:
    if s['id']=='intro': continue
    W=json.load(open(f"audio/{s['id']}.words.json")); o=OFF[s['id']]
    txt=re.sub(r'\}([:.,])',r'} \1',s['text'])  # split glued punctuation into own token
    ws=tokens(txt,W) if '{' in s['text'] else None
    if ws is None:
        toks=s['text'].split(); assert len(toks)==len(W),(s['id'],len(toks),len(W))
        ws=[{'w':t,'s':w['s'],'e':w['e']} for t,w in zip(toks,W)]
    # re-glue lone punctuation tokens
    g=[]
    for w in ws:
        if w['w'] in (':','.',',') and g: g[-1]['w']+=w['w']
        else: g.append(w)
    ws=g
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
            sc=max(L(ch[:i]),L(ch[i:]))+(0 if ch[i-1]['w'][-1] in ',:' else 3)
            if best is None or sc<best[0]: best=(sc,i)
        i=best[1]; return [' '.join(x['w'] for x in ch[:i]),' '.join(x['w'] for x in ch[i:])]
    for se in sents:
        nn=1
        while L(se)/nn>2*MAXL-6: nn+=1
        chunks=[];rest=se
        for k in range(nn,1,-1):
            target=L(rest)/k; best=None
            for i in range(1,len(rest)):
                d=abs(L(rest[:i])-target)-(6 if rest[i-1]['w'][-1] in ',:' else 0)
                if rest[i]['w'] in ('—','–'): continue
                if L(rest[:i])>2*MAXL-2: break
                if best is None or d<best[0]: best=(d,i)
            chunks.append(rest[:best[1]]); rest=rest[best[1]:]
        chunks.append(rest)
        for ch in chunks:
            cues.append({'s':round(ch[0]['s']+o,3),'e':round(ch[-1]['e']+o,3),'lines':lines_of(ch),'seg':s['id'],
                 'words':[{'w':w['w'],'s':round(w['s']+o,3),'e':round(w['e']+o,3)} for w in ch]})
cues.sort(key=lambda c:c['s'])
for i,c in enumerate(cues):
    nxt=cues[i+1]['s'] if i+1<len(cues) else TOTAL
    c['e']=round(min(c['e']+0.5,nxt-0.04),3)
cues.insert(0,{'s':0.3,'e':round(I-0.05,3),'lines':['Тәуелсіздіктің 35 жылы.','Қазақстанды өзгерткен 10 құрылыс'],'seg':'intro','words':[],'title':True})
json.dump({'off':OFF,'cues':cues},open('web/cues.json','w'),ensure_ascii=False,indent=0)
def ts(x):
    h=int(x//3600);m=int(x%3600//60);s=x%60; return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s-int(s))*1000)):03d}"
with open('out/kz35_10_qurylys.srt','w') as f:
    for i,c in enumerate(cues,1): f.write(f"{i}\n{ts(c['s'])} --> {ts(c['e'])}\n"+'\n'.join(c['lines'])+"\n\n")
for c in cues[:12]: print('%.2f-%.2f'%(c['s'],c['e']),' / '.join(c['lines']))
