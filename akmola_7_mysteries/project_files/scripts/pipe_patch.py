import subprocess,sys,os,numpy as np
from PIL import Image
src,out,fixdir=sys.argv[1:4]
W,H=2160,3840; N=W*H*3
dec=subprocess.Popen(['ffmpeg','-v','error','-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
i=0;p=0
while True:
    b=dec.stdout.read(N)
    if len(b)<N: break
    f=f'{fixdir}/{i}.png'
    if os.path.exists(f):
        b=np.asarray(Image.open(f).convert('RGB')).tobytes(); p+=1
    enc.stdin.write(b); i+=1
enc.stdin.close(); enc.wait(); print('frames',i,'patched',p)
