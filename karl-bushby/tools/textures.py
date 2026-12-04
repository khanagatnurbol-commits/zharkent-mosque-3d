import numpy as np, math, os, io, time, urllib.request, json
from PIL import Image, ImageFilter, ImageEnhance
Image.MAX_IMAGE_PIXELS=None
R='/home/user/zharkent-mosque-3d/karl-bushby'
os.makedirs(R+'/public/tex',exist_ok=True)
def grade(im, sat=1.05, con=1.08, bri=0.92):
    im=ImageEnhance.Color(im).enhance(sat); im=ImageEnhance.Contrast(im).enhance(con); im=ImageEnhance.Brightness(im).enhance(bri)
    a=np.asarray(im).astype(np.float32)/255
    # teal-orange cinematic: lift shadows to teal, warm highlights
    l=a.mean(axis=2,keepdims=True)
    a=a+ (1-l)*np.array([-0.015,0.005,0.03]) + l*np.array([0.02,0.005,-0.02])
    return Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
if not os.path.exists(R+'/public/tex/earth.jpg'):
    im=Image.open(R+'/data/ne/NE1_HR_LC_SR_W/NE1_HR_LC_SR_W.tif').convert('RGB')
    im=im.resize((8192,4096),Image.LANCZOS)
    grade(im).save(R+'/public/tex/earth.jpg',quality=92)
    print('earth ok')
# EOX patches (Sentinel-2 cloudless 2016, CC BY 4.0)
def tile(z,x,y):
    p=f'/tmp/claude-0/s/157258998329/scratchpad/tiles/{z}_{x}_{y}.jpg'
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p),exist_ok=True)
        for t in range(4):
            try:
                d=urllib.request.urlopen(urllib.request.Request(f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',headers={'User-Agent':'ResearchClient/1.0'}),timeout=30).read()
                open(p,'wb').write(d);break
            except Exception as e: time.sleep(2)
    return Image.open(p).convert('RGB')
def merc(lat): return math.log(math.tan(math.pi/4+math.radians(lat)/2))
def patch(name,lon0,lon1,lat0,lat1,z,W):
    n=2**z
    tx0=int((lon0+180)/360*n); tx1=int((lon1+180)/360*n)
    ty=lambda lat:(1-merc(lat)/math.pi)/2*n
    ty0=int(ty(lat1)); ty1=int(ty(lat0))
    mos=Image.new('RGB',((tx1-tx0+1)*256,(ty1-ty0+1)*256))
    for x in range(tx0,tx1+1):
        for y in range(ty0,ty1+1): mos.paste(tile(z,x,y),((x-tx0)*256,(y-ty0)*256))
    M=np.asarray(mos)
    H=int(W*(lat1-lat0)/(lon1-lon0))
    lons=lon0+(np.arange(W)+.5)/W*(lon1-lon0); lats=lat1-(np.arange(H)+.5)/H*(lat1-lat0)
    px=((lons+180)/360*n-tx0)*256; py=((1-np.log(np.tan(np.pi/4+np.radians(lats)/2))/np.pi)/2*n-ty0)*256
    X,Y=np.meshgrid(px,py); out=M[np.clip(Y.astype(int),0,M.shape[0]-1),np.clip(X.astype(int),0,M.shape[1]-1)]
    im=grade(Image.fromarray(out),sat=1.1,con=1.1,bri=1.0)
    # feather alpha
    fx=np.minimum(np.arange(W),np.arange(W)[::-1])/(W*0.12); fy=np.minimum(np.arange(H),np.arange(H)[::-1])/(H*0.12)
    A=np.clip(np.minimum.outer(np.clip(fy,0,1),np.clip(fx,0,1)),0,1); A=A*A*(3-2*A)
    rgba=np.dstack([np.asarray(im),(A*255).astype(np.uint8)])
    Image.fromarray(rgba,'RGBA').save(R+f'/public/tex/{name}.png',optimize=False)
    return dict(name=name,lon0=lon0,lon1=lon1,lat0=lat0,lat1=lat1)
P=json.load(open(R+'/public/tex/patches.json')) if os.path.exists(R+'/public/tex/patches.json') else []
have={p['name'] for p in P}
for args in [('darien',-81,-74,5.5,10.5,8,2048),('bering',-174,-158,61.5,68,7,2048),('caspian',45,57,37,47.5,7,2048),('bosporus',26,32,39.5,42.5,9,2048),('channel',-3,3,49.5,54.5,8,2048)]:
    if args[0] in have: continue
    P.append(patch(*args)); print('patch',args[0])
    json.dump(P,open(R+'/public/tex/patches.json','w'))
