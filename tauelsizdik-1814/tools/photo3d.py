# photo -> depth (Depth Anything V2 small, onnx) -> 2.5D parallax clip
import sys, cv2, numpy as np, onnxruntime as ort, subprocess, os
src, out = sys.argv[1], sys.argv[2]
mode = sys.argv[3] if len(sys.argv) > 3 else 'dolly'
sec, fps = 14, 30
img = cv2.imread(src); h0, w0 = img.shape[:2]
s = 1280 / max(w0, h0) if max(w0, h0) > 1280 else 1
img = cv2.resize(img, (int(w0*s)//2*2, int(h0*s)//2*2), interpolation=cv2.INTER_AREA); h, w = img.shape[:2]
sess = ort.InferenceSession(os.path.expanduser('~/video/models/da2s.onnx'))
x = cv2.resize(cv2.cvtColor(img, cv2.COLOR_BGR2RGB), (518, 518)).astype(np.float32)/255
x = ((x-[0.485,0.456,0.406])/[0.229,0.224,0.225]).transpose(2,0,1)[None].astype(np.float32)
d = sess.run(None, {sess.get_inputs()[0].name: x})[0].squeeze()
d = cv2.resize(d, (w, h)); d = (d-d.min())/(d.max()-d.min()+1e-6)
d = cv2.GaussianBlur(d, (0,0), 6)
cv2.imwrite(out.replace('.mp4','_depth.png'), (d*255).astype(np.uint8))
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
cx, cy = w/2, h/2
p = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r',str(fps),'-i','-',
     '-c:v','libx264','-crf','18','-pix_fmt','yuv420p',out], stdin=subprocess.PIPE)
N = sec*fps
for i in range(N):
    t = i/(N-1); e = t*t*(3-2*t)
    e = t  # linear: constant smooth speed
    if mode == 'orbit': ox, oy, z = (e-0.5)*0.03*w, 0, 1.06
    else: ox, oy, z = (e-0.5)*0.014*w, (e-0.5)*-0.006*h, 1.05 + 0.06*e
    zl = 1 + (z-1)*(0.35 + 0.9*d)          # near pixels scale more
    mx = cx + (xx-cx)/zl - ox*(d-0.5)
    my = cy + (yy-cy)/zl - oy*(d-0.5)
    fr = cv2.remap(img, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    p.stdin.write(fr.tobytes())
p.stdin.close(); p.wait(); print('ok', out, w, h)
