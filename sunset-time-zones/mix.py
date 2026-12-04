import numpy as np,subprocess,wave
SR=48000;T=80.0;N=int(SR*T)
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
    return np.frombuffer(r.stdout,np.float32).astype(np.float64)
OFF={'s1':0.4,'s2':9.6,'s3':24.8,'s4':42.3,'s5':57.2,'s6':71.3}
voice=np.zeros(N);act=np.zeros(N)
for s,o in OFF.items():
    a=load(f'vo/{s}.mp3');i=int(o*SR);voice[i:i+len(a)]+=a[:N-i];act[i:i+len(a)]=1
rng=np.random.default_rng(3);t=np.arange(N)/SR
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/SR);y=np.zeros_like(x);acc=0.0
    # vectorized one-pole via lfilter-free approach (scipy may be missing)
    from itertools import accumulate
    y=np.array(list(accumulate(x,lambda p,v:a*p+(1-a)*v)))
    return y
# ---- music pad (no words): slow chords, soft
def midi(n):return 440*2**((n-69)/12)
chords=[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]]  # Am F C G
music=np.zeros(N)
L=10.0
for k in range(int(T/L)+1):
    ch=chords[k%4];s0=k*L
    seg=(t>=s0-1)&(t<s0+L+2);tt=t[seg]-s0
    env=np.clip((tt+1)/2.5,0,1)*np.clip((L+2-tt)/2.5,0,1)
    for n in ch:
        f=midi(n)
        for det in(-0.15,0.15):
            music[seg]+=env*(np.sin(2*np.pi*(f+det)*tt)+0.25*np.sin(2*np.pi*2*(f+det)*tt+0.3))/8
    # gentle bass
    music[seg]+=env*0.35*np.sin(2*np.pi*midi(ch[0]-12)*tt)
music*=0.5+0.5*np.sin(2*np.pi*t/7.3)**2*0.3
music=lp(music,1800)
# ducking: -10 dB under voice with smoothing
from itertools import accumulate
def smooth(x,tc):
    a=np.exp(-1/(tc*SR));return np.array(list(accumulate(x,lambda p,v:max(v,a*p))))
duck=smooth(act,0.35)
g=10**(-10/20)
music*= (1-duck*(1-g))
# ---- sfx
def noise(n):return rng.standard_normal(n)
wind=lp(noise(N),400)-lp(noise(N),60)*0.5
wind*=0.6+0.4*np.sin(2*np.pi*t/5.1+1)**2
def gate(a,b,f=0.8):return np.clip((t-a)/f,0,1)*np.clip((b-t)/f,0,1)
sfx=wind*(gate(0,9.4)*0.9+gate(66.4,71.4)*0.6+gate(71,80,1.2)*0.8)*3.0
waves=lp(noise(N),900)*(0.4+0.6*np.clip(np.sin(2*np.pi*t/4.2),0,1)**3)
sfx+=waves*gate(64.2,66.8,0.5)*2.2
# tick at clock flip 48.7
i=int(48.7*SR);k=np.arange(int(0.05*SR))
tick=np.sin(2*np.pi*2400*k/SR)*np.exp(-k/(0.006*SR))+0.5*np.sin(2*np.pi*1200*k/SR)*np.exp(-k/(0.01*SR))
sfx[i:i+len(k)]+=tick*0.5
# ---- levels
def rms(x):return np.sqrt(np.mean(x[act>0]**2)) if (act>0).any() else 1
vr=np.sqrt(np.mean(voice[act>0]**2))
mix=voice/vr*0.12 + music/np.sqrt(np.mean(music**2))*0.12*10**(-8/20) + sfx/np.sqrt(np.mean(sfx[sfx!=0]**2))*0.12*10**(-20/20)
mix[-int(0.4*SR):]*=np.linspace(1,0,int(0.4*SR))
pk=np.abs(mix).max();mix=mix/max(pk,1)*0.98 if pk>1 else mix
w=wave.open('raw_mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
w.writeframes((np.clip(mix,-1,1)*32767).astype(np.int16).tobytes());w.close()
print('peak',pk)
