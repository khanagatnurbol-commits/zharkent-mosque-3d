import json,base64,urllib.request,sys,os
V='KMUIPdxghSWOUWRT4NLe'
N=json.load(open('audio/narration.json'))
only=set(sys.argv[1:])
for i,s in enumerate(N):
  if only and s['id'] not in only: continue
  body={"text":s['text'],"model_id":"eleven_v4","language_code":"kk",
        "voice_settings":{"stability":0.5,"similarity_boost":0.8,"style":0.0,"use_speaker_boost":True}}
  if i>0: body["previous_text"]=N[i-1]['text']
  if i<len(N)-1: body["next_text"]=N[i+1]['text']
  r=urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_192',
     data=json.dumps(body).encode(),headers={'xi-api-key':'proxy-injected','Content-Type':'application/json'})
  d=json.load(urllib.request.urlopen(r,timeout=300))
  open(f"audio/{s['id']}.mp3",'wb').write(base64.b64decode(d['audio_base64']))
  json.dump(d.get('alignment'),open(f"audio/{s['id']}.align.json",'w'),ensure_ascii=False)
  a=d['alignment']; print(s['id'],'dur',a['character_end_times_seconds'][-1])
