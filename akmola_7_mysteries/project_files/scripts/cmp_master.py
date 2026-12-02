import subprocess,sys,numpy as np
a,b=sys.argv[1:3]; W,H=540,960; N=W*H*3
def rd(f): return subprocess.Popen(['ffmpeg','-v','error','-i',f,'-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
pa,pb=rd(a),rd(b); bad=[];i=0;mx=[]
while True:
    x=pa.stdout.read(N); y=pb.stdout.read(N)
    if len(x)<N or len(y)<N: break
    d=np.abs(np.frombuffer(x,np.uint8).reshape(H,W,3).astype(int)-np.frombuffer(y,np.uint8).reshape(H,W,3))
    d[110:160,180:362]=0   # logo zone (540 scale)
    m=d.mean(); fr=(d.max(axis=2)>60).mean(); mx.append((m,fr))
    pass
    i+=1
np.save(b+'.npy',np.array(mx))
