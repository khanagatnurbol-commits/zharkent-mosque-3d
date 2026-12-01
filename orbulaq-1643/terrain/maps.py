import math,os,subprocess,json
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np
T='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'
def tile_xy(lat,lon,z):
    n=2**z;return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
def grab(a):
    u,p=a
    if not os.path.exists(p): subprocess.run(['curl','-sf','-m','30','-A','Mozilla/5.0','-o',p,u])
def mosaic(name,z,S,N,W,E):
    os.makedirs('mt',exist_ok=True)
    x0,y0=tile_xy(N,W,z);x1,y1=tile_xy(S,E,z)
    xs=range(int(x0),int(math.ceil(x1)));ys=range(int(y0),int(math.ceil(y1)))
    jobs=[(T.format(z=z,x=x,y=y),f'mt/{z}_{x}_{y}.jpg') for x in xs for y in ys]
    with ThreadPoolExecutor(8) as ex: list(ex.map(grab,jobs))
    im=Image.new('RGB',(len(xs)*256,len(ys)*256))
    for x in xs:
        for y in ys:
            try: im.paste(Image.open(f'mt/{z}_{x}_{y}.jpg').convert('RGB'),((x-xs[0])*256,(y-ys[0])*256))
            except Exception: print('miss',z,x,y)
    im.save(f'map_{name}.jpg',quality=90)
    meta=dict(z=z,tx0=xs[0],ty0=ys[0],w=im.size[0],h=im.size[1])
    json.dump(meta,open(f'map_{name}.json','w'));print(name,im.size,meta)
    return im
mosaic('ca',6,34,57,48,94)
mosaic('zh',9,43.2,46.4,76.0,82.6)
w=mosaic('world',3,-85,85,-180,179.99)
# reproject mercator world -> equirect 2048x1024
a=np.asarray(w);H,Wd=a.shape[:2]
lat=np.linspace(90,-90,1024);lon=np.linspace(-180,180,2048,endpoint=False)
la=np.clip(lat,-85,85);yy=((1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*H).astype(int).clip(0,H-1)
xx=((lon+180)/360*Wd).astype(int).clip(0,Wd-1)
Image.fromarray(a[yy][:,xx]).save('world_equirect.jpg',quality=92)
