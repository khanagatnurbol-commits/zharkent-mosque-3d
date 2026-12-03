import json,sys,time,hashlib,urllib.request,urllib.parse,os
from PIL import Image
UA='KZ35DocBot/1.0 (educational documentary)'
man_p='assets/photos.json'
man=json.load(open(man_p)) if os.path.exists(man_p) else {}
todo=json.load(open(sys.argv[1]))
for key,(fname,credit,lic,src_w) in todo.items():
    if key in man and man[key]['name']==fname: continue
    n=fname.replace(' ','_'); h=hashlib.md5(n.encode()).hexdigest(); q=urllib.parse.quote(n)
    ext=n.rsplit('.',1)[1].lower()
    urls=[]
    if src_w and src_w>1600 and ext in('jpg','jpeg','png'): urls.append(f'https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/1920px-{q}')
    if src_w and src_w<=1600: urls.append(f'https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{500 if src_w>500 else 330}px-{q}')
    urls.append(f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{q}')
    ok=False
    for u in urls:
        for i in range(4):
            try:
                data=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=120).read(); ok=True; break
            except urllib.error.HTTPError as e:
                if e.code==429: time.sleep(20*(i+1)); continue
                print(key,'HTTP',e.code,u,flush=True); break
        if ok: break
    if not ok: print('FAIL',key,flush=True); continue
    raw=f'assets/photos/{key}.{ext}'; open(raw,'wb').write(data)
    im=Image.open(raw).convert('RGB')
    if im.width>1920: im=im.resize((1920,int(im.height*1920/im.width)),Image.LANCZOS)
    im.save(f'public/photos/{key}.jpg',quality=90)
    man[key]={'name':fname,'file':f'{key}.jpg','w':im.width,'h':im.height,'credit':credit,'lic':lic,'page':'https://commons.wikimedia.org/wiki/File:'+n}
    json.dump(man,open(man_p,'w'),ensure_ascii=False,indent=1)
    print('ok',key,im.size,flush=True); time.sleep(10)
ts='export const PHOTOS: Record<string,{file:string;w:number;h:number;credit:string}> = '+json.dumps({k:{'file':v['file'],'w':v['w'],'h':v['h'],'credit':v['credit']} for k,v in man.items()},ensure_ascii=False)+';\n'
open('src/photos.ts','w').write(ts)
