import sys,re,urllib.request,urllib.parse,time
def get(u):
    r=urllib.request.Request(u,headers={'User-Agent':'kz35-video/1.0 (educational)'})
    try: return urllib.request.urlopen(r,timeout=30).read().decode()
    except Exception as e: return 'ERR '+str(e)
for arg in sys.argv[1:]:
    lang,title=arg.split(':',1)
    h=get(f"https://{lang}.wikipedia.org/wiki/"+urllib.parse.quote(title.replace(' ','_')))
    if h.startswith('ERR'): print(arg,'|',h); time.sleep(3); continue
    imgs=re.findall(r'<a href="/wiki/((?:File|Файл)[^"]+)"[^>]*>\s*<img[^>]+src="(//upload\.wikimedia\.org/[^"]+)"',h)
    print(arg,'|',len(imgs))
    for f,s in imgs[:6]: print('   ',urllib.parse.unquote(f),'|',s)
    time.sleep(3)
