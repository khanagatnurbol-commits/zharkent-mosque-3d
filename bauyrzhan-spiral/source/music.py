import numpy as np, wave
SR=44100;T=140.0;N=int(SR*T);t=np.arange(N)/SR
rng=np.random.default_rng(7)
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/SR);y=np.empty_like(x);s=0.0
    # vectorised via scipy if possible
    from scipy.signal import lfilter
    return lfilter([1-a],[1,-a],x)
def env_seg(t0,t1,a=2.0,r=2.0):
    e=np.clip((t-t0)/a,0,1)*np.clip((t1-t)/r,0,1);return e*e*(3-2*e)
def saw(f,ph=0):return 2*((f*t+ph)%1.0)-1
def note(m):return 440*2**((m-69)/12)
# chord progression (Dm Bb Gm A) in 8s blocks, midi roots
prog=[[50,57,62,65],[46,53,58,62],[43,50,55,58],[45,52,57,61]]
pad=np.zeros(N)
for blk in range(int(T//8)+1):
    ch=prog[blk%4];t0=blk*8;t1=t0+8.5
    seg=np.zeros(N)
    for m in ch:
        for det in(-0.15,0,0.15):
            f=note(m+12)*2**(det/12)
            seg+=saw(f,rng.random())*0.12
    seg=lp(seg,900)
    pad+=seg*env_seg(t0,t1,2.5,2.5)
# intensity curve
def curve(pts):
    xs,ys=zip(*pts);return np.interp(t,xs,ys)
inten=curve([(0,.5),(10,.55),(27,.6),(45,.8),(75,.9),(100,1.0),(120,.8),(132,.7),(140,.4)])
drone=(np.sin(2*np.pi*note(26)*t)*0.5+np.sin(2*np.pi*note(38)*t+0.5)*0.35+lp(saw(note(38)),200)*0.3)*(0.6+0.2*np.sin(2*np.pi*t/16))
# choir-ish high sines
choir=np.zeros(N)
for m in(74,77,81,86):choir+=np.sin(2*np.pi*note(m)*t+np.sin(2*np.pi*5.5*t)*0.01*m)*0.04
choir*=curve([(0,0),(40,0),(60,.5),(75,1),(100,1.2),(120,.9),(132,.4),(140,0)])*(0.6+0.4*np.sin(2*np.pi*t/8)**2)
# timpani / war drum
drum=np.zeros(N)
def hit(t0,amp=1.0,f0=70):
    i=int(t0*SR);L=int(1.4*SR)
    if i>=N:return
    tt=np.arange(min(L,N-i))/SR
    sig=np.sin(2*np.pi*(f0*(1+1.2*np.exp(-tt*18))*tt))*np.exp(-tt*3.2)
    sig+=lp(rng.standard_normal(len(tt)),400)*np.exp(-tt*25)*0.6
    drum[i:i+len(tt)]+=sig*amp
bpm=68;beat=60/bpm
tb=0.0
while tb<T:
    k=int(round(tb/beat))
    if 27<=tb<45 and k%2==0: hit(tb,0.55)
    if 45<=tb<100 and k%2==0: hit(tb,0.85 if k%4==0 else 0.5)
    if 100<=tb<120 and k%2==0: hit(tb,1.0 if k%4==0 else 0.6)
    if 0<tb<10 and k%4==0: hit(tb,0.35,55)
    if 132<=tb<136 and k%4==0: hit(tb,0.5,60)
    tb+=beat
# distant artillery
art=np.zeros(N)
for ta in [3.8,7.9,12,21,30,36.5,50,58,66,79,86,94,103,109]:
    i=int(ta*SR);L=int(2.2*SR);tt=np.arange(min(L,N-i))/SR
    b=lp(rng.standard_normal(len(tt)),140)*np.exp(-tt*2.2)+np.sin(2*np.pi*38*tt)*np.exp(-tt*3)
    art[i:i+len(tt)]+=b*0.9
# wind
wind=lp(rng.standard_normal(N),500)*(0.5+0.5*np.sin(2*np.pi*t/11+1)**2)*0.5
wind*=curve([(0,1),(10,.7),(27,.4),(45,.5),(100,.3),(132,.3),(140,.5)])
L=pad*0.55+drone*0.55+choir+drum*0.8*0.9+art*0.35+wind*0.25
L*=inten
# stereo: slight decorrelation
R=np.roll(L,int(0.012*SR))*0.98+lp(rng.standard_normal(N),300)*0.003
fade=np.clip(t/2,0,1)*np.clip((T-t)/3,0,1)
L*=fade;R*=fade
m=np.max(np.abs([L,R]));L/=m;R/=m
out=np.stack([L,R],1)*0.9
w=wave.open('audio/music.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype(np.int16).tobytes());w.close()
print('ok')
