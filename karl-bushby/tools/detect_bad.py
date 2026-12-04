import subprocess,numpy as np,sys
f=sys.argv[1];W,H=270,480
p=subprocess.Popen(['ffmpeg','-v','error','-i',f,'-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE)
bad=[];i=0
while True:
    b=p.stdout.read(W*H)
    if len(b)<W*H: break
    a=np.frombuffer(b,np.uint8).reshape(H,W).astype(float)
    best=99
    for t in range(80,110):
        d=np.abs(a[0:2*t]-a[t:3*t]).mean()
        best=min(best,d)
    if best<2.0 and a.std()>6: bad.append(i)
    i+=1
print(i,'frames; bad',len(bad))
# ranges
r=[];s=None
for k in bad:
    if s is None: s=e=k
    elif k==e+1: e=k
    else: r.append((s,e)); s=e=k
if s is not None: r.append((s,e))
print(r[:80])
