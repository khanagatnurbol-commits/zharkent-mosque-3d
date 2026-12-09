import json, base64, urllib.request, sys
H={'xi-api-key':'proxy-injected','Content-Type':'application/json'}
VOICE='KMUIPdxghSWOUWRT4NLe'
sc=json.load(open('/home/user/zharkent-mosque-3d/tauelsizdik-1814/script.json'))
SEP='\n\n'
text=SEP.join(s['text'] for s in sc)
sub=json.load(urllib.request.urlopen(urllib.request.Request('https://api.elevenlabs.io/v1/user/subscription',headers=H)))
left=sub['character_limit']-sub['character_count']; print('chars',len(text),'left',left)
if left<len(text): sys.exit('LIMIT')
body={'text':text,'model_id':'eleven_v4','language_code':'kk','output_format':'mp3_44100_128'}
r=urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128',data=json.dumps(body).encode(),headers=H)
d=json.load(urllib.request.urlopen(r,timeout=600))
out='/root/video/public/1814/vo/'
open(out+'vo.mp3','wb').write(base64.b64decode(d['audio_base64']))
al=d.get('normalized_alignment') or d['alignment']; al=d['alignment']
ch,st,en=al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']
# words
words=[];cur=None
for i,c in enumerate(ch):
    if c.strip()=='' :
        if cur: words.append(cur); cur=None
        continue
    if cur is None: cur={'text':'','start':st[i],'end':en[i],'i':i}
    cur['text']+=c; cur['end']=en[i]
if cur: words.append(cur)
# scenes by char offsets
scenes=[];pos=0
for s in sc:
    a=pos;b=pos+len(s['text']);pos=b+len(SEP)
    ws=[w for w in words if a<=w['i']<b]
    scenes.append({'id':s['id'],'start':ws[0]['start'],'end':ws[-1]['end'],'words':[{k:w[k] for k in('text','start','end')} for w in ws]})
json.dump({'duration':en[-1],'scenes':scenes},open(out+'words.json','w'),ensure_ascii=False,indent=1)
for s in scenes: print(s['id'],round(s['start'],2),round(s['end'],2))
