import json,sys,base64,urllib.request
text=open(sys.argv[1]).read().strip().replace('\n',' ')
speed=float(sys.argv[3]) if len(sys.argv)>3 else 1.0
body={"text":text,"model_id":"eleven_v4","language_code":"kk",
 "voice_settings":{"stability":0.55,"similarity_boost":0.8,"style":0.15,"use_speaker_boost":True,"speed":speed}}
req=urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/KMUIPdxghSWOUWRT4NLe/with-timestamps?output_format=mp3_44100_128",
 data=json.dumps(body).encode(),headers={"xi-api-key":"proxy-injected","Content-Type":"application/json"})
d=json.load(urllib.request.urlopen(req,timeout=600))
out=sys.argv[2]
open(out+'.mp3','wb').write(base64.b64decode(d['audio_base64']))
al=d.get('normalized_alignment') or d['alignment']
al=d['alignment']
ch,st,en=al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']
words=[];cur='';s=None
for c,a,b in zip(ch,st,en):
    if c.isspace():
        if cur: words.append({'text':cur,'start':s,'end':e}); cur=''
        continue
    if not cur: s=a
    cur+=c; e=b
if cur: words.append({'text':cur,'start':s,'end':e})
json.dump({'text':text,'words':words},open(out+'.words.json','w'),ensure_ascii=False,indent=1)
print('words',len(words),'dur',words[-1]['end'])
