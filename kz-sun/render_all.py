# Барлық түсірілімді рендерлеу (параллель, кадр файлы бар болса өткізеді)
import json,subprocess,os,sys,math
from concurrent.futures import ThreadPoolExecutor
S=json.load(open('shots.json')); only=set(sys.argv[1:])
jobs=[]
for s in S:
  if only and s['id'] not in only: continue
  out=f"frames/{s['id']}"
  if 'ranges' in s:
    for a,b in s['ranges']:
      f0,f1=round(a*30),round(b*30)
      for c in range(f0,f1,60): jobs.append((s,out,str(80),c,min(c+60,f1)))
  else:
    n=round(s['dur']*30)
    for c in range(0,n,40): jobs.append((s,out,str(s['dur']),c,min(c+40,n)))
def run(j):
  s,out,dur,a,b=j
  if all(os.path.exists(f"{out}/{i:05d}.jpg") for i in range(a,b)): return
  r=subprocess.run(['node','render.mjs',s['scene'],s['q'],dur,out,'30',str(a),str(b)],capture_output=True,text=True)
  if r.returncode: print('ERR',s['id'],a,r.stderr[-400:],flush=True)
  else: print('ok',s['id'],a,b,flush=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(run,jobs))
print('DONE')
