import json,urllib.request
items={"music":("Calm cinematic documentary underscore, soft piano and warm ambient synth pads, gentle steady pulse, curious and inspiring mood, no vocals, seamless loop",30,True),
"wind":("Cold winter wind blowing softly over an open snowy city square, light snowfall ambience",20,True),
"metal":("Heavy steel structure creaking and groaning as it is slowly lifted by hydraulic jacks, deep metallic clanks",12,False),
"whoosh":("Soft clean cinematic whoosh transition",1.5,False),
"cable":("Steel cables tightening and twanging under tension, metallic stretch",4,False)}
for k,(t,d,loop) in items.items():
    b=json.dumps({"text":t,"duration_seconds":d,"prompt_influence":0.5,**({"loop":True} if loop else {})}).encode()
    r=urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation",data=b,headers={"xi-api-key":"proxy-injected","Content-Type":"application/json"})
    try: open(f"sfx/{k}.mp3","wb").write(urllib.request.urlopen(r,timeout=300).read()); print("ok",k)
    except urllib.error.HTTPError as e: print(k,e.code,e.read()[:300])
