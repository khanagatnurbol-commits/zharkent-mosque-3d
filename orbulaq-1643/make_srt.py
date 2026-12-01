import json,re
w=json.load(open('/root/video/orbulaq/audio/captions.json'))
def rest(i):
    n=0
    for j in range(i,len(w)):
        n+=len(w[j]['text'])+1
        if re.search(r'[.?!]$',w[j]['text']): break
    return n
groups=[];cur=[];ln=0
for i,x in enumerate(w):
    prev=w[i-1] if i else None
    sb=bool(prev and re.search(r'[.?!]$',prev['text']))
    pause=bool(prev and x['start']-prev['end']>0.5)
    r=rest(i)
    too=ln+len(x['text'])+1>40 and not (r<=20 and ln+r<=52)
    comma=bool(prev and re.search(r'[,:;—]$',prev['text']) and ln>24 and r>20)
    if cur and (too or sb or pause or comma): groups.append(cur);cur=[];ln=0
    cur.append(x);ln+=len(x['text'])+1
if cur:groups.append(cur)
def ts(t):
    ms=int(round(t*1000));return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
out=[]
for i,g in enumerate(groups):
    st=max(0,g[0]['start']-0.08);en=g[-1]['end']+0.25
    if i+1<len(groups):en=min(en,groups[i+1][0]['start']-0.1)
    words=' '.join(x['text'] for x in g).split();half=len(' '.join(words))/2;l1=[]
    while words and len(' '.join(l1+[words[0]]))<=half+4:l1.append(words.pop(0))
    out.append(f"{i+1}\n{ts(st)} --> {ts(en)}\n{' '.join(l1)}"+(f"\n{' '.join(words)}" if words else '')+"\n")
open('/root/video/orbulaq/deliver/ORBULAQ_1643_SUBTITLES.srt','w').write('\n'.join(out))
print(len(groups),max(len(' '.join(x['text'] for x in g)) for g in groups))
print('\n'.join(out[:4]))
