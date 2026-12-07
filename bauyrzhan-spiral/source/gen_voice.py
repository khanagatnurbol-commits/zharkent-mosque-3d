import json,sys,base64,subprocess,requests,os
sys.path.insert(0,'.')
from script import SEGS
V="KMUIPdxghSWOUWRT4NLe"
def gen(seg,speed=1.0):
    text=' '.join(c[1] for c in seg['chunks'])
    body=dict(text=text,model_id="eleven_v4",language_code="kk",voice_settings=dict(speed=speed))
    r=requests.post(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",
        headers={"xi-api-key":"proxy-injected"},json=body,timeout=300)
    if r.status_code!=200: print(r.status_code,r.text[:400]); sys.exit(1)
    j=r.json(); open(f"audio/{seg['id']}.mp3","wb").write(base64.b64decode(j['audio_base64']))
    json.dump(j['alignment'],open(f"audio/{seg['id']}.align.json","w"))
    d=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f"audio/{seg['id']}.mp3"]))
    print(seg['id'],len(text),"chars",round(d,2),"s")
if __name__=="__main__":
    for s in SEGS:
        if s['id'] in sys.argv[1:]: gen(s)
