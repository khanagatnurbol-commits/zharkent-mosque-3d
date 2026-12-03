"""Procedural score: slow, tense instrumental bed (D minor) + SFX (impacts, whooshes, counter ticks, gavel).
Writes music.wav and sfx.wav (60 s, 44.1 kHz stereo). Fully synthesized -> no licensing issues."""
import numpy as np, wave, os
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; DUR=60.0; N=int(SR*DUR); rng=np.random.default_rng(7)
here=os.path.dirname(os.path.abspath(__file__))
t=np.arange(N)/SR
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def env_adsr(n,a,r):
    e=np.ones(n); na=int(a*SR); nr=int(r*SR)
    e[:na]=np.linspace(0,1,na); e[-nr:]*=np.linspace(1,0,nr); return e
def reverb(x,sec=3.2,mix=0.35):
    n=int(sec*SR); ir=rng.standard_normal(n)*np.exp(-np.arange(n)/SR*3.0/sec*2.3)
    ir=lp(ir,6000); ir/=np.sqrt((ir**2).sum())
    w=fftconvolve(x,ir)[:len(x)]; return x*(1-mix)+w*mix*1.4
def note(f): return 440*2**((f-69)/12)
music=np.zeros(N)
# --- pad progression: Dm - Bb - Gm - A (8 s each), detuned saws, slow filter swell
chords=[[50,53,57,62],[46,50,53,58],[43,50,55,58],[45,49,52,57]]
seg=8.0
for i in range(int(np.ceil(DUR/seg))):
    ch=chords[i%4]; s=int(i*seg*SR); e=min(N,int((i+1)*seg*SR+1.5*SR)); n=e-s
    tt=np.arange(n)/SR; sig=np.zeros(n)
    for m in ch:
        for d in (-0.08,0.0,0.07):
            f=note(m)*2**(d/12); ph=rng.random()
            sig+=2*((tt*f+ph)%1)-1
    cut=500+350*np.sin(np.pi*np.clip(tt/seg,0,1))
    sig=lp(sig,700)*0.5+lp(sig,1200)*0.15
    music[s:e]+=sig*env_adsr(n,2.5,2.0)*0.018
# --- sub drone
music+=np.sin(2*np.pi*note(38)*t)*0.05*(0.7+0.3*np.sin(2*np.pi*t/9))
# --- pulse: soft low kick at 70 bpm from 1 s, muted in outro
bpm=70; beat=60/bpm
for k in np.arange(1.0,57.5,beat):
    s=int(k*SR); n=int(0.35*SR); tt=np.arange(n)/SR
    f=55*np.exp(-tt*9)+38
    music[s:s+n]+=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*10)*0.11
# --- ticking (investigative clock) on 8ths, filtered noise
for k in np.arange(1.0,56.0,beat/2):
    s=int(k*SR); n=int(0.03*SR)
    music[s:s+n]+=hp(rng.standard_normal(n),5000)*np.exp(-np.arange(n)/SR*180)*(0.03 if (round((k-1)/(beat/2))%2) else 0.045)
# --- sparse piano-like motif (D minor), every 2 bars
motif=[74,72,69,70,69,65,67,69]
for j,k in enumerate(np.arange(2.0,55.0,beat*2)):
    m=motif[j%len(motif)]; s=int(k*SR); n=int(2.8*SR); tt=np.arange(n)/SR; f=note(m)
    sig=sum(np.sin(2*np.pi*f*h*tt)*a*np.exp(-tt*(1.5+h)) for h,a in [(1,1),(2,0.45),(3,0.2),(4,0.08)])
    music[s:s+n]+=sig*0.03
music=reverb(music,3.5,0.4)
# master fade in/out
music*=np.clip(t/1.5,0,1)*np.clip((DUR-t)/2.5,0,1)
# --- SFX
sfx=np.zeros(N)
def add(x,at,g=1.0):
    s=int(at*SR); e=min(N,s+len(x)); sfx[s:e]+=x[:e-s]*g
def impact(dur=2.5):
    n=int(dur*SR); tt=np.arange(n)/SR
    f=70*np.exp(-tt*4)+32; body=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*2.2)
    nz=lp(rng.standard_normal(n),900)*np.exp(-tt*9)*0.5
    return body+nz
def whoosh(dur=0.9):
    n=int(dur*SR); tt=np.arange(n)/SR; x=rng.standard_normal(n)
    out=np.zeros(n); seg=512
    for i in range(0,n,seg):
        fc=300+3500*(i/n)**2; out[i:i+seg]=bp(x[i:i+seg],fc*0.7,min(fc*1.4,20000))
    return out*np.sin(np.pi*tt/dur)**2*1.2
def tick():
    n=int(0.025*SR); return bp(rng.standard_normal(n),2500,7000)*np.exp(-np.arange(n)/SR*250)
def knock():
    n=int(0.5*SR); tt=np.arange(n)/SR
    return bp(rng.standard_normal(n),500,1800)*np.exp(-tt*40)*1.5+np.sin(2*np.pi*120*tt)*np.exp(-tt*25)*1.2
def riser(dur=1.2):
    n=int(dur*SR); tt=np.arange(n)/SR
    return np.sin(2*np.pi*np.cumsum(200+900*(tt/dur)**2)/SR)*(tt/dur)**2*0.25+hp(rng.standard_normal(n),3000)*(tt/dur)**3*0.15
for at in [7.0,19.0,30.6,37.0,46.0,56.0]:
    add(whoosh(),at-0.75,0.35); add(impact(),at,0.5)
add(impact(3.0),0.15,0.45)
for a,b,step in [(1.4,5.0,0.06),(10.6,11.9,0.05),(34.4,35.6,0.05),(46.4,47.8,0.06),(49.2,50.8,0.06)]:
    for k in np.arange(a,b,step): add(tick(),k,0.22)
for at in [5.05,11.95,35.6,38.06,42.34]: add(impact(1.4),at,0.32)
add(knock(),37.55,0.6); add(knock(),37.85,0.55); add(knock(),38.12,0.6)
add(riser(),54.7,0.5)
sfx=reverb(sfx,1.8,0.2)
def write(name,x):
    st=np.stack([x,x],1); st=st/max(1e-9,np.abs(st).max())*0.89
    with wave.open(f'{here}/{name}','wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype(np.int16).tobytes())
write('music.wav',music); write('sfx.wav',sfx); print('ok')
