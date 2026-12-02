# Detect isolated glitch frames (black flashes / stripe garbage) in a render and re-render them.
import subprocess,sys,numpy as np
src=sys.argv[1]
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-vf','scale=135:240','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.uint8).reshape(-1,240,135).astype(float)
m=a.mean((1,2)); r=np.abs(np.diff(a,axis=1)).mean((1,2))/(np.abs(np.diff(a,axis=2)).mean((1,2))+1e-6)
bad=[]
for i in range(1,len(a)-1):
    nb=[j for j in (i-2,i-1,i+1,i+2) if 0<=j<len(a)]
    dm=min(abs(m[i]-m[j]) for j in nb)
    diff=min(np.abs(a[i]-a[j]).mean() for j in (i-1,i+1))
    near=np.abs(a[i-1]-a[i+1]).mean()
    if (diff>10 and diff>3*near+4) or (r[i]>3 and max(r[i-1],r[i+1])<2): bad.append(i)
print('bad frames',bad)
open(src+'.bad','w').write(' '.join(map(str,bad)))
