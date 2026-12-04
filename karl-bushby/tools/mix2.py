import json,subprocess,numpy as np,re,sys
SR=48000;N=90*SR
clips=json.load(open('public/subs.json'))['clips']
src=open('tools/mix.py').read()
SFX=eval(src[src.index('SFX=[')+4:src.index(']\ninp')+1])
def dec(f,ch=2): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,ch).astype(np.float64)
def wr(f,x): subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ar',str(SR),'-ac',str(x.shape[1]),'-i','-',f],input=x.astype(np.float64).tobytes(),check=True)
def fade(x,fi,fo):
    n=len(x); a=np.ones(n)
    k=int(fi*SR); 
    if k>0: a[:k]=np.linspace(0,1,k)
    k=min(int(fo*SR),n)
    if k>0: a[n-k:]=np.minimum(a[n-k:],np.linspace(1,0,k))
    return x*a[:,None]
db=lambda g:10**(g/20)
# voice
v=dec('audio/voice_v1.mp3',1); V=np.zeros((N,1))
for c in clips:
    seg=fade(v[int(c['from']*SR):int(c['to']*SR)],0.01,0.03); s=int(c['at']*SR); V[s:s+len(seg)]+=seg[:N-s]
wr('out/v_raw.wav',V)
subprocess.run(['ffmpeg','-v','error','-y','-i','out/v_raw.wav','-af','highpass=f=70,equalizer=f=3000:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=3:attack=5:release=120:makeup=3','-ac','2','out/v_proc.wav'],check=True)
V=dec('out/v_proc.wav')[:N]; V=np.pad(V,((0,N-len(V)),(0,0)))
# voice activity envelope (attack 30ms, release 450ms)
hop=SR//100; e=np.sqrt(np.convolve((V[:,0]**2),np.ones(hop)/hop,'same'))[::hop]
act=(20*np.log10(e+1e-9)>-42).astype(float)
env=np.zeros_like(act); a_up=1-np.exp(-1/3); a_dn=1-np.exp(-1/45)
for i in range(len(act)):
    p=env[i-1] if i else 0; env[i]=p+(act[i]-p)*(a_up if act[i]>p else a_dn)
envS=np.interp(np.arange(N)/hop,np.arange(len(env)),env)
# music
M=dec('audio/music.mp3')[:N]; M=np.pad(M,((0,N-len(M)),(0,0)))
M=fade(M,0.0,1.5)
rms=lambda x:np.sqrt((x**2).mean())
vr=rms(V[envS>0.9]); mr=rms(M)
MUS_REL=float(sys.argv[1]) if len(sys.argv)>1 else -5.0   # un-ducked music vs speech
DUCK=float(sys.argv[2]) if len(sys.argv)>2 else 17.0
M=M*(vr/mr)*db(MUS_REL)
M=M*db(-DUCK*envS)[:,None]
# sfx
S=np.zeros((N,2))
for f,at,g,fi,fo,d in SFX:
    x=dec(f'audio/sfx/{f}.mp3')[:int(d*SR)]; x=fade(x,max(fi,0.005),fo)*db(g)
    s=int(at*SR); S[s:s+len(x)]+=x[:N-s]
S=S*(vr/max(rms(S[S.any(1)]),1e-9))*db(-6)*db(-9*envS)[:,None]
# report
sp=envS>0.9
L=lambda x:20*np.log10(rms(x)+1e-12)
print('voice-music under speech %.1f dB | voice-sfx under speech %.1f dB | music in gaps vs voice %.1f dB'%(L(V[sp])-L(M[sp]),L(V[sp])-L(S[sp]),L(M[~sp&(np.arange(N)>SR)])-L(V[sp])))
wr('out/mix_pre.wav',V+M+S)
# loudness: measure, gain to -14 LUFS, then limit to keep true peak <= -1 dBTP
def meas(f):
    j=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',j)[-1]); P=float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',j)[-1]); return I,P
I,P=meas('out/mix_pre.wav')
lim=0.80
for it in range(4):
    g=-14-I
    subprocess.run(['ffmpeg','-v','error','-y','-i','out/mix_pre.wav','-af',f'volume={g:.2f}dB,alimiter=limit={lim}:attack=1:release=60:level=false','-ar','48000','out/mix.wav'],check=True)
    I2,P2=meas('out/mix.wav'); print('iter',it,'I',I2,'TP',P2)
    if P2>-1.0: lim*=0.94
    if abs(I2+14)>0.3: I+= (I2+14)
    if P2<=-1.0 and abs(I2+14)<=0.3: break
print('done')
