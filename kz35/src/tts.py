import json,sys,base64,urllib.request,subprocess,os,re
SAY=lambda t:re.sub(r'\{([^|}]*)\|([^}]*)\}',r'\2',t)
VOICE='KMUIPdxghSWOUWRT4NLe'
S=json.load(open('src/script.json')); only=set(sys.argv[1:])
def lim():
    r=urllib.request.Request('https://api.elevenlabs.io/v1/user/subscription',headers={'xi-api-key':'proxy-injected'})
    d=json.load(urllib.request.urlopen(r)); return d['character_limit']-d['character_count']
need=sum(len(SAY(s['text'])) for s in S if not only or s['id'] in only); left=lim()
print('need',need,'left',left)
if left<need*1.2: sys.exit('ElevenLabs лимиті жетпейді')
for s in S:
    if only and s['id'] not in only: continue
    body={'text':SAY(s['text']),'model_id':'eleven_v4','language_code':'kk','voice_settings':{'stability':0.5,'similarity_boost':0.8,'style':0.2,'use_speaker_boost':True}}
    r=urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128',data=json.dumps(body).encode(),headers={'xi-api-key':'proxy-injected','content-type':'application/json'})
    d=json.load(urllib.request.urlopen(r,timeout=180))
    open(f"audio/{s['id']}.mp3",'wb').write(base64.b64decode(d['audio_base64']))
    al=d.get('normalized_alignment') or d['alignment']
    # words
    ch,st,en=al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']
    words=[];cur='';ws=None
    for c,a,b in zip(ch,st,en):
        if c.isspace():
            if cur: words.append({'w':cur,'s':ws,'e':pe}); cur=''
        else:
            if not cur: ws=a
            cur+=c; pe=b
    if cur: words.append({'w':cur,'s':ws,'e':pe})
    json.dump(words,open(f"audio/{s['id']}.words.json",'w'),ensure_ascii=False)
    dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f"audio/{s['id']}.mp3"]))
    print(s['id'],'dur %.2f slot %d'%(dur,s['t1']-s['t0']),'last word end %.2f'%words[-1]['e'])
print('left',lim())
