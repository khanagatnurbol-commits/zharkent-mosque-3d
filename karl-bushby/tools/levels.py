import numpy as np,subprocess
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','8000','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(float)/32768
v=load('out/stem_voice.wav');m=load('out/stem_music.wav');s=load('out/stem_sfx.wav')
print('durs',len(v)/8000,len(m)/8000,len(s)/8000)
win=4000;db=lambda x:10*np.log10((x**2).mean()+1e-12)
dv=[];ds=[];gm=[]
n=min(len(v),len(m),len(s))
for i in range(0,n-win,win):
    a=db(v[i:i+win]);b=db(m[i:i+win]);c=db(s[i:i+win])
    if a>-40: dv.append(a-b); ds.append(a-c)
    else: gm.append(b)
print('voice-music median %.1f p10 %.1f | voice-sfx median %.1f p10 %.1f'%(np.median(dv),np.percentile(dv,10),np.median(ds),np.percentile(ds,10)))
