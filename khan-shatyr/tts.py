import json,base64,urllib.request,sys
segs=json.load(open('segs.json'))
text=" ".join(segs)
print(len(text))
body=json.dumps({"text":text,"model_id":"eleven_v4","language_code":"kk"}).encode()
req=urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/KMUIPdxghSWOUWRT4NLe/with-timestamps?output_format=mp3_44100_192",data=body,headers={"xi-api-key":"proxy-injected","Content-Type":"application/json"})
try: r=json.load(urllib.request.urlopen(req,timeout=300))
except urllib.error.HTTPError as e: print(e.read()); sys.exit(1)
open('voice.mp3','wb').write(base64.b64decode(r['audio_base64']))
al=r['alignment']; json.dump(al,open('align.json','w'))
ch,st,en=al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']
words=[];cur='';s=None
for c,a,b in zip(ch,st,en):
    if c.isspace():
        if cur: words.append({"w":cur,"s":s,"e":e}); cur=''
    else:
        if not cur: s=a
        cur+=c; e=b
if cur: words.append({"w":cur,"s":s,"e":e})
# segment boundaries
i=0;bounds=[]
for sg in segs:
    n=len(sg.split()); bounds.append([words[i]['s'],words[i+n-1]['e']]); i+=n
json.dump({"words":words,"segs":bounds},open('words.json','w'),ensure_ascii=False,indent=0)
print(bounds, words[-1]['e'])
