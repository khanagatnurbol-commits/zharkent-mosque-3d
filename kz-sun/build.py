# Монтаж кадрлары → MP4 (H.264 + AAC, CRF 21, yuv420p, faststart)
import subprocess,os,json,sys
from concurrent.futures import ThreadPoolExecutor
os.makedirs('build/comp',exist_ok=True)
c={d:(max(int(f[:5]) for f in os.listdir('frames/'+d) if f.endswith('.jpg'))+1 if d=='map' else len([f for f in os.listdir('frames/'+d) if f.endswith('.jpg')])) for d in os.listdir('frames') if os.path.isdir('frames/'+d)}
json.dump(c,open('frames/count.json','w'))
N=2400
def run(a):
  b=min(a+100,N)
  if all(os.path.exists(f'build/comp/{i:05d}.jpg') for i in range(a,b)): return
  r=subprocess.run(['node','render.mjs','compose','comp=1','80','build/comp','30',str(a),str(b)],capture_output=True,text=True)
  print('ok' if r.returncode==0 else 'ERR '+r.stderr[-300:],a,flush=True)
with ThreadPoolExecutor(4) as ex: list(ex.map(run,range(0,N,100)))
out=sys.argv[1] if len(sys.argv)>1 else 'build/kz_sun_v1.mp4'
subprocess.run(['ffmpeg','-y','-v','error','-framerate','30','-i','build/comp/%05d.jpg','-i','audio/mix_norm.wav',
 '-c:v','libx264','-preset','slow','-crf','21','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k','-ar','48000',
 '-t','80','-movflags','+faststart',out],check=True)
print('VIDEO',out)
