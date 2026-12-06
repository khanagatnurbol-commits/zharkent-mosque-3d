import * as shp from 'shapefile'; import fs from 'fs';
const B=[44,38.5,90,57];
const inb=c=>c[0]>=B[0]&&c[0]<=B[2]&&c[1]>=B[1]&&c[1]<=B[3];
const flat=g=>g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:g.type==='Polygon'?g.coordinates:g.coordinates.flat();
async function rd(f,filt){const s=await shp.open(f+'.shp',f+'.dbf',{encoding:'utf-8'});const o=[];for(;;){const r=await s.read();if(r.done)break;if(filt(r.value))o.push(r.value)}return o}
const kz=await rd('data/adm0/ne_10m_admin_0_countries',f=>f.properties.ADM0_A3==='KAZ');
const nb=await rd('data/adm0/ne_10m_admin_0_countries',f=>['RUS','CHN','UZB','KGZ','TKM','MNG'].includes(f.properties.ADM0_A3));
const rv=await rd('data/rivers/ne_10m_rivers_lake_centerlines',f=>f.geometry&&flat(f.geometry).some(l=>l.some(inb)));
const lk=await rd('data/lakes/ne_10m_lakes',f=>f.geometry&&flat(f.geometry).some(l=>l.some(inb)));
const out={kz:flat(kz[0].geometry).filter(r=>r.length>20),
 nb:nb.flatMap(f=>flat(f.geometry)).filter(r=>r.some(inb)&&r.length>10),
 rivers:rv.map(f=>({n:f.properties.name,sr:f.properties.scalerank,l:flat(f.geometry).filter(l=>l.some(inb))})),
 lakes:lk.map(f=>({n:f.properties.name,r:flat(f.geometry)}))};
fs.writeFileSync('data/geo.json',JSON.stringify(out));
console.log(out.kz.length,out.kz.map(r=>r.length),out.rivers.map(r=>r.n).join(','),'\nlakes:',out.lakes.map(l=>l.n).join(','));
