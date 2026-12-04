# Wikimedia-дан суреттерді лицензия метадеректерімен жүктеу.
# python3 src/fetch_media.py plan.json  -> assets/photos/<key>.jpg + data/media_meta.json
import json,sys,time,re,urllib.request,urllib.parse,urllib.error,os,html
UA={'User-Agent':'doc-video-research/1.0 (educational documentary)'}
def get(url,data=None,tries=60):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url,data=data,headers=UA),timeout=90).read()
        except urllib.error.HTTPError as e:
            print('  http',e.code,'retry',file=sys.stderr); time.sleep(min(120,20*(i+1)))
    raise SystemExit('failed '+url)
plan=json.load(open(sys.argv[1]))      # [{key, file, wiki}]
meta=json.load(open('data/media_meta.json')) if os.path.exists('data/media_meta.json') else {}
todo=[p for p in plan if p['key'] not in meta]
for wiki in sorted(set(p.get('wiki','commons') for p in todo)):
    items=[p for p in todo if p.get('wiki','commons')==wiki]
    host='commons.wikimedia.org' if wiki=='commons' else f'{wiki}.wikipedia.org'
    for ch in [items[i:i+40] for i in range(0,len(items),40)]:
        q=dict(action='query',format='json',formatversion=2,prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=1100,
               titles='|'.join('File:'+p['file'].replace('_',' ') for p in ch))
        r=json.loads(get(f'https://{host}/w/api.php',urllib.parse.urlencode(q).encode()))
        norm={n['from']:n['to'] for n in r['query'].get('normalized',[])}
        pages={p['title']:p for p in r['query']['pages']}
        for p in ch:
            t='File:'+p['file'].replace('_',' '); t=norm.get(t,t); pg=pages.get(t)
            if not pg or 'imageinfo' not in pg: print('MISSING',p['key'],p['file']); continue
            ii=pg['imageinfo'][0]; em=ii.get('extmetadata',{})
            clean=lambda k: re.sub('<[^>]+>','',html.unescape(em.get(k,{}).get('value',''))).strip()[:300]
            meta[p['key']]=dict(file=p['file'],wiki=wiki,page=ii.get('descriptionurl'),thumb=ii.get('thumburl') or ii['url'],
                author=clean('Artist'),license=clean('LicenseShortName'),licenseUrl=clean('LicenseUrl'),credit=clean('Credit'),
                usage=clean('UsageTerms'),size=[ii.get('width'),ii.get('height')])
        time.sleep(4)
        json.dump(meta,open('data/media_meta.json','w'),ensure_ascii=False,indent=1)
json.dump(meta,open('data/media_meta.json','w'),ensure_ascii=False,indent=1)
os.makedirs('assets/photos',exist_ok=True)
for k,m in meta.items():
    ext=os.path.splitext(m['thumb'])[1].lower().split('?')[0]
    if ext in ('.svg',): ext='.png'
    out=f'assets/photos/{k}{ext if ext in (".jpg",".jpeg",".png",".gif") else ".jpg"}'
    if os.path.exists(out): m['local']=out[7:]; continue
    open(out,'wb').write(get(m['thumb'])); m['local']=out[7:]; print('got',k,m['license']); time.sleep(4)
json.dump(meta,open('data/media_meta.json','w'),ensure_ascii=False,indent=1)
