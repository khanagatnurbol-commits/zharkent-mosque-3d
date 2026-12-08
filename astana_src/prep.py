import json, math, numpy as np, pyarrow.parquet as pq, shapely
from shapely.geometry import LineString, Point
LON0,LAT0=71.415,51.125; KX=111320*math.cos(math.radians(LAT0)); KY=110574
def m(lon,lat): return [round((lon-LON0)*KX,1), round(-(lat-LAT0)*KY,1)]  # x east, z south
segs=pq.read_table('data/segments.parquet').to_pylist()
def named(n): return [shapely.from_wkb(r['geometry']) for r in segs if ((r['names'] or {}).get('primary'))==n]
# route centerline from lat bins (as validated)
pts=[]
for n in ('Қабанбай Батыр даңғылы','Республика даңғылы'):
    for g in named(n): pts+=list(g.coords)
P=np.array(pts); line=[]
for a in np.arange(51.0695,51.1785,0.0012):
    mk=(P[:,1]>=a)&(P[:,1]<a+0.0012)
    if mk.sum(): line.append((P[mk,0].mean(),P[mk,1].mean()))
line=[p for p in line if not (p[1]>51.1505 and p[1]<51.1545 and p[0]>71.430)]
line=[p for p in line if p[1]<=51.1778]
L=np.array([m(*p) for p in line])
# smooth
for _ in range(3): L[1:-1]=(L[:-2]+2*L[1:-1]+L[2:])/4
ls=LineString(L); print('route km',ls.length/1000)
R=[list(map(lambda v:round(v,1),ls.interpolate(d).coords[0])) for d in np.arange(0,ls.length,20)]+[list(ls.coords[-1])]
bog=[]
for g in named('Бөгенбай Батыр даңғылы'): bog.append([m(*c) for c in g.coords])
# major roads for map glow? skip. buildings within 2.8km of route
rbuf=ls.buffer(3000)
B=[]
for r in pq.read_table('data/buildings.parquet').to_pylist():
    g=shapely.from_wkb(r['geometry'])
    polys=list(g.geoms) if g.geom_type=='MultiPolygon' else [g]
    for p in polys:
        ring=[m(*c) for c in p.exterior.coords][:-1]
        if len(ring)<3: continue
        c=np.mean(ring,axis=0)
        if not rbuf.contains(Point(c)): continue
        area=shapely.Polygon(ring).area
        if area<40: continue
        h=r['height'] or ((r['num_floors'] or 0)*3.1) or (6 if area<250 else 15 if area<1200 else 24)
        if len(ring)>40: ring=[list(x) for x in shapely.Polygon(ring).simplify(1.5).exterior.coords[:-1]]
        B.append([round(h,1),[v for xy in ring for v in xy]])
print('buildings',len(B))
W=[]
for r in pq.read_table('data/water.parquet').to_pylist():
    g=shapely.from_wkb(r['geometry'])
    if g.geom_type in('Polygon','MultiPolygon'):
        for p in (g.geoms if g.geom_type=='MultiPolygon' else [g]):
            if p.area<1e-6: continue
            W.append([v for c in p.exterior.coords for v in m(*c)])
print('water',len(W))
S=json.load(open('data/sat.json')); Z=S['z']
def tl(x,y):
    lon=x/2**Z*360-180; lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*y/2**Z)))); return lon,lat
lo0,la0=tl(S['xa'],S['ya']); lo1,la1=tl(S['xa']+S['W']/256,S['ya']+S['H']/256)
LM={'Хан Шатыр':(71.40384,51.1325),'Бәйтерек':(71.43045,51.12829),'Ақорда':(71.44644,51.1258),'EXPO':(71.4150,51.0890),'Астана Арена':(71.4052,51.1053)}
json.dump({'route':R,'bog':bog,'buildings':B,'water':W,'sat':[*m(lo0,la0),*m(lo1,la1)],
  'lm':{k:m(*v) for k,v in LM.items()}},open('data/scene.json','w'),separators=(',',':'))
