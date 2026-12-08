import math, os, concurrent.futures as cf, subprocess
from PIL import Image
Z=15; X0,X1,Y0,Y1=71.33,71.56,51.05,51.21
def tx(lon): return (lon+180)/360*2**Z
def ty(lat): r=math.radians(lat); return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**Z
xa,xb=int(tx(X0)),int(tx(X1)); ya,yb=int(ty(Y1)),int(ty(Y0))
def dl(a):
    x,y=a; p=f'tiles/{Z}_{x}_{y}.jpg'
    if not os.path.exists(p) or os.path.getsize(p)<1000:
        subprocess.run(['curl','-s','-m','30','-o',p,f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{Z}/{y}/{x}.jpg'])
    return p
jobs=[(x,y) for x in range(xa,xb+1) for y in range(ya,yb+1)]
with cf.ThreadPoolExecutor(8) as ex: list(ex.map(dl,jobs))
W=(xb-xa+1)*256; H=(yb-ya+1)*256; im=Image.new('RGB',(W,H))
for x,y in jobs: im.paste(Image.open(f'tiles/{Z}_{x}_{y}.jpg'),((x-xa)*256,(y-ya)*256))
im.save('data/sat.jpg',quality=92)
open('data/sat.json','w').write(f'{{"z":{Z},"xa":{xa},"ya":{ya},"W":{W},"H":{H}}}')
print(len(jobs),W,H)
