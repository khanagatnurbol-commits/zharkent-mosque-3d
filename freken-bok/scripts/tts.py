# ElevenLabs TTS with timestamps; key is proxy-injected.
import json,sys,base64,urllib.request,os
P=os.path.dirname(os.path.abspath(__file__))+'/..'
L=json.load(open(P+'/storyboard/lines.json'));only=set(sys.argv[1:])
for l in L:
  if only and l['id'] not in only: continue
  out=f"{P}/audio/{l['id']}.mp3"
  if os.path.exists(out) and not only: continue
  body=json.dumps({"text":l['text'],"model_id":"eleven_v4","language_code":"kk",
    "voice_settings":{"stability":0.4,"similarity_boost":0.8,"style":0.5}}).encode()
  r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{l['voice']}/with-timestamps?output_format=mp3_44100_128",
    data=body,headers={"xi-api-key":"proxy-injected","Content-Type":"application/json"})
  try: d=json.load(urllib.request.urlopen(r))
  except urllib.error.HTTPError as e: print(l['id'],e.code,e.read()[:300]);sys.exit(1)
  open(out,'wb').write(base64.b64decode(d['audio_base64']))
  json.dump(d['alignment'],open(out.replace('.mp3','.align.json'),'w'),ensure_ascii=False)
  print('ok',l['id'])
