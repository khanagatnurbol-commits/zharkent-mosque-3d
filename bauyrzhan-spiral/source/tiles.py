import math,os,sys,time,requests
from PIL import Image
UA={"User-Agent":"QanagatVideoProject/1.0 (educational history video)"}
def xy(lat,lon,z):
    n=2**z; x=(lon+180)/360*n; y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n; return x,y
def fetch(url,path):
    if os.path.exists(path): return
    for i in range(4):
        r=requests.get(url,headers=UA,timeout=30)
        if r.status_code==200 and r.headers.get('content-type','').startswith('image'):
            open(path,'wb').write(r.content); time.sleep(0.25); return
        time.sleep(5*(i+1))
    raise SystemExit("fail "+url)
def mosaic(kind,z,lat0,lat1,lon0,lon1,out):
    x0,y1=xy(lat0,lon0,z); x1,y0=xy(lat1,lon1,z)   # lat0 south, lat1 north
    xs=range(int(x0),int(x1)+1); ys=range(int(y0),int(y1)+1)
    os.makedirs(f"tiles/{kind}{z}",exist_ok=True)
    im=Image.new("RGB",(len(xs)*256,len(ys)*256))
    for i,x in enumerate(xs):
        for j,y in enumerate(ys):
            if kind=="osm": u=f"https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            else: u=f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
            p=f"tiles/{kind}{z}/{x}_{y}.png"; fetch(u,p); im.paste(Image.open(p).convert("RGB"),(i*256,j*256))
    im.save(out); 
    # bounds of mosaic
    n=2**z
    def lon(x): return x/n*360-180
    def lat(y): return math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n))))
    print(out,im.size,"lon",lon(xs[0]),lon(xs[-1]+1),"lat",lat(ys[-1]+1),lat(ys[0]))
if __name__=="__main__":
    os.chdir(os.path.expanduser("~/video/assets"))
    mosaic("osm",10,55.55,56.35,35.3,38.0,"map_osm10.png")
    mosaic("dem",10,55.55,56.35,35.3,38.0,"map_dem10.png")
