import shapefile,json
B='data/ne/'
r=shapefile.Reader(B+'ne_50m_admin_0_boundary_lines_land/ne_50m_admin_0_boundary_lines_land.shp')
lines=[]
for s in r.shapes():
    pts=s.points; parts=list(s.parts)+[len(pts)]
    for i in range(len(parts)-1):
        seg=[[round(x,2),round(y,2)] for x,y in pts[parts[i]:parts[i+1]]]
        if len(seg)>1: lines.append(seg)
json.dump(lines,open('public/borders.json','w'),separators=(',',':'))
r=shapefile.Reader(B+'ne_50m_admin_0_countries/ne_50m_admin_0_countries.shp',encoding='utf-8')
f=[x[0] for x in r.fields[1:]]
out={}
for sr in r.shapeRecords():
    d=dict(zip(f,sr.record))
    if d['ADM0_A3'] in ('KAZ',):
        s=sr.shape;pts=s.points;parts=list(s.parts)+[len(pts)]
        out[d['ADM0_A3']]=[[[round(x,3),round(y,3)] for x,y in pts[parts[i]:parts[i+1]]] for i in range(len(parts)-1)]
json.dump(out,open('public/kaz.json','w'),separators=(',',':'))
print(len(lines),{k:sum(len(p) for p in v) for k,v in out.items()})
