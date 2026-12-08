import numpy as np, wave
SR=48000; T=90.0; N=int(SR*T); t=np.arange(N)/SR
out=np.zeros((N,2))
def note(m): return 440*2**((m-69)/12)
bpm=90; beat=60/bpm; bar=4*beat; cl=2*bar
chords=[[50,57,62,65],[46,53,58,62],[53,57,60,65],[48,55,60,64]]  # Dm Bb F C
rng=np.random.default_rng(3)
def env_ad(n,a,r):
    e=np.ones(n); A=int(a*SR); R=int(r*SR)
    e[:A]=np.linspace(0,1,A); e[-R:]=np.minimum(e[-R:],np.linspace(1,0,R)); return e
# pad
k=0; s=0.0
while s<T:
    c=chords[k%4]; n0=int(s*SR); n1=min(N,int((s+cl+0.8)*SR)); n=n1-n0; tt=np.arange(n)/SR
    e=env_ad(n,1.2,1.6)
    for m in c:
        for det,pan in [(-0.08,0.3),(0.08,0.7)]:
            f=note(m+det/1)
            w=np.sin(2*np.pi*f*tt)+0.3*np.sin(2*np.pi*2*f*tt)+0.12*np.sin(2*np.pi*3*f*tt)
            out[n0:n1,0]+=w*e*(1-pan)*0.05; out[n0:n1,1]+=w*e*pan*0.05
    # bass pulse eighths from 11s
    if s>=10.5:
        f=note(c[0]-12); step=beat/2
        for i in range(int(cl/step)):
            a=int((s+i*step)*SR); b=min(N,a+int(step*SR*0.9)); 
            if a>=N: break
            tt2=np.arange(b-a)/SR; ee=np.exp(-tt2*7)
            w=(np.sin(2*np.pi*f*tt2)+0.4*np.sin(2*np.pi*2*f*tt2))*ee*0.16
            out[a:b]+=w[:,None]
    # arpeggio from 30s
    if s>=29:
        step=beat/2; seq=[c[1]+12,c[2]+12,c[3]+12,c[2]+12]
        for i in range(int(cl/step)):
            a=int((s+i*step)*SR); b=min(N,a+int(0.5*SR))
            if a>=N: break
            tt2=np.arange(b-a)/SR; ee=np.exp(-tt2*6)
            w=np.sin(2*np.pi*note(seq[i%4])*tt2)*ee*0.05
            out[a:b,0]+=w*(0.6 if i%2 else 0.4); out[a:b,1]+=w*(0.4 if i%2 else 0.6)
    # soft ticks from 30s to 81
    if 29<=s<80:
        for i in range(int(cl/(beat/2))):
            a=int((s+i*beat/2)*SR); b=min(N,a+int(0.05*SR))
            if a>=N: break
            nz=rng.standard_normal(b-a); nz=np.diff(np.r_[0,nz])*np.exp(-np.arange(b-a)/SR*80)*0.03*(1.5 if i%2 else 0.7)
            out[a:b]+=nz[:,None]
    s+=cl; k+=1
# simple reverb: feedback delays
for d,g in [(0.113,0.35),(0.187,0.3),(0.271,0.25),(0.379,0.2)]:
    D=int(d*SR); out[D:]+=out[:-D]*g*0.5
# master envelope
m=np.ones(N); m[:int(2*SR)]=np.linspace(0,1,int(2*SR)); m[-int(6*SR):]=np.linspace(1,0,int(6*SR))
out*=m[:,None]; out/=np.abs(out).max()*1.12
w=wave.open('music.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype('<i2').tobytes()); w.close()
print('ok')
