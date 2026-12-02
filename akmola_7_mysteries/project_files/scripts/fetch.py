import math,os,urllib.request,concurrent.futures as cf
from PIL import Image
def tx(lon,z): return (lon+180)/360*2**z
def ty(lat,z): r=math.radians(lat); return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**z
def get(z,x,y):
    p=f'tiles/{z}_{x}_{y}.jpg'
    if not os.path.exists(p):
        u=f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'
        for _ in range(3):
            try: open(p,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'edu-video/1.0'}),timeout=60).read()); break
            except Exception as e: err=e
    return p
def mosaic(name,z,lon0,lat0,lon1,lat1):
    x0,x1=int(tx(lon0,z)),int(tx(lon1,z)); y0,y1=int(ty(lat1,z)),int(ty(lat0,z))
    jobs=[(z,x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(lambda a:get(*a),jobs))
    im=Image.new('RGB',((x1-x0+1)*256,(y1-y0+1)*256))
    for z_,x,y in jobs: im.paste(Image.open(f'tiles/{z}_{x}_{y}.jpg'),((x-x0)*256,(y-y0)*256))
    im.save(f'{name}.jpg',quality=90)
    print(name,z,'tiles',len(jobs),'origin',x0,y0,im.size)
    return dict(z=z,x0=x0,y0=y0,w=im.size[0],h=im.size[1])
import json
meta={}
meta['kz']=mosaic('kz',6,45,39,88,56.5)
meta['akm']=mosaic('akm',9,64.5,49.3,76.5,54.3)
SITES={'kalachi':(66.5286,52.2472),'kumai':(72.68,51.72),'kobeituz':(73.5475,51.7425),'zhumbaktas':(70.262,53.082),'kenesary':(70.251,53.059),'bytygai':(70.04,50.585),'korgalzhyn':(69.6,50.45)}
for k,(lo,la) in SITES.items():
    d=0.06
    meta[k]=mosaic('site_'+k,13,lo-d*1.6,la-d,lo+d*1.6,la+d)
json.dump(meta,open('mosaics.json','w'),indent=1)
