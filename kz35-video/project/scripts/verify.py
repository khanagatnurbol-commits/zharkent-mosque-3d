import json,time,urllib.request,urllib.parse,re,sys
UA='KZ35DocBot/1.0 (educational documentary)'
names=[l.strip() for l in open(sys.argv[1]) if l.strip()]
q={'action':'query','format':'json','titles':'|'.join('File:'+n for n in names),'prop':'imageinfo','iiprop':'size|extmetadata|url','redirects':'1'}
url='https://commons.wikimedia.org/w/api.php'
data=urllib.parse.urlencode(q).encode()
for i in range(30):
    try:
        d=json.loads(urllib.request.urlopen(urllib.request.Request(url,data=data,headers={'User-Agent':UA}),timeout=60).read()); break
    except urllib.error.HTTPError as e:
        print('retry',e.code,flush=True); time.sleep(30)
out={}
for p in d['query']['pages'].values():
    ii=(p.get('imageinfo') or [{}])[0]; m=ii.get('extmetadata',{})
    g=lambda k:re.sub('<[^>]+>','',(m.get(k,{}).get('value') or ''))[:160]
    out[p['title'][5:]]={'missing':'missing' in p,'w':ii.get('width'),'h':ii.get('height'),'lic':g('LicenseShortName'),'artist':g('Artist'),'date':g('DateTimeOriginal'),'desc':g('ImageDescription')}
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
for k,v in out.items(): print(k[:70],'|',v['missing'] and 'MISSING' or f"{v['w']}x{v['h']} | {v['lic']} | {v['artist'][:30]} | {v['date'][:20]} | {v['desc'][:80]}")
