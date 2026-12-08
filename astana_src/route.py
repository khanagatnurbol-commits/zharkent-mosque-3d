import pyarrow.parquet as pq, shapely, numpy as np, json, math
t=pq.read_table('data/segments.parquet').to_pylist()
pts=[]
for r in t:
    n=(r['names'] or {}).get('primary') or ''
    if n in ('Қабанбай Батыр даңғылы','Республика даңғылы'):
        g=shapely.from_wkb(r['geometry']); pts+=list(g.coords)
    if n=='Бөгенбай Батыр даңғылы':
        pass
P=np.array(pts)
# bin by lat
bins=np.arange(51.065,51.20,0.0015); line=[]
for a,b in zip(bins[:-1],bins[1:]):
    m=(P[:,1]>=a)&(P[:,1]<b)
    if m.sum(): line.append((P[m,0].mean(),P[m,1].mean()))
line=np.array(line)
for p in line: print(round(p[0],4),round(p[1],4))
line=[p for p in line if not (abs(p[0]-71.4334)<1e-3)]
line=np.array([p for p in line if p[1]<=51.1778])
def m(p): return np.array([(p[0]-71.42)*111320*math.cos(math.radians(51.13)),(p[1]-51.13)*110574])
L=np.array([m(p) for p in line]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]
print('total km',d[-1]/1000)
