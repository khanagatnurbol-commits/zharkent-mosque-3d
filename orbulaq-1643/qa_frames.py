import subprocess,sys,numpy as np
# Detect "venetian stripe" GPU glitch frames: sample every N frames at low res, look for abrupt horizontal row-mean jumps.
f=sys.argv[1]; step=float(sys.argv[2]) if len(sys.argv)>2 else 0.5; off=float(sys.argv[3]) if len(sys.argv)>3 else 0
W,H=135,240
p=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'fps={1/step},scale={W}:{H}','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
a=np.frombuffer(p,np.uint8).reshape(-1,H,W).astype(np.float32)
bad=[]
for i,fr in enumerate(a):
    d=np.diff(fr,axis=0)            # (H-1,W)
    frac=np.maximum((d>6).mean(1),(d<-6).mean(1))
    jumps=int((frac>0.85).sum())
    if jumps>=2 or fr.mean()<3: bad.append((round(off+i*step,2),int(jumps),round(float(fr.mean()),1)))
print('frames',len(a),'bad',len(bad)); print(bad[:80])
