# DEM мозаикасы + ҚР шекаралары -> data/kz.json, data/dem.png (equirect, lon 44..90, lat 38..57)
import json,math,numpy as np
from PIL import Image
from shapely.geometry import shape,mapping
from shapely.ops import unary_union
D='data/'
L0,L1,B0,B1=44.0,90.0,38.0,57.0
W,H=2300,950   # 0.02°
lon=L0+(np.arange(W)+.5)*(L1-L0)/W; lat=B1-(np.arange(H)+.5)*(B1-B0)/H
z=6;n=2**z
X=(lon+180)/360*n; Y=(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*n
cache={}
def tile(x,y):
  if (x,y) not in cache:
    a=np.asarray(Image.open(f'{D}dem/{z}-{x}-{y}.png').convert('RGB')).astype(np.float32)
    cache[(x,y)]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
  return cache[(x,y)]
E=np.zeros((H,W),np.float32)
XX,YY=np.meshgrid(X,Y)
tx=XX.astype(int);ty=YY.astype(int);px=((XX-tx)*256).astype(int).clip(0,255);py=((YY-ty)*256).astype(int).clip(0,255)
for (a,b) in set(zip(tx.ravel(),ty.ravel())):
  m=(tx==a)&(ty==b); E[m]=tile(a,b)[py[m],px[m]]
np.save(D+'dem.npy',E)
print('elev',E.min(),E.max())
# шекаралар
a0=json.load(open(D+'admin0.geojson'))
kz=[f for f in a0['features'] if f['properties'].get('ADM0_A3')=='KAZ'][0]
a1=json.load(open(D+'admin1.geojson'))
reg=[f for f in a1['features'] if f['properties'].get('adm0_a3')=='KAZ']
print([ (r['properties']['name'],r['properties'].get('name_en')) for r in reg])
def simp(g,t=0.01): return mapping(shape(g).simplify(t))
out={'bbox':[L0,L1,B0,B1],'kz':simp(kz['geometry']),
 'regions':[{'name':r['properties']['name'],'geom':simp(r['geometry'])} for r in reg]}
nb=[f for f in a0['features'] if f['properties'].get('ADM0_A3') in('RUS','CHN','UZB','KGZ','TKM','MNG','AZE','IRN')]
from shapely.geometry import box
bb=box(L0,B0,L1,B1)
out['neighbors']=[{'name':f['properties']['NAME'],'geom':mapping(shape(f['geometry']).intersection(bb).simplify(0.02))} for f in nb]
lk=json.load(open(D+'lakes.geojson'))
out['lakes']=[{'name':f['properties'].get('name'),'geom':mapping(shape(f['geometry']).intersection(bb).simplify(0.01))} for f in lk['features'] if shape(f['geometry']).intersects(bb) and shape(f['geometry']).area>0.05]
rv=json.load(open(D+'rivers.geojson'))
out['rivers']=[{'name':f['properties'].get('name'),'geom':mapping(shape(f['geometry']).intersection(bb).simplify(0.02))} for f in rv['features'] if f['geometry'] and shape(f['geometry']).intersects(bb) and (f['properties'].get('scalerank') or 9)<=6]
print('lakes',[l['name'] for l in out['lakes']])
s=shape(kz['geometry']); print('KZ bounds',s.bounds)
json.dump(out,open(D+'kz.json','w'))
