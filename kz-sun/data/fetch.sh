set -e
cd "$(dirname "$0")"
Z=6
# lon 44..90, lat 38..57
python3 - <<'P' > tiles.txt
import math
def t(lon,lat,z):
  n=2**z; x=int((lon+180)/360*n); r=math.radians(lat); y=int((1-math.asinh(math.tan(r))/math.pi)/2*n); return x,y
z=6;x0,y0=t(44,57,z);x1,y1=t(90,38,z)
for x in range(x0,x1+1):
  for y in range(y0,y1+1): print(z,x,y)
P
while read z x y; do f=dem/$z-$x-$y.png; [ -s $f ] || curl -sf -m 60 -o $f https://s3.amazonaws.com/elevation-tiles-prod/terrarium/$z/$x/$y.png & done < tiles.txt; wait
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
[ -s admin0.geojson ] || curl -sf -o admin0.geojson $NE/ne_10m_admin_0_countries.geojson
[ -s admin1.geojson ] || curl -sf -o admin1.geojson $NE/ne_10m_admin_1_states_provinces.geojson
[ -s lakes.geojson ] || curl -sf -o lakes.geojson $NE/ne_10m_lakes.geojson
[ -s rivers.geojson ] || curl -sf -o rivers.geojson $NE/ne_10m_rivers_lake_centerlines.geojson
ls dem | wc -l; ls -la *.geojson
