# Ресми/ақпараттық сайттардан бет суретін (og:image) алу: python3 src/fetch_web.py key url [key url ...]
# Нәтиже: assets/photos/<key>.jpg + data/web_meta.json (дереккөз беті, сурет URL)
import sys,re,json,os,urllib.request,urllib.parse,html
UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36'}
meta=json.load(open('data/web_meta.json')) if os.path.exists('data/web_meta.json') else {}
a=sys.argv[1:]
for key,url in zip(a[::2],a[1::2]):
    try:
        page=urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=40).read().decode('utf-8','ignore')
        m=re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)',page) or re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image',page)
        t=re.search(r'<title>(.*?)</title>',page,re.S)
        if not m: print(key,'NO og:image'); continue
        img=html.unescape(m.group(1)); img=urllib.parse.urljoin(url,img) if not img.startswith('http') else img
        data=urllib.request.urlopen(urllib.request.Request(img,headers=UA),timeout=60).read()
        out=f'assets/photos/{key}.jpg'; open(out,'wb').write(data)
        meta[key]=dict(source=url,image=img,title=html.unescape(t.group(1).strip())[:200] if t else '',license='Редакциялық пайдалану; құқық дереккөз сайтқа тиесілі')
        print(key,'OK',len(data),img[:100])
    except Exception as e: print(key,'ERR',e)
json.dump(meta,open('data/web_meta.json','w'),ensure_ascii=False,indent=1)
