import json,math
Z=9
def px(lon,lat):
    r=math.radians(lat)
    return ((lon+180)/360*256*2**Z, (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*256*2**Z)
def dp(pts,eps):
    if len(pts)<3: return pts
    (x1,y1),(x2,y2)=pts[0],pts[-1]; dx,dy=x2-x1,y2-y1; L=math.hypot(dx,dy) or 1e-9
    i,dm=0,0
    for k in range(1,len(pts)-1):
        d=abs(dy*pts[k][0]-dx*pts[k][1]+x2*y1-y2*x1)/L
        if d>dm: i,dm=k,d
    if dm>eps: return dp(pts[:i+1],eps)[:-1]+dp(pts[i:],eps)
    return [pts[0],pts[-1]]
def rings(geom):
    if geom['type']=='Polygon': return geom['coordinates']
    return [r for p in geom['coordinates'] for r in p]
def path(geom,eps,minlen=0):
    out=''
    for ring in rings(geom):
        p=[px(*c[:2]) for c in ring]
        if len(ring)<minlen: continue
        far=max(range(len(p)),key=lambda k:(p[k][0]-p[0][0])**2+(p[k][1]-p[0][1])**2)
        p=dp(p[:far+1],eps)[:-1]+dp(p[far:],eps)
        if len(p)<3: continue
        out+='M'+' L'.join(f'{x:.0f} {y:.0f}' for x,y in p)+'Z'
    return out
def feat(f,name): return next(x for x in json.load(open(f))['features'] if x['properties']['shapeName']==name)
G={}
G['kz']=path(json.load(open('KAZ_ADM0.geojson'))['features'][0]['geometry'],40,50)
G['akmola']=path(feat('KAZ_ADM1.geojson','Akmola Region')['geometry'],3)
G['astana']=path(feat('KAZ_ADM1.geojson','Astana')['geometry'],2)
adm2=json.load(open('KAZ_ADM2.geojson'))['features']
G['districts']={}
for n,k in [('Esil`skiy','esil'),('Ereymengauskiy','ereymentau'),('Shuchinskiy','burabay'),('Korgalzhynskiy','korgalzhyn')]:
    G['districts'][k]=path(next(f for f in adm2 if f['properties']['shapeName']==n)['geometry'],3)
# all Akmola districts for faint inner lines
akm_names=['Akkol`skiy','Arshalynskiy','Astrakhansiy','Atbasarskiy','Bulandynskiy','Egindykol`skiy','Enbekshil`derskiy','Ereymengauskiy','Esil`skiy','Korgalzhynskiy','Sandyktauskiy','Shortandinskiy','Shuchinskiy','Tselinogradskiy','Zerendinskiy','Zhaksynskiy','Zharkainskiy']
G['akm_districts']=''.join(path(f['geometry'],4) for f in adm2 if f['properties']['shapeName'] in akm_names)
P={'astana':(71.43,51.13),'kzc':(67.0,48.3),'kokshetau':(69.39,53.28),
 'kalachi':(66.5286,52.2472),'kumai':(72.68,51.72),'kobeituz':(73.5475,51.7425),'zhumbaktas':(70.262,53.082),'kenesary':(70.251,53.059),'bytygai':(70.04,50.585),'korgalzhyn':(69.6,50.45)}
G['pts']={k:px(*v) for k,v in P.items()}
M=json.load(open('mosaics.json'))
G['mosaics']={k:{'x':v['x0']*256*2**(Z-v['z']),'y':v['y0']*256*2**(Z-v['z']),'w':v['w']*2**(Z-v['z']),'h':v['h']*2**(Z-v['z'])} for k,v in M.items()}
# akmola bbox
xs=[float(t.split()[0].lstrip('MLZ ')) for t in G['akmola'].replace('Z','').replace('M',' L').split(' L') if t.strip()]
json.dump(G,open('../geo.json','w'))
print({k:len(v) if isinstance(v,str) else '' for k,v in G.items()}, G['pts']['astana'])
