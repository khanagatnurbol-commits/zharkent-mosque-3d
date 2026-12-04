# Субтитр: экрандағы мәтін (сандармен), уақыты — сөздердің words.json белгілерінен
import json,re
D={'s1':"Сағат екеуінде де 15:17. Аршатыда Күн батып барады. Сайқында батуға әлі 2 сағат 40 минуттай бар. Неге?",
's3':"Батыс пен шығыстың арасы — шамамен 41°. Бойлықтың әр градусы күн талтүсін 4 минутқа жылжытады. Ал ендік қыста күннің ұзақтығына әсер етеді. Картадағы ел ортасы — Ұлытау маңында. UTC+5-тің тірек меридианы — 75° шығыс бойлық.",
's4':"2024 жылғы 1 наурызда Қазақстан ортақ UTC+5-ке көшті. Астана сағаты 1 сағатқа кері жылжыды. Ақтау сол уақытпен жүре берді. Содан бір күн батуы сағатта 1 сағат ертерек көрінді.",
's2f':"Қыста Жеңісте күн жарығы Виноградовкаға қарағанда 2 сағаттан ұзақ."}
N=json.load(open('audio/narration.json')); W=json.load(open('audio/words.json'))
sent=lambda x:[s.strip() for s in re.findall(r'[^.?!]+[.?!]',x)]
MAX=32
def lines(s):
  out=[];cur=''
  for w in s.split():
    if cur and len(cur)+1+len(w)>MAX: out.append(cur);cur=w
    else: cur=(cur+' '+w).strip()
  out.append(cur)
  if len(out)>1 and len(out[-1])<8:
    p=out[-2].split(); out[-1]=p[-1]+' '+out[-1]; out[-2]=' '.join(p[:-1])
  return out
cues=[]
for seg in N:
  ws=[w for w in W if w['seg']==seg['id']]
  sp=sent(seg['text']); dp=sent(D.get(seg['id'],seg['text'])); assert len(sp)==len(dp),seg['id']
  k=0
  for s,d in zip(sp,dp):
    n=len(s.split()); grp=ws[k:k+n]; k+=n
    t0,t1=grp[0]['s'],grp[-1]['e']
    L=lines(d); chunks=[L[i:i+2] for i in range(0,len(L),2)]
    if len(chunks)>1 and len(chunks[-1])==1 and len(chunks[-1][0])<16:
      chunks[-1].insert(0,chunks[-2].pop())
    tot=sum(len(' '.join(c)) for c in chunks); acc=0
    for c in chunks:
      a=t0+(t1-t0)*acc/tot; acc+=len(' '.join(c)); b=t0+(t1-t0)*acc/tot
      cues.append({'s':round(a,2),'e':round(b,2),'lines':c})
# үзілістерде сәл ұзарту
for i,c in enumerate(cues):
  nxt=cues[i+1]['s'] if i+1<len(cues) else 80
  c['e']=round(min(nxt-0.04,c['e']+0.35),2)
json.dump(cues,open('audio/subs.json','w'),ensure_ascii=False,indent=0)
for c in cues: print(c['s'],c['e'],' / '.join(c['lines']))
