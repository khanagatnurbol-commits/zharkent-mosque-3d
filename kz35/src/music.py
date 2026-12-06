import numpy as np, wave, json
SR=44100; T=json.load(open('web/timing.json'))['T']; N=int(SR*T); t=np.arange(N)/SR
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/SR); y=np.empty_like(x); s=0.0
    # vectorized one-pole via lfilter-like loop in chunks
    try:
        from scipy.signal import lfilter; return lfilter([1-a],[1,-a],x)
    except Exception:
        for i in range(len(x)): s=(1-a)*x[i]+a*s; y[i]=s
        return y
def note(f): return 440*2**((f-69)/12)
mus=np.zeros(N)
prog=[[50,57,62,65],[46,53,58,62],[53,57,60,65],[48,55,60,64]]  # Dm Bb F C
CH=4.0
for k in range(int(T/CH)+1):
    ch=prog[k%4]; s0=int(k*CH*SR); s1=min(N,int((k+1)*CH*SR+SR*0.6))
    if s0>=N: break
    tt=t[s0:s1]-k*CH; env=np.minimum(1,tt/0.8)*np.exp(-np.maximum(0,tt-CH)*4)
    for m in ch:
        f=note(m)
        for d in (-0.08,0.08):
            ph=2*np.pi*f*(1+d/100)*tt
            mus[s0:s1]+=0.05*env*(np.sin(ph)+0.35*np.sin(2*ph)+0.15*np.sin(3*ph))
    # bass
    fb=note(ch[0]-12); mus[s0:s1]+=0.10*env*np.sin(2*np.pi*fb*tt)
mus=lp(mus,1800)
# pulse (beat 100 bpm) soft kick
bp=60/100
for b in np.arange(0,T,bp):
    s0=int(b*SR); L=int(0.25*SR); s1=min(N,s0+L); tt=np.arange(s1-s0)/SR
    mus[s0:s1]+=0.16*np.sin(2*np.pi*(55+60*np.exp(-tt*30))*tt)*np.exp(-tt*14)
# arpeggio plucks 8th notes in second half of each segment
for i,b in enumerate(np.arange(0,T,bp/2)):
    k=int(b//CH); ch=prog[k%4]; m=ch[(i%4)]+12
    s0=int(b*SR); L=int(0.4*SR); s1=min(N,s0+L); tt=np.arange(s1-s0)/SR
    mus[s0:s1]+=0.035*np.sin(2*np.pi*note(m)*tt)*np.exp(-tt*9)
# fades
mus*=np.minimum(1,t/1.5)*np.minimum(1,(T-t)/2.5)
mus/=np.abs(mus).max()
# ---- SFX ----
sfx=np.zeros(N); rng=np.random.default_rng(1)
TM=json.load(open('web/timing.json'))
def Wp(u):
    for w in TM['warp']:
        if w['t0']<=u<w['t1'] or w is TM['warp'][-1]: return w['n0']+(u-w['t0'])*(w['n1']-w['n0'])/(w['t1']-w['t0'])
def whoosh(at,dur=0.6,g=0.5):
    s0=int(max(0,at-dur*0.6)*SR); L=int(dur*SR); s1=min(N,s0+L); n=rng.standard_normal(s1-s0)
    tt=np.arange(s1-s0)/L; env=np.sin(np.pi*tt)**2
    y=lp(n,600+2500*np.sin(np.pi*tt).mean()); sfx[s0:s1]+=g*env*y/ (np.abs(y).max()+1e-9)
def clank(at,g=0.35,f=180):
    s0=int(at*SR); L=int(0.5*SR); s1=min(N,s0+L); tt=np.arange(s1-s0)/SR
    y=(np.sin(2*np.pi*f*tt)+0.6*np.sin(2*np.pi*f*2.76*tt)+0.4*np.sin(2*np.pi*f*5.4*tt))*np.exp(-tt*12)
    y+=0.5*lp(rng.standard_normal(len(tt)),3000)*np.exp(-tt*40); sfx[s0:s1]+=g*y/np.abs(y).max()
def rumble(a,b,g=0.25):
    s0=int(a*SR); s1=min(N,int(b*SR)); n=lp(rng.standard_normal(s1-s0),120); tt=np.linspace(0,1,s1-s0)
    sfx[s0:s1]+=g*np.sin(np.pi*tt)*n/np.abs(n).max()
cuts=[2.4,4.8,6.3,8,9,12,22,23.1,25.3,32,33.1,35.2,42,42.9,45.4,51,51.9,54.4,60,60.9,62.6,69,69.9,72,79,79.9,81.6,88,88.8,90.4,97,97.8,101,111]
cuts=[Wp(c) for c in cuts]+[TM['I'],0.4]+[w['n0'] for w in TM['warp']]
cuts=sorted(set(round(c,1) for c in cuts))
for c in cuts: whoosh(c,0.55,0.45)
for a,b in [(0,2.4),(2.4,4.8),(12.2,16.8),(17,19),(20.2,21.8),(25.3,27.4),(35.2,36.8),(45.4,48.6),(48.6,51),(54.4,56.4),(62.6,64),(72,75.2),(81.6,85),(91.4,94.2),(101,103),(108.4,110.6)]: rumble(Wp(a),Wp(b),0.3)
for c in [14,16,18.2,18.8,26.6,27.0,36.6,37.4,46.6,47.4,48.0,55.0,55.8,57.4,63.9,64.8,66.0,73.0,74.2,74.8,82.4,85.6,91.2,93,95,102.0,104.4,107.4,108.2]: clank(Wp(c),0.3,160+(c*37)%120)
sfx=lp(sfx,6000)
def save(fn,x):
    x=np.clip(x,-1,1); w=wave.open(fn,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
save('audio/music.wav',mus*0.9); save('audio/sfx.wav',sfx/ (np.abs(sfx).max()+1e-9)*0.8)
print('ok')
