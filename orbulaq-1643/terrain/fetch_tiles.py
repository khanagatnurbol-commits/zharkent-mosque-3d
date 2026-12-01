import math,os,subprocess,sys,io
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np
def deg2t(lat,lon,z):
    n=2**z;x=(lon+180)/360*n;y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n;return x,y
S,N,W,E=44.42,44.86,78.80,79.40
def grab(url,path):
    if not os.path.exists(path):
        subprocess.run(['curl','-sf','-m','30','-A','Mozilla/5.0','-o',path,url])
    return path
def mosaic(z,tmpl,ext,name):
    x0,y0=deg2t(N,W,z);x1,y1=deg2t(S,E,z)
    xs=range(int(x0),int(x1)+1);ys=range(int(y0),int(y1)+1)
    os.makedirs(f't{name}',exist_ok=True)
    jobs=[(tmpl.format(z=z,x=x,y=y),f't{name}/{z}_{x}_{y}.{ext}') for x in xs for y in ys]
    with ThreadPoolExecutor(8) as ex: list(ex.map(lambda j:grab(*j),jobs))
    W_=len(xs)*256;H_=len(ys)*256
    im=Image.new('RGB',(W_,H_))
    for x in xs:
        for y in ys:
            p=f't{name}/{z}_{x}_{y}.{ext}'
            try: im.paste(Image.open(p).convert('RGB'),((x-xs[0])*256,(y-ys[0])*256))
            except Exception as e: print('miss',p)
    # crop to exact bbox
    cx0=(x0-xs[0])*256;cy0=(y0-ys[0])*256;cx1=(x1-xs[0])*256;cy1=(y1-ys[0])*256
    im=im.crop((int(cx0),int(cy0),int(cx1),int(cy1)));im.save(f'{name}.png');print(name,im.size)
mosaic(12,'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png','png','dem')
mosaic(13,'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg','jpg','sat')
d=np.asarray(Image.open('dem.png')).astype(np.float32)
h=d[...,0]*256+d[...,1]+d[...,2]/256-32768
print('elev min/max',h.min(),h.max())
np.save('height.npy',h)
