import json,base64,urllib.request,sys
text=open('out/narration_kk.txt').read().strip()
body=json.dumps({"text":text,"model_id":"eleven_v4","language_code":"kk","voice_settings":{"stability":0.5,"similarity_boost":0.8,"style":0.2}}).encode()
req=urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/KMUIPdxghSWOUWRT4NLe/with-timestamps?output_format=mp3_44100_192",data=body,headers={"xi-api-key":"proxy-injected","Content-Type":"application/json"})
try: d=json.load(urllib.request.urlopen(req,timeout=600))
except urllib.error.HTTPError as e: print(e.code,e.read()[:500]); sys.exit(1)
open('out/narration.mp3','wb').write(base64.b64decode(d['audio_base64']))
al=d['alignment'];words=[];cur='';s=e=None
for c,a,b in zip(al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']):
    if c.isspace():
        if cur: words.append({"text":cur,"start":s,"end":e}); cur=''
        continue
    if not cur: s=a
    cur+=c; e=b
if cur: words.append({"text":cur,"start":s,"end":e})
json.dump(words,open('out/words.json','w'),ensure_ascii=False,indent=0)
print(len(words),'words; end',words[-1]['end'])
