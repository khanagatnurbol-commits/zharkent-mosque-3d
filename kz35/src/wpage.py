import sys,re,urllib.request,urllib.parse,time,html
def get(lang,title):
    u=f"https://{lang}.wikipedia.org/wiki/"+urllib.parse.quote(title.replace(' ','_'))
    r=urllib.request.Request(u,headers={'User-Agent':'kz35-video/1.0 (educational)'})
    try: return urllib.request.urlopen(r,timeout=30).read().decode()
    except Exception as e: return 'ERR '+str(e)
for arg in sys.argv[1:]:
    lang,title=arg.split(':',1)
    h=get(lang,title)
    if h.startswith('ERR'): print(title,'|',h); continue
    m=re.search(r'class="geo"[^>]*>\s*([-\d.]+)[;,]\s*([-\d.]+)',h)
    if not m:
        m2=re.search(r'data-lat="([-\d.]+)"[^>]*data-lon="([-\d.]+)"',h)
        m=m2
    imgs=re.findall(r'class="infobox[^"]*".*?<img[^>]+src="(//upload\.wikimedia\.org/[^"]+)"',h,re.S)[:1]
    print(title,'|',m.groups() if m else None,'|',imgs[0] if imgs else '')
    time.sleep(1.5)
