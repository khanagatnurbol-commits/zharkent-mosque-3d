# Бір жолды жеке озвучкалау (ауыстырылған тұлға үшін): python3 src/tts_line.py <id> "<мәтін>" "<алдыңғы>" "<келесі>"
import json,base64,urllib.request,sys
lid,text,prev,nxt=sys.argv[1:5]
body=dict(text=text,model_id="eleven_v4",language_code="kk",previous_text=prev,next_text=nxt,
          voice_settings=dict(stability=0.55,similarity_boost=0.8,style=0.2,use_speaker_boost=True))
req=urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/KMUIPdxghSWOUWRT4NLe/with-timestamps?output_format=mp3_44100_192",
    data=json.dumps(body).encode(),headers={"xi-api-key":"proxy-injected","Content-Type":"application/json"})
r=json.load(urllib.request.urlopen(req,timeout=300))
open(f'assets/audio/line_{lid}.mp3','wb').write(base64.b64decode(r['audio_base64']))
json.dump(dict(text=text,alignment=r['alignment']),open(f'assets/audio/line_{lid}.json','w'),ensure_ascii=False)
print('ok',r['alignment']['character_end_times_seconds'][-1])
