import json,math,sys
sys.path.insert(0,'data'); from route_waypoints import W
def hav(a,b):
    R=6371.0088; l1,p1=map(math.radians,a); l2,p2=map(math.radians,b)
    return 2*R*math.asin(math.sqrt(math.sin((p2-p1)/2)**2+math.cos(p1)*math.cos(p2)*math.sin((l2-l1)/2)**2))
# densify along great circle so line hugs globe
def slerp(a,b,t):
    l1,p1=map(math.radians,a); l2,p2=map(math.radians,b)
    v1=(math.cos(p1)*math.cos(l1),math.cos(p1)*math.sin(l1),math.sin(p1)); v2=(math.cos(p2)*math.cos(l2),math.cos(p2)*math.sin(l2),math.sin(p2))
    d=math.acos(max(-1,min(1,sum(x*y for x,y in zip(v1,v2)))))
    if d<1e-9: return a
    s1=math.sin((1-t)*d)/math.sin(d); s2=math.sin(t*d)/math.sin(d); v=[s1*x+s2*y for x,y in zip(v1,v2)]
    return (math.degrees(math.atan2(v[1],v[0])),math.degrees(math.asin(v[2])))
pts=[];cum=0;keys={}
for i,(lo,la,m,k) in enumerate(W):
    if i==0: pts.append([lo,la,0,m]); keys[k]=0; continue
    a=(W[i-1][0],W[i-1][1]); b=(lo,la); d=hav(a,b); n=max(1,int(d/40))
    for j in range(1,n+1):
        p=slerp(a,b,j/n); pts.append([round(p[0],4),round(p[1],4),round(cum+d*j/n,2),m])
    cum+=d
    if k: keys[k]=round(cum,1)
print('total geodesic km',round(cum),'points',len(pts))
for k,v in keys.items(): print(k,v)
json.dump({'pts':pts,'keys':keys,'total':cum},open('public/route.json','w'))
# GeoJSON export
feats=[];cur=None
for lo,la,c,m in pts:
    if not cur or cur['properties']['mode']!=m:
        if cur: cur['geometry']['coordinates'].append([lo,la])
        cur={'type':'Feature','properties':{'mode':m,'approximate':True},'geometry':{'type':'LineString','coordinates':([feats[-1]['geometry']['coordinates'][-1]] if feats else [])}}
        feats.append(cur)
    cur['geometry']['coordinates'].append([lo,la])
json.dump({'type':'FeatureCollection','features':feats},open('route_approx.geojson','w'))
