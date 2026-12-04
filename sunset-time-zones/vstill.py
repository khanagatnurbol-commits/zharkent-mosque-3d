# usage: python3 vstill.py name kind HH:MM az posx posy posz tgtdist tgty fov [h]
import sys,json,math,subprocess
n,kind,t,az,px,py,pz,dist,ty,fov=sys.argv[1:11];h=int(sys.argv[11]) if len(sys.argv)>11 else 960
hh,mm=map(int,t.split(':'));a=math.radians(float(az));px,py,pz,dist=map(float,(px,py,pz,dist))
p={'kind':kind,'time':hh*60+mm,'pos':[px,py,pz],'tgt':[px+math.sin(a)*dist,float(ty),pz-math.cos(a)*dist],'fov':float(fov),'h':h}
S='/tmp/claude-0/s/264052586689/scratchpad/'
open(S+f'p_{n}.json','w').write(json.dumps(p))
subprocess.run(['npx','remotion','still','src/index.ts','Test',S+f't_{n}.png',f'--props={S}p_{n}.json','--log=error',f'--height={h}'],cwd='/root/video/sunset/proj')
