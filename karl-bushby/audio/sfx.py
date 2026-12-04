import json,urllib.request,sys,os
S={
'clock':('Close-up mechanical wall clock ticking steadily in a silent dark room, crisp ticks',8),
'steps':('Slow heavy hiking boots footsteps on gravel road, single walker',6),
'wind':('Cold howling arctic wind over open snow plain, cinematic',8),
'jungle':('Dense tropical rainforest ambience, insects, distant birds, dripping water, swamp',8),
'ice':('Massive sea ice cracking and groaning, deep ice sheet breaking, cinematic',5),
'waves':('Rough sea waves on open water, swimmer splashing, wind',8),
'calendar':('Rapid paper calendar pages flipping fast',3),
'pop':('Soft modern UI map pin pop, subtle digital click',1),
'whoosh':('Deep cinematic whoosh transition with low boom',2),
'cell':('Heavy metal prison cell door slamming shut with echo',2.5),
'heli':('Helicopter rotor approaching overhead in strong wind',5),
'crowd':('Small crowd cheering and applauding outdoors on a street, warm emotional',6),
}
for k,(p,d) in S.items():
    f=f'audio/sfx/{k}.mp3'
    if os.path.exists(f): continue
    req=urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation',data=json.dumps({'text':p,'duration_seconds':d,'prompt_influence':0.5}).encode(),headers={'xi-api-key':'proxy-injected','Content-Type':'application/json'})
    try: open(f,'wb').write(urllib.request.urlopen(req,timeout=120).read()); print('ok',k)
    except urllib.error.HTTPError as e: print(k,e.code,e.read()[:300])
