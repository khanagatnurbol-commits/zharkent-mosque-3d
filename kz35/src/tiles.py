import math,os,io,sys,urllib.request,time
from PIL import Image, ImageDraw
UA={'User-Agent':'kz35-video/1.0 (educational, low volume)'}
def t2(lon,lat,z):
    n=2**z; x=(lon+180)/360*n; y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n; return x,y
def ll(x,y,z):
    n=2**z; lon=x/n*360-180; lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n)))); return lon,lat
def tile(kind,z,x,y):
    d=f'data/tiles/{kind}/{z}/{x}'; os.makedirs(d,exist_ok=True); f=f'{d}/{y}.png'
    if not os.path.exists(f):
        u={'osm':f'https://tile.openstreetmap.org/{z}/{x}/{y}.png','dem':f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'}[kind]
        for i in range(4):
            try: open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read()); break
            except Exception as e: print('retry',u,e); time.sleep(2)
        if kind=='osm': time.sleep(0.15)
    return Image.open(f).convert('RGB')
def mosaic(kind,bbox,z):
    lo0,la0,lo1,la1=bbox; x0,y0=t2(lo0,la1,z); x1,y1=t2(lo1,la0,z)
    X0,Y0,X1,Y1=int(x0),int(y0),int(x1),int(y1)
    im=Image.new('RGB',((X1-X0+1)*256,(Y1-Y0+1)*256))
    for x in range(X0,X1+1):
        for y in range(Y0,Y1+1): im.paste(tile(kind,z,x,y),((x-X0)*256,(y-Y0)*256))
    # crop to bbox
    c=(int((x0-X0)*256),int((y0-Y0)*256),int((x1-X0)*256),int((y1-Y0)*256))
    return im.crop(c)
if __name__=='__main__':
    # inspect: tiles.py name lon0 lat0 lon1 lat1 z
    n,a,b,c,d,z=sys.argv[1:7]; bb=list(map(float,(a,b,c,d))); z=int(z)
    im=mosaic('osm',bb,z); dr=ImageDraw.Draw(im); W,H=im.size
    import numpy as np
    for lon in np.arange(math.ceil(bb[0]*100)/100,bb[2],0.02 if bb[2]-bb[0]<0.6 else 0.1):
        x=(lon-bb[0])/(bb[2]-bb[0])*W; dr.line([(x,0),(x,H)],fill=(255,0,255),width=1); dr.text((x+2,2),f'{lon:.2f}',fill=(255,0,255))
    x0,y0=t2(bb[0],bb[3],z); x1,y1=t2(bb[2],bb[1],z)
    for lat in np.arange(math.ceil(bb[1]*100)/100,bb[3],0.02 if bb[2]-bb[0]<0.6 else 0.1):
        y=(t2(0,lat,z)[1]-y0)/(y1-y0)*H; dr.line([(0,y),(W,y)],fill=(255,0,255),width=1); dr.text((2,y+2),f'{lat:.2f}',fill=(255,0,255))
    os.makedirs('data/inspect',exist_ok=True); im.save(f'data/inspect/{n}.png'); print(im.size)
