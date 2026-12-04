# Географиялық координатты (lon,lat) карта SVG координатына айналдыру.
# regions.json (geokz 2024, MIT) UTM 42N проекциясында екені анықталды (GADM контурымен IoU=0.985).
import json
from pyproj import Transformer
from shapely.geometry import shape
K=shape(json.load(open('assets/maps/kz_0_gadm36.json'))['features'][0]['geometry']).simplify(0.02)
tr=Transformer.from_crs('EPSG:4326','EPSG:32642',always_xy=True)
from shapely.ops import transform
P=transform(lambda x,y,z=None:tr.transform(x,y),K); b=P.bounds
s=min(580.4/(b[2]-b[0]),320/(b[3]-b[1]))
def to_svg(lon,lat):
    x,y=tr.transform(lon,lat); return round(s*x+10-s*b[0],2), round(-s*y+10+s*b[3],2)
if __name__=='__main__':
    for n,(lo,la) in dict(Astana=(71.43,51.13),Almaty=(76.92,43.25),Shymkent=(69.6,42.32),Aktau=(51.2,43.65),Oskemen=(82.61,49.95)).items(): print(n,to_svg(lo,la))
