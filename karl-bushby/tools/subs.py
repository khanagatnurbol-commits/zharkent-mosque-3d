import json,re
w=json.load(open('public/words.json'))
O=[0.5,11.5,24.9,33.2,37.9,47.8,53.0,63.3,70.0,76.0,81.4,85.0]
paras=[[]]
for x in w:
    if x['w']=='\n': paras.append([]); continue
    paras[-1].append(dict(x))
toks=[];clips=[]
for i,p in enumerate(paras):
    s0=p[0]['s']; c0=0 if i==0 else s0-0.06
    c1=(paras[i+1][0]['s']-0.06) if i+1<len(paras) else p[-1]['e']+0.3
    clips.append({'from':round(c0,3),'to':round(c1,3),'at':round(O[i]-(s0-c0),3)})
    for x in p: toks.append({'w':x['w'],'s':round(O[i]+x['s']-s0,3),'e':round(O[i]+x['e']-s0,3),'p':i})
MERGE=[('жиырма сегіз жылдан','28 жылдан'),('Мың тоғыз жүз тоқсан сегізінші жылы','1998 жылы'),('жиырма тоғыз жастағы','29 жастағы'),
('бес жүз доллар','500 доллар'),('он сегіз күн','18 күн'),('Екі мың алтыншы жылы','2006 жылы'),('он төрт күнде','14 күнде'),('екі жүз қырық шақырым','240 шақырым'),
('екі жүз сексен сегіз шақырымын','288 шақырымын'),('отыз бір күнде','31 күнде'),('Екі мың жиырма алтыншы жылғы екінші қарашада','2026 жылғы 2 қарашада'),
('Жиырма сегіз жыл.','28 жыл.'),('Елу мың шақырым.','50 000 шақырым.'),('Төрт құрлық.','4 құрлық.')]
GOLD=re.compile(r'\d|Карл|Бушби|Қазақстан|Каспий|Беринг|Дарьен|Ла-Манш|қамауда|ұсталды|құтқарылды|анасының|мақсат|жаяу|Панама|Ресейге|үйіңізге|жүзіп',re.I)
out=[];i=0
while i<len(toks):
    hit=None
    for src,dst in MERGE:
        n=len(src.split())
        if ' '.join(t['w'] for t in toks[i:i+n])==src: hit=(n,dst);break
    if hit:
        n,dst=hit; out.append({'w':dst,'s':toks[i]['s'],'e':toks[i+n-1]['e'],'p':toks[i]['p']}); i+=n
    else: out.append(toks[i]); i+=1
for t in out: t['g']=bool(GOLD.search(t['w']))
# chunk: max ~26 chars per line, 2 lines, break after punctuation
chunks=[];cur=[]
def L(c): return sum(len(t['w'])+1 for t in c)
for t in out:
    if cur and (t['p']!=cur[-1]['p'] or L(cur)+len(t['w'])>(50 if re.search(r'[.!?]$',t['w']) else 38) or re.search(r'[.!?]$',cur[-1]['w']) or (re.search(r'[,:–]$',cur[-1]['w']) and L(cur)>18)):
        chunks.append(cur);cur=[]
    cur.append(t)
chunks.append(cur)
subs=[]
for k,c in enumerate(chunks):
    end=c[-1]['e']+0.25
    if k+1<len(chunks): end=min(end+0.4,chunks[k+1][0]['s'])
    subs.append({'s':c[0]['s'],'e':round(end,3),'words':[{'w':t['w'],'s':t['s'],'g':t['g']} for t in c]})
json.dump({'subs':subs,'clips':clips,'tokens':out},open('public/subs.json','w'),ensure_ascii=False)
for s in subs: print(f"{s['s']:6.2f} {s['e']:6.2f} "+' '.join(('*' if x['g'] else '')+x['w'] for x in s['words']))
