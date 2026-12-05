# Builds the voice track: cuts voice.mp3 into 6 segments and places each at its video time
# (OFF + k*GAP shift). Done in numpy because the ffmpeg adelay chain left every segment at t=0.
import json,subprocess,numpy as np,wave
SR=48000; W=json.load(open('words.json')); segs=W['segs']; OFF,GAP,DUR=0.3,0.6,71.5
cuts=[0]+[(segs[k][1]+segs[k+1][0])/2 for k in range(5)]+[segs[5][1]+0.4]
v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).copy()
out=np.zeros(int(DUR*SR),np.float32)
for k in range(6):
    a,b=int(cuts[k]*SR),min(len(v),int(cuts[k+1]*SR)); p=v[a:b].copy(); f=int(0.02*SR)
    p[:f]*=np.linspace(0,1,f); p[-f:]*=np.linspace(1,0,f)
    d=int((OFF+k*GAP)*SR)+a; out[d:d+len(p)]+=p
out*=10**(6.7/20)
with wave.open('voice_track.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes())
# then: ffmpeg -i voice_track.wav -i pad.wav -i sfx/wind.mp3 -filter_complex
#  "[0]aformat=channel_layouts=stereo[v];[1]loudnorm=I=-38[p];[2]loudnorm=I=-40,atrim=0:8,afade=t=out:st=5:d=3[w];[v][p][w]amix=inputs=3:normalize=0" mixf.wav
