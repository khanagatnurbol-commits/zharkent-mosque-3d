import numpy as np, wave
import json
TL=json.load(open('../timing.json')); S=TL['S']; CL={c['id']:c for c in TL['clips']}
SR=44100; DUR=TL['DUR']; N=int(SR*DUR); rng=np.random.default_rng(3)
t=np.arange(N)/SR
def st(x): return np.stack([x,x],1) if x.ndim==1 else x
def env(n,a,r): 
    e=np.ones(n); a=int(a*SR); r=int(r*SR)
    if a: e[:a]=np.linspace(0,1,a)
    if r: e[-r:]*=np.linspace(1,0,r)
    return e
def lp_noise(n,lo,hi,seed=0):
    x=np.random.default_rng(seed).standard_normal(n); X=np.fft.rfft(x); f=np.fft.rfftfreq(n,1/SR)
    X*=((f>lo)&(f<hi)); y=np.fft.irfft(X,n); return y/np.abs(y).max()
def add(buf,sig,at,gain=1.0):
    i=int(at*SR); sig=sig[:max(0,N-i)]; buf[i:i+len(sig)]+=sig*gain
mus=np.zeros((N,2))
# chord pads, 100 bpm, 2 bars per chord
bpm=100; beat=60/bpm; bar=4*beat
chords=[[50,57,62,65],[46,53,58,62],[48,55,60,64],[45,52,57,61]]  # Dm Bb C A
def mf(m): return 440*2**((m-69)/12)
k=0; tt=0.0
while tt<DUR:
    ch=chords[k%4]; L=2*bar; n=int(L*SR); tl=np.arange(n)/SR; s=np.zeros(n)
    for m in ch:
        for det in (-0.12,0.0,0.12):
            f=mf(m)*2**(det/12)
            s+=np.sin(2*np.pi*f*tl)+0.35*np.sin(2*np.pi*2*f*tl)+0.15*np.sin(2*np.pi*3*f*tl)
    s*=env(n,0.8,0.8)/12
    sp=np.stack([s*0.9,np.roll(s,300)*0.9],1)
    add(mus,sp,tt,0.5)
    # bass
    b=np.sin(2*np.pi*mf(ch[0]-12)*tl)*env(n,0.05,0.5)*0.35; add(mus,st(b),tt)
    k+=1; tt+=L
# pulse: low drum on each beat after 2s, stronger in build sections
def drum(f0=55,d=0.5,g=1):
    n=int(d*SR); tl=np.arange(n)/SR; f=f0*(1+2*np.exp(-tl*30)); ph=2*np.pi*np.cumsum(f)/SR
    return (np.sin(ph)*np.exp(-tl*7)+0.3*lp_noise(n,40,300,int(f0))*np.exp(-tl*25))*g
d1=drum(); tick=lp_noise(int(.06*SR),5000,12000,5)*np.exp(-np.arange(int(.06*SR))/SR*60)
b=0.0; i=0
while b<DUR-1:
    if b>1.0:
        g=0.55 if (S['found'][0]<b<S['under'][1] or S['rise'][0]<b<S['wind'][1] or S['comp'][0]<b<S['comp'][1]) else 0.35
        if i%2==0: add(mus,st(d1),b,g)
        add(mus,st(tick),b+beat/2,0.08)
    b+=beat; i+=1
# big hits at scene boundaries
for bt in [0.05]+[v[0] for k,v in S.items() if k!='hook']:
    add(mus,st(drum(42,1.6,1.0)),bt,0.9)
# riser before hook number
for a,bdur in [(2.8,2.0),(S['rise'][0]-2,1.9),(S['comp'][0]-2,2.0)]:
    n=int(bdur*SR); x=lp_noise(n,300,6000,int(a*10))*np.linspace(0,1,n)**2; add(mus,st(x),a,0.12)
mus*=env(N,0.5,2.5)[:,None]
# SFX
sfx=np.zeros((N,2))
def whoosh(d=0.8,seed=1):
    n=int(d*SR); x=lp_noise(n,200,4000,seed); e=np.sin(np.pi*np.linspace(0,1,n))**2; return x*e
for i,bt in enumerate(sorted(set([v[0] for k,v in S.items() if k!='hook']+[c['start'] for c in TL['clips']]))): add(sfx,st(whoosh(0.9,i+10)),bt-0.45,0.22)
# construction: excavator rumble + clanks + piling hits
F3=CL['ai_piling']['end']; add(sfx,st(lp_noise(int(4*SR),30,250,40)*env(int(4*SR),.4,.6)),CL['ai_piling']['start'],0.25)
for k in range(28):
    tt=F3+3.4+k*0.12
    n=int(.25*SR); tl=np.arange(n)/SR; c=(np.sin(2*np.pi*180*tl)+0.6*np.sin(2*np.pi*523*tl))*np.exp(-tl*30)
    add(sfx,st(c),tt,0.10)
for k in range(10):
    n=int(.4*SR); tl=np.arange(n)/SR; c=np.sin(2*np.pi*1250*tl)*np.exp(-tl*14)+0.5*np.sin(2*np.pi*2310*tl)*np.exp(-tl*20)
    add(sfx,st(c),S['rise'][0]+.6+k*1.0,0.07)
add(sfx,st(lp_noise(int(2*SR),50,400,41)*env(int(2*SR),.3,.6)),S['found'][1]-2.4,0.18)  # concrete pour
# parking: car pass
add(sfx,st(lp_noise(int(5*SR),60,900,42)*env(int(5*SR),1,1)),CL['ai_parking']['start'],0.10)
# wind
WD=S['wind'][1]-S['wind'][0]; w=lp_noise(int(WD*SR),150,2500,43)*(0.6+0.4*np.sin(2*np.pi*0.4*np.arange(int(WD*SR))/SR))*env(int(WD*SR),.8,.8)
add(sfx,np.stack([w,np.roll(w,2000)],1),S['wind'][0],0.25)
# city night ambience
FD=DUR-S['fin'][0]; add(sfx,st(lp_noise(int(FD*SR),80,1500,44)*env(int(FD*SR),1,2)),S['fin'][0],0.08)
def wav(name,x):
    x=np.clip(x,-1,1); d=(x*32767).astype(np.int16)
    with wave.open(name,'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(d.tobytes())
mus/=np.abs(mus).max(); sfx/=max(1,np.abs(sfx).max())
wav('music.wav',mus*0.9); wav('sfx.wav',sfx)
print('ok')
