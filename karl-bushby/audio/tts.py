import json,base64,sys,urllib.request,os
text=open('audio/script_kk.txt',encoding='utf-8').read().strip()
body={"text":text,"model_id":"eleven_v4","language_code":"kk",
 "voice_settings":{"stability":0.45,"similarity_boost":0.85,"style":0.35,"use_speaker_boost":True,"speed":float(sys.argv[2]) if len(sys.argv)>2 else 1.0}}
req=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{os.environ['ELEVENLABS_VOICE_ID']}/with-timestamps?output_format=mp3_44100_192",
 data=json.dumps(body).encode(),headers={"xi-api-key":"proxy-injected","Content-Type":"application/json"})
try: r=json.load(urllib.request.urlopen(req,timeout=300))
except urllib.error.HTTPError as e: print(e.code,e.read()[:500]); sys.exit(1)
out=sys.argv[1]
open(out+'.mp3','wb').write(base64.b64decode(r['audio_base64']))
json.dump(r['alignment'],open(out+'.align.json','w'),ensure_ascii=False)
print('chars',len(text),'end',r['alignment']['character_end_times_seconds'][-1])
