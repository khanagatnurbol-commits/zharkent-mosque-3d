# Желтоқсан айына сай фотореалистік рельеф текстурасы
import json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from shapely.geometry import shape
E=np.load('data/dem.npy'); H,W=E.shape
d=json.load(open('data/kz.json')); L0,L1,B0,B1=d['bbox']
lat=np.linspace(B1,B0,H)[:,None]*np.ones((1,W)); lon=np.linspace(L0,L1,W)[None,:]*np.ones((H,1))
def mask(geoms):
  im=Image.new('L',(W,H),0);dr=ImageDraw.Draw(im)
  for g in geoms:
    polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']] if g['type']=='Polygon' else []
    for p in polys:
      for k,ring in enumerate(p):
        pts=[((x-L0)/(L1-L0)*W,(B1-y)/(B1-B0)*H) for x,y in ring]
        dr.polygon(pts,fill=0 if k else 255)
  return np.asarray(im)/255.
water=np.maximum(mask([d['caspian']]+[l['geom'] for l in d['lakes']]),0)
water=np.maximum(water,(E< -45).astype(float))  # Арал, Қара-Бұғаз т.б.
np.save('data/water.npy',water)
# hillshade (жарық солтүстік-батыстан)
k=np.cos(np.radians(lat))
gy,gx=np.gradient(E); dx=2226*k; dy=2226  # 0.02° ≈ 2226 м
nx=-gx/dx*9; ny=gy/dy*9
lx,ly,lz=-0.6,0.5,0.62
hs=((nx*lx+ny*ly+lz)/np.sqrt(nx*nx+ny*ny+1)).clip(0,1)
rng=np.random.default_rng(3)
def oct(f,b):
  a=rng.random((max(2,H//f),max(2,W//f)))
  return np.asarray(Image.fromarray((a*255).astype(np.uint8)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(b)))/255.
noise=(0.45*oct(64,4)+0.3*oct(16,2)+0.17*oct(4,1)+0.08*oct(1,0))
noise=(noise-noise.min())/(noise.max()-noise.min())
fine=oct(2,0.6)
# негізгі түстер: шөл (оңтүстік-батыс) → дала → орман-дала; желтоқсанда солтүстікте қар
desert=np.array([176,152,112]);steppe=np.array([150,138,98]);forest=np.array([92,98,72]);rock=np.array([110,100,90])
t=((lat-42)/9).clip(0,1)[...,None]
base=desert*(1-t)+steppe*t
fz=((lat-52)/3).clip(0,1)[...,None]; base=base*(1-fz)+forest*fz
mt=((E-1200)/1500).clip(0,1)[...,None]; base=base*(1-mt)+rock*mt
# қар: ендік + биіктік (22 желтоқсан)
cover=((lat-(48.5-0.0015*E.clip(0)))/3.0).clip(0,1)*0.85
cover=cover*(0.55+0.9*noise-0.25*fine)
sn=(cover+((E-2000)/600).clip(0,1)).clip(0,1)
sn=sn*(0.8+0.2*hs)
snow=np.array([222,228,236])
col=base*(1-sn[...,None])+snow*sn[...,None]
col=col*(0.8+0.3*noise[...,None]+0.08*fine[...,None])
shade=(0.25+1.0*hs**1.2)[...,None]
col=col*shade
# су
deep=np.array([22,52,78]);shallow=np.array([52,98,118])
dep=((-E-28)/200).clip(0,1)[...,None]
wc=shallow*(1-dep)+deep*dep
col=col*(1-water[...,None])+wc*water[...,None]
img=Image.fromarray(col.clip(0,255).astype(np.uint8))
img.save('data/map_tex.jpg',quality=93)
# биіктік картасы (16-бит -> екі арна) three.js үшін
h=E.clip(-50,7000); h[water>0.5]=np.minimum(h[water>0.5],-30)
hn=((h+50)/7050*65535).astype(np.uint32)
Image.fromarray(np.dstack([(hn>>8).astype(np.uint8),(hn&255).astype(np.uint8),np.zeros_like(hn,np.uint8)])).save('data/height.png')
print('ok',W,H)
