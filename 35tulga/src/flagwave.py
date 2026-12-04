# Желбіреген ту: тегіс толқын (бір қалыпты циклмен), RGBA PNG тізбегі -> assets/flagwave/f00..f44.png
# (бұрынғы жолақтық CSS нұсқасы жиектерінде «дірілдейтін»)
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
W,H=620,310; PAD=26; N=45                     # 45 кадр = 1.5 с цикл (30 fps)
SS=2                                          # суперсэмплинг
src=np.asarray(Image.open('assets/photos/flag.png').convert('RGB').resize((W*SS,H*SS),Image.LANCZOS),np.float32)
ow,oh=W*SS,(H+2*PAD)*SS
X,Y=np.meshgrid(np.arange(ow,dtype=np.float32),np.arange(oh,dtype=np.float32))
xn=X/ow                                       # 0 (сап жағы) .. 1
import os; os.makedirs('assets/flagwave',exist_ok=True)
for f in range(N):
    ph=2*np.pi*f/N
    amp=(0.2+0.8*xn)*10*SS                    # сап жағында аз, ұшында көп
    wave=np.sin(ph-xn*2*np.pi*1.1)
    dy=amp*wave
    sy=Y-PAD*SS-dy                            # бастапқы ту координатасы
    sx=X+(0.6*SS)*np.cos(ph-xn*2*np.pi*1.1)*xn
    inside=(sy>=0)&(sy<=H*SS-1)
    rgb=np.stack([map_coordinates(src[...,c],[np.clip(sy,0,H*SS-1),np.clip(sx,0,ow-1)],order=1) for c in range(3)],-1)
    shade=0.92+0.08*np.cos(ph-xn*2*np.pi*1.1+0.6)
    rgb=np.clip(rgb*shade[...,None],0,255)
    a=np.clip(np.minimum(sy+0.5,H*SS-0.5-sy),0,1)*inside   # жұмсақ жиек
    img=np.dstack([rgb,a*255]).astype(np.uint8)
    Image.fromarray(img,'RGBA').resize((W,H+2*PAD),Image.LANCZOS).save(f'assets/flagwave/f{f:02d}.png',optimize=True)
print('ok',N)
