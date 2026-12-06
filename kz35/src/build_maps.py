import math,json,sys,os,numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0,'src'); from tiles import tile,t2
R={ # name: bbox, demz, osmz (None=no osm), texW
 'kz':([45.0,39.3,89.0,56.0],6,None,3072),
 'almaty':([76.50,43.08,77.30,43.52],11,12,2048),
 'koksaray':([67.95,42.20,68.95,42.90],10,11,2048),
 'moinak':([78.60,42.95,79.00,43.20],11,12,1536),
 'rail':([52.6,41.2,70.4,52.2],7,None,3072),
 'semey':([80.15,50.385,80.30,50.445],13,14,2048),
 'bukh':([83.95,49.20,84.25,49.36],12,13,2048),
 'astana':([71.36,51.01,71.56,51.17],12,13,2048),
}
def mosaic(kind,bb,z):
    lo0,la0,lo1,la1=bb; x0,y0=t2(lo0,la1,z); x1,y1=t2(lo1,la0,z)
    X0,Y0,X1,Y1=int(x0),int(y0),int(x1),int(y1)
    im=Image.new('RGB',((X1-X0+1)*256,(Y1-Y0+1)*256))
    for x in range(X0,X1+1):
        for y in range(Y0,Y1+1): im.paste(tile(kind,z,x,y),((x-X0)*256,(y-Y0)*256))
    return im.crop((int((x0-X0)*256),int((y0-Y0)*256),int((x1-X0)*256),int((y1-Y0)*256)))
def dem(bb,z):
    a=np.array(mosaic('dem',bb,z)).astype(np.float32)
    return a[...,0]*256+a[...,1]+a[...,2]/256-32768
geo=json.load(open('data/geo.json'))
def hyps(h):
    stops=[(-50,(40,70,90)),(-28,(60,95,110)),(0,(122,140,96)),(200,(150,156,104)),(500,(176,164,118)),(1000,(170,140,100)),(2000,(140,115,90)),(3000,(170,165,160)),(4500,(240,240,240))]
    hs=np.array([s[0] for s in stops],float); cs=np.array([s[1] for s in stops],float)
    return np.stack([np.interp(h,hs,cs[:,i]) for i in range(3)],-1)
def shade(h,cell):
    gy,gx=np.gradient(h,cell)
    az,alt=math.radians(315),math.radians(40)
    sl=np.arctan(np.hypot(gx,gy)); asp=np.arctan2(-gx,gy)
    s=np.sin(alt)*np.cos(sl)+np.cos(alt)*np.sin(sl)*np.cos(az-asp)
    return np.clip(s,0,1)
names=sys.argv[1:] or list(R)
for n in names:
    bb,dz,oz,W=R[n]
    H=dem(bb,dz); h0,w0=H.shape
    # mercator size of bbox
    mx0,my0=t2(bb[0],bb[3],0); mx1,my1=t2(bb[2],bb[1],0)
    Hh=int(W*(my1-my0)/(mx1-mx0))
    Hi=np.array(Image.fromarray(H).resize((W,Hh),Image.BICUBIC))
    lat_c=(bb[1]+bb[3])/2; cell=(bb[2]-bb[0])*111320*math.cos(math.radians(lat_c))/W
    col=hyps(Hi); sh=shade(Hi,cell*(0.35 if n in('kz','rail') else 0.6))
    rgb=col*(0.45+0.75*sh[...,None])
    img=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8))
    water=np.zeros((Hh,W),bool)
    if n=='kz' or n=='rail': water|=Hi<-27.5
    if oz:
        o=np.array(mosaic('osm',bb,oz).resize((W,Hh),Image.BILINEAR)).astype(int)
        def near(c,t=14): return (abs(o[...,0]-c[0])<t)&(abs(o[...,1]-c[1])<t)&(abs(o[...,2]-c[2])<t)
        water=near((170,211,223),16)
        roads=near((232,146,162),30)|near((249,178,156),24)|near((252,214,164),22)|near((247,250,191),18)
        build=near((217,208,201),8)
        urban=near((224,223,223),10)|near((242,218,217),10)
        a=np.array(img).astype(float)
        a[urban]=a[urban]*0.75+np.array([150,150,150])*0.25
        a[build]=a[build]*0.55+np.array([205,200,195])*0.45
        rm=np.array(Image.fromarray((roads*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)))>0
        a[rm]=a[rm]*0.35+np.array([235,232,225])*0.65
        img=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    a=np.array(img).astype(float)
    wm=np.array(Image.fromarray((water*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)))/255.
    a=a*(1-wm[...,None])+np.array([38,92,140])*wm[...,None]
    img=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(img,'RGBA')
    def P(lon,lat):
        x,y=t2(lon,lat,0); return ((x-mx0)/(mx1-mx0)*W,(y-my0)/(my1-my0)*Hh)
    if n in('kz','rail'):
        # dim outside KZ
        mask=Image.new('L',(W,Hh),0); md=ImageDraw.Draw(mask)
        for r in geo['kz']: md.polygon([P(*c) for c in r],fill=255)
        dark=Image.new('RGB',(W,Hh),(18,24,34)); img=Image.composite(img,Image.blend(img,dark,0.55),mask); d=ImageDraw.Draw(img,'RGBA')
        for lk in geo['lakes']:
            for r in lk['r']: d.polygon([P(*c) for c in r],fill=(38,92,140,255))
        sc=W/3072
        for rv in geo['rivers']:
            wdt=max(1,int((4 if rv['sr']<=4 else 2.5)*sc*(2 if n=='rail' else 1)))
            for l in rv['l']: d.line([P(*c) for c in l],fill=(70,140,200,230),width=wdt,joint='curve')
        for r in geo['kz'][:1]: d.line([P(*c) for c in r]+[P(*r[0])],fill=(255,214,90,255),width=max(2,int(5*sc)),joint='curve')
    os.makedirs('assets/maps',exist_ok=True)
    img.save(f'assets/maps/{n}.jpg',quality=90)
    # heightmap 257 grid (or proportional)
    gw=256; gh=max(2,int(gw*Hh/W))
    G=np.array(Image.fromarray(H).resize((gw,gh),Image.BILINEAR)).astype(np.float32)
    G=np.maximum(G,-30)
    G.tofile(f'assets/maps/{n}.h.bin')
    json.dump({'bbox':bb,'merc':[mx0,my0,mx1,my1],'W':W,'H':Hh,'gw':gw,'gh':gh,'mpp':cell},open(f'assets/maps/{n}.json','w'))
    print(n,W,Hh,'h',float(G.min()),float(G.max()))
