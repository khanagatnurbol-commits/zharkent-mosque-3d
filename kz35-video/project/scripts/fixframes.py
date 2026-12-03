import numpy as np,glob,subprocess,sys,os
from PIL import Image
D='/root/video/kz35/out/frames'
files=sorted(glob.glob(D+'/*.jpeg'))
def small(f): return np.asarray(Image.open(f).convert('L').resize((135,240)),dtype=np.float32)
def find(idxs=None):
    S=[small(f) for f in files]
    d=[np.abs(S[k+1]-S[k]).mean() for k in range(len(S)-1)]
    bad=[]
    for k in range(1,len(S)-1):
        if d[k-1]>3 and d[k]>3 and np.abs(S[k+1]-S[k-1]).mean()<0.35*min(d[k-1],d[k]): bad.append(k)
    return bad
for it in range(4):
    bad=find(); print('pass',it,'bad',bad,flush=True)
    if not bad: break
    for k in bad:
        num=int(os.path.basename(files[k]).split('-')[-1].split('.')[0]) if '-' in os.path.basename(files[k]) else int(os.path.basename(files[k]).split('.')[0])
        subprocess.run(['npx','remotion','still','src/index.ts','KZ35',files[k],f'--frame={num}','--image-format=jpeg','--jpeg-quality=95','--log=error','--overwrite'],cwd='/root/video/kz35')
