import sys,re,urllib.request,urllib.parse,time,json,os,html
H={'User-Agent':'kz35-video/1.0 (educational)'}
def get(u,b=False):
    for i in range(4):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60).read(); return d if b else d.decode()
        except Exception as e: print('  retry',e); time.sleep(8)
meta=json.load(open('assets/photos/meta.json')) if os.path.exists('assets/photos/meta.json') else {}
for arg in sys.argv[1:]:
    key,fn=arg.split('=',1)
    h=get('https://commons.wikimedia.org/wiki/File:'+urllib.parse.quote(fn.replace(' ','_')))
    if not h: print(key,'FAIL'); continue
    m=re.search(r'href="(https://upload\.wikimedia\.org/wikipedia/commons/[0-9a-f]/[0-9a-f]{2}/[^"]+)"',h)
    lic=[x.strip() for x in re.findall(r'licensetpl&#95;short"[^>]*>([^<]+)<',h)] or ['?']
    au=re.search(r'fileinfotpl_aut.*?<td[^>]*>(.*?)</td>',h,re.S)
    author=re.sub('<[^>]+>','',au.group(1)).strip() if au else ''
    url=m.group(1).split('?')[0]; name=url.split('/')[-1]
    tm=re.search(r'(https://thumb\.wikimedia\.org/wikipedia/commons/thumb/[^" ]+/960px-[^" ?]+)',h)
    thumb=tm.group(1) if tm else url
    ext=os.path.splitext(name)[1].lower().replace('jpeg','jpg')
    d=get(thumb,True) or get(url,True)
    open(f'assets/photos/{key}{ext}','wb').write(d)
    meta[key]={'file':fn,'lic':lic[0] if lic else '?','author':html.unescape(author)[:80],'path':f'assets/photos/{key}{ext}'}
    print(key,meta[key]); time.sleep(6)
json.dump(meta,open('assets/photos/meta.json','w'),ensure_ascii=False,indent=1)
