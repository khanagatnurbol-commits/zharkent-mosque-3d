# Өз синтезіміз: ішекті оркестр пады + домбыра (Karplus-Strong) + қобызға ұқсас ысқышты әуен + литавра.
# Авторлық құқықсыз, толық өзіміз генерацияладық. Тональность: D минор.
import numpy as np, json, subprocess
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; T=json.load(open('data/timeline.json')); DUR=T['duration']
N=int(DUR*SR); rng=np.random.default_rng(7)
t=np.arange(N)/SR
def f(n): return 440*2**((n-69)/12)
def lp(x,fc,o=2): return sosfilt(butter(o,fc,'low',fs=SR,output='sos'),x)
def bp(x,a,b): return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
BAR=60/72*3   # 72 bpm, 3/4 (домбыра ырғағы), бір такт ~2.5 c
# аккордтар: Dm  Bb  F  C  / Dm Gm Bb A
prog=[[50,57,62,65],[46,53,58,62],[53,57,60,65],[48,55,60,64],[50,57,62,65],[43,55,58,62],[46,53,58,62],[45,52,57,61]]
pad=np.zeros(N)
for b in range(int(DUR/BAR)+2):
    ch=prog[(b//2)%len(prog)]; s=int(b*BAR*SR); e=min(N,int((b+1)*BAR*SR)+SR)
    if s>=N: break
    tt=np.arange(e-s)/SR
    env=np.minimum(1,tt/0.8)*np.exp(-np.maximum(0,tt-BAR)/0.4)
    for n in ch:
        for d in (-0.08,0.0,0.07):
            ph=rng.random()*6.28
            w=2*((tt*f(n)*2**(d/12)+ph/6.28)%1)-1   # saw
            pad[s:e]+=w*env*0.05
pad=lp(pad,1400)
# кобыз: баяу әуен
mel=[62,65,64,62,60,62,57,0, 62,65,67,69,67,65,64,62]
kob=np.zeros(N); step=BAR
for k in range(int(DUR/step)):
    n=mel[k%len(mel)]
    if n==0: continue
    s=int(k*step*SR); e=min(N,s+int(step*1.1*SR)); tt=np.arange(e-s)/SR
    vib=1+0.006*np.sin(2*np.pi*5.2*tt)*np.minimum(1,tt/0.6)
    ph=np.cumsum(f(n)*vib/SR)
    w=sum(np.sin(2*np.pi*h*ph)/h**1.1 for h in range(1,9))
    w+=0.02*rng.standard_normal(len(tt))          # ысқыш шуы
    env=np.minimum(1,tt/0.35)*np.minimum(1,(e-s)/SR-tt)/1
    kob[s:e]+=w*np.clip(env,0,1)*0.05
kob=bp(kob,250,3500)
# домбыра: Karplus-Strong, 3/4 ырғақ  (♪♪ ♪ ♪) екі ішек кварта
def pluck(freq,dur=1.2,bright=0.6):
    n=int(dur*SR); p=int(SR/freq); buf=rng.uniform(-1,1,p)*bright; out=np.zeros(n)
    for i in range(n):
        out[i]=buf[i%p]; buf[i%p]=0.996*0.5*(buf[i%p]+buf[(i+1)%p])
    return out
cache={}
dom=np.zeros(N); eighth=BAR/6
pattern=[1,0.5,0.8,0.5,0.9,0.6]
for b in range(int(DUR/BAR)+1):
    ch=prog[(b//2)%len(prog)]; root=ch[0]+12
    for k,a in enumerate(pattern):
        s=int((b*BAR+k*eighth)*SR)
        for n in (root, root+5 if k%2==0 else root+7):
            if n not in cache: cache[n]=pluck(f(n))
            x=cache[n]; e=min(N,s+len(x))
            if s<N: dom[s:e]+=x[:e-s]*a*0.11
dom=bp(dom,90,5000)
# литавра / boom
def boom(at,amp=0.6):
    s=int(at*SR); n=int(2.5*SR); tt=np.arange(n)/SR
    x=(np.sin(2*np.pi*(55*np.exp(-tt*0.6))*tt)+0.3*lp(rng.standard_normal(n),200))*np.exp(-tt*2.2)*amp
    e=min(N,s+n); out=np.zeros(N); out[s:e]=x[:e-s]; return out
L={l['id']:l for l in T['lines']}
title_t=L['p01']['segStart']-2.0; fin_t=L['outro1']['segStart']-0.8
# секциялық автоматика
def ramp(points):
    xs,ys=zip(*points); return np.interp(t,xs,ys)
padG=ramp([(0,0),(4,0.9),(DUR-6,0.9),(DUR,0)])
domG=ramp([(0,0),(5,0),(8,0.9),(DUR-8,0.9),(DUR-2,0)])
kobG=ramp([(0,0.6),(10,0.6),(title_t,1),(title_t+4,0.55),(fin_t,0.55),(fin_t+2,1),(DUR,0)])
mix=pad*padG+dom*domG+kob*kobG+boom(0.2,0.5)+boom(title_t,0.8)+boom(fin_t,0.8)
# реверб
ir_n=int(2.4*SR); ir=rng.standard_normal(ir_n)*np.exp(-np.arange(ir_n)/SR*2.6); ir=lp(ir,6000); ir/=np.abs(ir).sum()**0.5*8
wet=fftconvolve(mix,ir)[:N]
st=np.stack([mix*0.8+wet*0.5, np.roll(mix,int(0.011*SR))*0.8+np.roll(wet,int(0.017*SR))*0.5],1)
st/=np.abs(st).max()*1.12
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','assets/audio/music.wav'],input=st.astype(np.float32).tobytes(),check=True)
print('music ok',DUR)
