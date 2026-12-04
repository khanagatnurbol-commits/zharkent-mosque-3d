# Кіріспе: ғарыштан Жер (NASA Blue Marble, public domain) -> Қазақстанға жақындау. Ортографиялық проекция, numpy.
import numpy as np, subprocess
from PIL import Image
W,H=1080,1920; FPS=30; SEC=4.6; NF=int(SEC*FPS)
tex=np.asarray(Image.open('assets/maps/bluemarble_bmng.jpg').convert('RGB')).astype(np.float32)/255
TH,TW,_=tex.shape
rng=np.random.default_rng(3)
stars=np.zeros((H,W,3),np.float32)
idx=rng.integers(0,H*W,2500); v=rng.random(2500)**3
stars.reshape(-1,3)[idx]=v[:,None]*np.array([0.9,0.95,1.0])
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
CX,CY=540,760   # карта орталығы кадрда
def ease(x): return x*x*(3-2*x)
def frame(k):
    u=k/(NF-1); e=ease(u); ez=u**2.2
    R=330*np.exp(np.log(2080/330)*ez)
    lon0=np.radians(20+(67.3-20)*e); lat0=np.radians(18+(48.0-18)*e)
    cx=540; cy=960+(CY-960)*e
    x=(xx-cx)/R; y=-(yy-cy)/R; r2=x*x+y*y; m=r2<=1
    z=np.sqrt(np.clip(1-r2,0,1))
    # inverse ortho
    lat=np.arcsin(np.clip(z*np.sin(lat0)+y*np.cos(lat0),-1,1))
    lon=lon0+np.arctan2(x,z*np.cos(lat0)-y*np.sin(lat0))
    tx=((np.degrees(lon)+180)%360)/360*(TW-1); ty=(90-np.degrees(lat))/180*(TH-1)
    # bilinear
    x0=np.floor(tx).astype(int); y0=np.floor(ty).astype(int); fx=(tx-x0)[...,None]; fy=(ty-y0)[...,None]
    x1=(x0+1)%TW; y1=np.minimum(y0+1,TH-1)
    c=(tex[y0,x0]*(1-fx)*(1-fy)+tex[y0,x1]*fx*(1-fy)+tex[y1,x0]*(1-fx)*fy+tex[y1,x1]*fx*fy)
    # жарық
    L=np.array([-0.5,0.45,0.75]); L/=np.linalg.norm(L)
    shade=np.clip(x*L[0]+y*L[1]+z*L[2],0,1)
    light=0.25+0.85*shade**0.8
    c=c*light[...,None]
    c=c*np.array([0.95,1.0,1.08])
    # атмосфера (лимб)
    rim=np.clip(1-z,0,1)**3
    c=c+rim[...,None]*np.array([0.25,0.55,1.0])*0.8
    img=stars*(1-0.0)
    img=np.where(m[...,None],c,img)
    d=np.sqrt(r2)
    glow=np.exp(-np.maximum(d-1,0)*R/22)*(d>1)
    img=img+glow[...,None]*np.array([0.18,0.45,1.0])*0.7
    # соңында қою көкке бояу (картаға ауысу үшін)
    fade=np.clip((u-0.82)/0.18,0,1)
    img=img*(1-0.35*fade)
    return (np.clip(img,0,1)*255).astype(np.uint8)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','14','-preset','slow','-pix_fmt','yuv420p','assets/videos/globe_intro.mp4'],stdin=subprocess.PIPE)
for k in range(NF): p.stdin.write(frame(k).tobytes())
p.stdin.close(); p.wait()
Image.fromarray(frame(0)).save('/tmp/claude-0/s/083852945197/scratchpad/globe0.jpg'); Image.fromarray(frame(NF-1)).save('/tmp/claude-0/s/083852945197/scratchpad/globeN.jpg')
print('ok',NF)
