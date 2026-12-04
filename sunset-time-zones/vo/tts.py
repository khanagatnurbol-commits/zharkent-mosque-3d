import json,base64,urllib.request,sys
V="KMUIPdxghSWOUWRT4NLe"
for sid,text in json.load(open('vo/script.json')):
    if len(sys.argv)>1 and sid not in sys.argv[1:]: continue
    body=json.dumps({"text":text,"model_id":"eleven_v4","language_code":"kk"}).encode()
    r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",body,{"xi-api-key":"proxy-injected","Content-Type":"application/json"})
    try: d=json.load(urllib.request.urlopen(r))
    except urllib.error.HTTPError as e: print(sid,e.code,e.read()[:300]); continue
    open(f'vo/{sid}.mp3','wb').write(base64.b64decode(d['audio_base64']))
    a=d['alignment']; ch=a['characters'];st=a['character_start_times_seconds'];en=a['character_end_times_seconds']
    words=[];cur=None
    for c,s,e in zip(ch,st,en):
        if c.isspace():
            if cur: words.append(cur);cur=None
        else:
            if cur is None: cur={'text':c,'start':s,'end':e}
            else: cur['text']+=c;cur['end']=e
    if cur: words.append(cur)
    json.dump({'text':text,'words':words},open(f'vo/{sid}.words.json','w'),ensure_ascii=False,indent=1)
    print(sid,round(en[-1],2),'s')
