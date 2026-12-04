import json,math,glob,re,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from shapely.geometry import shape,Point
from shapely.ops import unary_union
OUT='proj/public/'
def X(lon,z):return (lon+180)/360*256*2**z
def Y(lat,z):return (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*256*2**z
def mosaic(name):
    fs=glob.glob(f'tiles/{name}/*.png');t=[tuple(map(int,re.findall(r'\d+',f.split('/')[-1]))) for f in fs]
    z=t[0][0];xs=[a[1] for a in t];ys=[a[2] for a in t];x0,y0=min(xs),min(ys)
    H=np.zeros(((max(ys)-y0+1)*256,(max(xs)-x0+1)*256),np.float32)
    for f,(zz,x,y) in zip(fs,t):
        a=np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
        H[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    return H,z,x0*256,y0*256
# ---------- KZ map ----------
H,z,px0,py0=mosaic('kz')
LON0,LON1,LAT0,LAT1=45.6,88.4,39.6,56.1
cx0,cx1=int(X(LON0,z)-px0),int(X(LON1,z)-px0);cy0,cy1=int(Y(LAT1,z)-py0),int(Y(LAT0,z)-py0)
H=H[cy0:cy1,cx0:cx1];h,w=H.shape;print('kz crop',w,h)
geo={'lon0':LON0,'lon1':LON1,'lat0':LAT0,'lat1':LAT1,'w':w,'h':h,
     'X0':X(LON0,0),'X1':X(LON1,0),'Y0':Y(LAT1,0),'Y1':Y(LAT0,0)}
def topx(lon,lat): return ((X(lon,z)-px0-cx0),(Y(lat,z)-py0-cy0))
# masks
adm=json.load(open('kaz_adm1.json'))['features']
from shapely.geometry import Polygon,MultiPolygon
kaz=unary_union([shape(f['geometry']) for f in adm]).buffer(0)
kaz=MultiPolygon([Polygon(p.exterior) for p in (kaz.geoms if hasattr(kaz,'geoms') else [kaz])])
def polys(g):return list(g.geoms) if hasattr(g,'geoms') else [g]
def draw_poly(dr,g,fill):
    for p in polys(g):
        dr.polygon([topx(*c) for c in p.exterior.coords],fill=fill)
        for i in p.interiors: dr.polygon([topx(*c) for c in i.coords],fill=0)
M=Image.new('L',(w,h),0);draw_poly(ImageDraw.Draw(M),kaz,255);kzmask=np.asarray(M)>0
# region ids: 1 = pre-2024 UTC+5, 2 = UTC+6
utc5={'Mangghystau','Atyrau','West Kazakhstan','Aqtöbe','Qyzylorda'}
R=Image.new('L',(w,h),0);dr=ImageDraw.Draw(R)
draw_poly(dr,kaz,2)
for f in adm:
    for pp in polys(shape(f['geometry'])): dr.polygon([topx(*c) for c in pp.exterior.coords],fill=1 if f['properties']['name'] in utc5 else 2)
reg=np.asarray(R)
# water
lakes=json.load(open('lakes.json'))['features']
Wm=Image.new('L',(w,h),0);dw=ImageDraw.Draw(Wm)
for f in lakes:
    g=shape(f['geometry'])
    b=g.bounds
    if b[2]<LON0-2 or b[0]>LON1+2 or b[3]<LAT0-2 or b[1]>LAT1+2: continue
    if g.area<0.02: continue
    draw_poly(dw,g,255)
water=(np.asarray(Wm)>0)|(H<-27.5)
# hillshade (sun from NW)
Hs=np.where(water,-28,H)
gy,gx=np.gradient(Hs)
cellm=40075016*math.cos(math.radians(48))/(256*2**z)
gx/=cellm;gy/=cellm
ex=4.0;slope=np.arctan(ex*np.hypot(gx,gy));aspect=np.arctan2(-gy,gx)
az=math.radians(315-90);alt=math.radians(40)
hs=np.cos(slope)*math.sin(alt)+np.sin(slope)*math.cos(alt)*np.cos(az-aspect)
hs=np.clip(hs,0,1)
# hypsometric winter palette
stops=[(-50,(150,140,110)),(0,(176,164,128)),(200,(190,178,140)),(500,(178,165,128)),(1000,(160,140,112)),(2000,(140,125,108)),(3000,(215,215,220)),(5000,(250,250,252))]
e=np.array([s[0] for s in stops],float);C=np.array([s[1] for s in stops],float)
col=np.stack([np.interp(Hs,e,C[:,i]) for i in range(3)],-1)
# snow in north (late Dec): lat > ~47 inside interior, blend
lat_of_row=np.array([math.degrees(math.atan(math.sinh(math.pi*(1-2*((r+cy0+py0)/(256*2**z)))))) for r in range(h)])
snow=np.clip((lat_of_row-45.5)/3,0,1)[:,None]*np.ones((1,w))
snow=np.maximum(snow,np.clip((Hs-1800)/900,0,1))
col=col*(1-snow[...,None]*0.6)+np.array([226,230,238])*snow[...,None]*0.6
shade=0.30+0.95*hs**1.2
col=col*shade[...,None]
col=np.where(water[...,None],np.array([38,72,98])+8*hs[...,None],col)
# outside Kazakhstan: darker, desaturated
g=col.mean(-1,keepdims=True)
out=(g*0.55+col*0.45)*0.55
col=np.where(kzmask[...,None],col,out)
img=Image.fromarray(np.clip(col,0,255).astype(np.uint8))
# borders
bd=ImageDraw.Draw(img)
for f in adm:
    for p in polys(shape(f['geometry'])):
        bd.line([topx(*c) for c in p.exterior.coords],fill=(255,255,255),width=1)
for p in polys(kaz):
    bd.line([topx(*c) for c in p.exterior.coords],fill=(255,244,214),width=4,joint='curve')
img.save(OUT+'kz_color.jpg',quality=92)
Image.fromarray(reg*120).save(OUT+'kz_region.png')
# height grid for mesh (downsample)
S=4;Hd=np.where(kzmask|True,np.maximum(Hs,-30),0)[::S,::S]
np.save('kz_h.npy',Hd)
open(OUT+'kz_h.bin','wb').write(Hd.astype(np.float32).tobytes())
geo['hw'],geo['hh']=Hd.shape[1],Hd.shape[0]
# extreme points of Kazakhstan from boundary
pts=np.array([c for p in polys(kaz) for c in p.exterior.coords])
ext={'N':pts[pts[:,1].argmax()].tolist(),'S':pts[pts[:,1].argmin()].tolist(),'E':pts[pts[:,0].argmax()].tolist(),'W':pts[pts[:,0].argmin()].tolist()}
geo['extreme']=ext;print('extremes',ext)
geo['border']=[[[round(a,3),round(b,3)] for a,b in p.simplify(0.03).exterior.coords] for p in polys(kaz) if p.area>0.5]
json.dump(geo,open(OUT+'kz_geo.json','w'))
# ---------- village DEMs ----------
for name,lat,lon in [('arshaty',49.25,86.62),('saikyn',48.82,46.77)]:
    H,z,px0,py0=mosaic(name)
    cx,cy=X(lon,z)-px0,Y(lat,z)-py0
    R=min(cx,cy,H.shape[1]-cx,H.shape[0]-cy)-2;R=int(R)
    sub=H[int(cy-R):int(cy+R),int(cx-R):int(cx+R)]
    n=512 if name=='arshaty' else 256
    small=np.asarray(Image.fromarray(sub).resize((n,n),Image.BILINEAR))
    size_m=2*R*40075016*math.cos(math.radians(lat))/(256*2**z)
    open(OUT+f'{name}_h.bin','wb').write(small.astype(np.float32).tobytes())
    json.dump({'n':n,'size':size_m,'center':float(small[n//2,n//2]),'min':float(small.min()),'max':float(small.max())},open(OUT+f'{name}_geo.json','w'))
    print(name,'size km',round(size_m/1000,1),'center h',small[n//2,n//2],'min',small.min(),'max',small.max())
