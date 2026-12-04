# Озвучка: ElevenLabs /with-timestamps, бір сұраныспен бүкіл мәтін. Кілт — proxy-injected.
import json,base64,urllib.request
L=json.load(open('data/lines.json'))
text="\n\n".join(l.get('tts',l['text']) for l in L)
body=dict(text=text,model_id="eleven_v4",language_code="kk",
          voice_settings=dict(stability=0.55,similarity_boost=0.8,style=0.2,use_speaker_boost=True))
req=urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/KMUIPdxghSWOUWRT4NLe/with-timestamps?output_format=mp3_44100_192",
    data=json.dumps(body).encode(),headers={"xi-api-key":"proxy-injected","Content-Type":"application/json"})
r=json.load(urllib.request.urlopen(req,timeout=900))
open('assets/audio/narration_raw.mp3','wb').write(base64.b64decode(r['audio_base64']))
json.dump(dict(text=text,alignment=r['alignment']),open('assets/audio/alignment.json','w'),ensure_ascii=False)
print('ok', r['alignment']['character_end_times_seconds'][-1])
