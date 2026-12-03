import json,time,urllib.request,urllib.parse,sys,os
UA='KZ35DocBot/1.0 (educational documentary; contact via github)'
def get(url,tries=12):
    for i in range(tries):
        try:
            r=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=60)
            return r.read()
        except urllib.error.HTTPError as e:
            if e.code==429: time.sleep(15*(i+1)); continue
            raise
    raise Exception('429 forever '+url)
arts=json.load(open(sys.argv[1])); out=sys.argv[2]
res=json.load(open(out)) if os.path.exists(out) else {}
for key,(lang,title) in arts.items():
    if key in res: continue
    q={'action':'query','format':'json','generator':'images','titles':title,'gimlimit':'50','prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':'1080','redirects':'1'}
    d=json.loads(get(f'https://{lang}.wikipedia.org/w/api.php?'+urllib.parse.urlencode(q)))
    items=[]
    for p in d.get('query',{}).get('pages',{}).values():
        ii=(p.get('imageinfo') or [{}])[0]
        if not ii or ii.get('mime') not in ('image/jpeg','image/png'): continue
        m=ii.get('extmetadata',{})
        g=lambda k:(m.get(k,{}).get('value') or '')[:200]
        items.append({'title':p['title'],'w':ii['width'],'h':ii['height'],'thumb':ii.get('thumburl'),'page':ii.get('descriptionurl'),'lic':g('LicenseShortName'),'date':g('DateTimeOriginal'),'artist':g('Artist'),'desc':g('ImageDescription')})
    res[key]=items; json.dump(res,open(out,'w'),ensure_ascii=False,indent=1)
    print(key,len(items),flush=True); time.sleep(20)
