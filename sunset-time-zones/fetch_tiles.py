import math,os,sys,urllib.request,concurrent.futures as cf
def xy(lat,lon,z):
    n=2**z;x=(lon+180)/360*n;y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n;return x,y
def job(name,z,lat0,lat1,lon0,lon1):
    x0,y0=xy(lat1,lon0,z);x1,y1=xy(lat0,lon1,z)
    T=[(z,x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1)]
    os.makedirs(f'tiles/{name}',exist_ok=True)
    def g(t):
        z,x,y=t;p=f'tiles/{name}/{z}_{x}_{y}.png'
        if not os.path.exists(p): urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',p)
    with cf.ThreadPoolExecutor(16) as ex: list(ex.map(g,T))
    print(name,len(T),'tiles',int(x0),int(x1),int(y0),int(y1))
job('kz',7,39.0,56.5,45.0,88.5)
job('arshaty',12,49.05,49.45,86.35,86.95)
job('saikyn',12,48.72,48.92,46.55,46.95)
