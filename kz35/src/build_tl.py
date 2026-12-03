import json,subprocess
TEMPO=0.955
W=json.load(open('audio/words.json'))
BEAT=0.534/TEMPO; PH=0.303/TEMPO; PS=PH+28*BEAT; D=4*BEAT; N=35
pair_t=lambda i: PS+i*D
segs=[];cur=[]
for i,w in enumerate(W):
    cur.append(i); nxt=W[i+1] if i+1<len(W) else None
    if nxt is None or nxt['p']!=w['p'] or (w['p']==3 and w['w'].endswith('.')): segs.append(cur); cur=[]
targets=[0.4,8.8,15.4,pair_t(0)+0.4,pair_t(3)+0.2,pair_t(10)+0.2,None,pair_t(13)+0.2,pair_t(18)+0.2,pair_t(23)+0.2,None,pair_t(29)+0.2,None,PS+N*D+0.3,None]
place=[];prev=0
for s,tg in zip(segs,targets):
    a=W[s[0]]['s']-0.03; b=W[s[-1]]['e']+0.05; t=max(tg or 0, prev+0.3)
    place.append(dict(a=round(a,3),b=round(b,3),t=round(t,3),words=s)); prev=t+(b-a)
    print(f'seg {len(place)-1}: {t:6.2f}->{prev:6.2f}')
END=105.0; assert prev<END-1.5
subs=[]
for pl in place:
    off=pl['t']-pl['a']; line=[]
    for j in pl['words']:
        w=W[j]; line.append(w); txt=' '.join(x['w'] for x in line)
        if (w['w'][-1] in '.?!,' and len(txt)>14) or len(txt)>30 or j==pl['words'][-1]:
            subs.append(dict(s=round(line[0]['s']+off,3),e=round(line[-1]['e']+off+0.15,3),t=txt)); line=[]
for s in subs:
    s['t']=s['t'].replace('Бір мың тоғыз жүз тоқсан бірінші','1991').replace('он алтыншы','16').replace('отыз бес','35').replace('Отыз бес','35')
for a,b in zip(subs,subs[1:]): a['e']=min(a['e'],b['s']-0.02)
json.dump(dict(BEAT=BEAT,PS=PS,D=D,N=N,END=END,place=place,subs=subs),open('timeline.json','w'),ensure_ascii=False,indent=1)
print('PS',round(PS,2),'D',round(D,3),'pairs end',round(PS+N*D,2))
fl=[]
for k,p in enumerate(place):
    fl.append(f"[0:a]atrim={p['a']}:{p['b']},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={p['b']-p['a']-0.04:.3f}:d=0.04,adelay={int(p['t']*1000)}|{int(p['t']*1000)}[v{k}]")
n=len(place)
fl+=[''.join(f'[v{k}]' for k in range(n))+f"amix=inputs={n}:normalize=0,apad=whole_dur=105,atrim=0:105[voice]","[voice]asplit=2[vo][sc]",
 f"[1:a]atempo={TEMPO},atrim=0:105,volume=0.5,afade=t=out:st=102.5:d=2.5[mu]","[mu][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350[duck]",
 "[vo][duck]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[out]"]
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','audio/voice.mp3','-i','audio/music.mp3','-filter_complex',';'.join(fl),'-map','[out]','-ar','48000','-c:a','aac','-b:a','256k','audio/mix.m4a'],check=True)
print('audio ok')
