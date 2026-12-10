import json,urllib.request,os
for n,at,d,t in json.load(open('storyboard/sfx.json')):
  o=f'audio/sfx/{n}.mp3'
  if os.path.exists(o): continue
  r=urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation',data=json.dumps({'text':t,'duration_seconds':max(0.5,d),'prompt_influence':0.6}).encode(),headers={'xi-api-key':'proxy-injected','Content-Type':'application/json'})
  try: open(o,'wb').write(urllib.request.urlopen(r).read());print('ok',n)
  except urllib.error.HTTPError as e: print(n,e.code,e.read()[:200])
