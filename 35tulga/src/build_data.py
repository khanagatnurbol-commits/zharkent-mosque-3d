# persons_src.py + regions + timeline -> data/persons.json, assets/maps/regions_video.json
import json,re,sys,math
sys.path.insert(0,'src'); sys.path.insert(0,'data')
from geo import to_svg
from persons_src import P
from shapely.geometry import Polygon
from shapely.ops import unary_union
R=json.load(open('assets/maps/regions_svg_source.json'))
def parse(p):
    polys=[]
    for sub in re.split(r'(?=M )',p):
        nums=re.findall(r'-?\d+\.?\d*',sub); pts=[(float(nums[i]),float(nums[i+1])) for i in range(0,len(nums)-1,2)]
        if len(pts)>=3: polys.append(Polygon(pts).buffer(0))
    return unary_union(polys)
regions=[]; G={}
for r in R:
    g=parse(r['path']); G[r['pcode']]=g
    regions.append(dict(pcode=r['pcode'],name=r['name_kk'],path=r['path'],bbox=[round(v,1) for v in g.bounds],cx=r['cx'],cy=r['cy']))
outline=unary_union(list(G.values())).buffer(0.25).buffer(-0.25).simplify(0.15)
def ring(c): return 'M '+' L '.join(f'{x:.1f} {y:.1f}' for x,y in c.coords)+' Z'
geoms=[outline] if outline.geom_type=='Polygon' else list(outline.geoms)
opath=' '.join(ring(p.exterior) for p in geoms if p.area>3)
json.dump(dict(regions=regions,outline=opath),open('assets/maps/regions_video.json','w'),ensure_ascii=False)
T=json.load(open('data/timeline.json')); LN={l['id']:l for l in T['lines']}
cats=[(1,11,'Мемлекет және рәміздер'),(12,19,'Ғарыш, ғылым, медицина'),(20,28,'Әдебиет, мәдениет, өнер'),(29,35,'Еңбек және спорт')]
persons=[]; seen={}
for i,(name,bp,pc,lon,lat,prec,info,ach) in enumerate(P,1):
    if lon is None:
        pt=G[pc].representative_point(); x,y=round(pt.x,2),round(pt.y,2)
    else:
        x,y=to_svg(lon,lat)
        assert G[pc].buffer(1.0).contains(__import__('shapely').geometry.Point(x,y)), (name,x,y,pc)
    key=(round(x,0),round(y,0)); k=seen.get(key,0); seen[key]=k+1
    # бір қалада туғандар: нүктелер шеңбер бойымен ығысады
    ox,oy=(0,0) if k==0 else (2.2*math.cos(k*2.1),2.2*math.sin(k*2.1))
    line=LN[f'p{i:02d}']
    cat=[c for a,b,c in cats if a<=i<=b][0]
    persons.append(dict(n=i,name=name,birthplace=bp,region=pc,regionName=[r['name'] for r in regions if r['pcode']==pc][0],
        lon=lon,lat=lat,precision=prec,x=x,y=y,dx=round(ox,2),dy=round(oy,2),info=info,achievement=ach,category=cat,
        line=line['text'],start=line['start'],end=line['end'],segStart=line['segStart']))
json.dump(persons,open('data/persons.json','w'),ensure_ascii=False,indent=1)
print('ok',len(persons))
