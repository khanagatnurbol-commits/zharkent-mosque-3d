import json, math, pyarrow.parquet as pq, shapely
from PIL import Image, ImageDraw
S=json.load(open('data/sat.json')); Z=S['z']
def px(lon,lat):
    r=math.radians(lat); x=(lon+180)/360*2**Z; y=(1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**Z
    return ((x-S['xa'])*256,(y-S['ya'])*256)
im=Image.open('data/sat.jpg'); d=ImageDraw.Draw(im)
t=pq.read_table('data/segments.parquet').to_pylist()
col={'Қабанбай Батыр даңғылы':'red','Республика даңғылы':'yellow','Бөгенбай Батыр даңғылы':'cyan'}
for r in t:
    n=(r['names'] or {}).get('primary')
    if n in col:
        g=shapely.from_wkb(r['geometry']); d.line([px(*c) for c in g.coords],fill=col[n],width=6)
for n,(lo,la) in {'KhanShatyr':(71.40384,51.1325),'Arena':(71.40899,51.10605),'EXPO':(71.42145,51.09278),'Baiterek':(71.43045,51.12829)}.items():
    x,y=px(lo,la); d.ellipse([x-15,y-15,x+15,y+15],outline='magenta',width=5); d.text((x+20,y),n,fill='white')
x0,y0=px(71.37,51.195); x1,y1=px(71.48,51.06)
im.crop((int(x0),int(y0),int(x1),int(y1))).resize((900,int(900*(y1-y0)/(x1-x0)))).save('/tmp/claude-0/s/243535449148/scratchpad/check.jpg')
