import numpy as np, os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,os.path.dirname(__file__))
import importlib.util
from PIL import Image, ImageEnhance, ImageFilter
Image.MAX_IMAGE_PIXELS=None
spec=importlib.util.spec_from_file_location('t','/home/user/zharkent-mosque-3d/karl-bushby/tools/textures.py')
R='/home/user/zharkent-mosque-3d/karl-bushby'
# reuse tile() without rerunning patches: copy func
import urllib.request,time
def tile(z,x,y):
    p=f'/tmp/claude-0/s/157258998329/scratchpad/tiles/{z}_{x}_{y}.jpg'
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p),exist_ok=True)
        for t in range(5):
            try:
                d=urllib.request.urlopen(urllib.request.Request(f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',headers={'User-Agent':'ResearchClient/1.0'}),timeout=30).read()
                open(p,'wb').write(d);break
            except Exception as e: time.sleep(3)
    return p
z=5;n=32
with ThreadPoolExecutor(8) as ex: paths=list(ex.map(lambda xy:tile(z,*xy),[(x,y) for x in range(n) for y in range(n)]))
mos=np.zeros((n*256,n*256,3),np.uint8)
for x in range(n):
    for y in range(n): mos[y*256:(y+1)*256,x*256:(x+1)*256]=np.asarray(Image.open(f'/tmp/claude-0/s/157258998329/scratchpad/tiles/{z}_{x}_{y}.jpg').convert('RGB'))
W,H=8192,4096
lats=90-(np.arange(H)+.5)/H*180
latc=np.clip(lats,-85.0,85.0)
py=((1-np.log(np.tan(np.pi/4+np.radians(latc)/2))/np.pi)/2*n*256).astype(int).clip(0,n*256-1)
px=((np.arange(W)+.5)/W*n*256).astype(int)
sat=mos[py][:,px].astype(np.float32)
ne=np.asarray(Image.open(R+'/data/ne/NE1_HR_LC_SR_W/NE1_HR_LC_SR_W.tif').convert('RGB').resize((W,H),Image.LANCZOS)).astype(np.float32)
# relief: hillshade-ish from NE luminance detail (high-pass) for 3D feel
neL=ne.mean(2); blur=np.asarray(Image.fromarray(neL.astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32)
detail=(neL-blur)/255.0
sat=sat*(1+detail[...,None]*1.6)
# polar blend
w=np.clip((np.abs(lats)-82)/3,0,1)[:,None,None]
oce=(ne[...,2]-ne[...,0]>30)[...,None]
pol=np.where(oce,np.array([14,26,58],np.float32),ne*0.95)
sat=sat*(1-w)+pol*w
im=Image.fromarray(np.clip(sat,0,255).astype(np.uint8))
im=ImageEnhance.Color(im).enhance(1.12); im=ImageEnhance.Contrast(im).enhance(1.12)
im.save(R+'/public/tex/earth.jpg',quality=92)
print('ok')
