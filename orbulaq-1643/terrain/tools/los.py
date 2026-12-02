import numpy as np,sys,json
N=768;W=47.5;H=48.9;E=1.25;B=(-2.0,-14.2)
h=np.fromfile('/root/video/public/orb/h768.f32',dtype=np.float32).reshape(N,N).astype(float)
y=(h-1000)*E
def g(x,z):  # metres relative coords
  X=B[0]+x/1000;Z=B[1]+z/1000
  c=(X/W+.5)*(N-1); r=(Z/H+.5)*(N-1); c0=int(c); r0=int(r); u=c-c0; v=r-r0
  return y[r0,c0]*(1-u)*(1-v)+y[r0,c0+1]*u*(1-v)+y[r0+1,c0]*(1-u)*v+y[r0+1,c0+1]*u*v
def vis(cam,tgt):
  cx,ch,cz=cam; P=np.array([cx,g(cx,cz)+ch,cz]); T=np.array([tgt[0],g(tgt[0],tgt[1])+2.5,tgt[1]])
  for k in np.linspace(0.02,0.98,200):
    q=P+(T-P)*k
    if g(q[0],q[2])>q[1]: return False
  return True
cam=json.loads(sys.argv[1])
print('cam ground',round(g(cam[0],cam[2])))
for dz in range(-2400,1,200):
  print(f'{dz:6d}',''.join(('#' if vis(cam,(dx,dz)) else '.') for dx in range(-1600,1601,100)), )
print('       x: -1600 .. +1600 step 100')
