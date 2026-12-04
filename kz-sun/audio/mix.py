# Дыбыс: диктор + синтез музыка (диктор кезінде бәсең) + жел + толқын + сағат тықылы
import json,subprocess,numpy as np
SR=48000; DUR=80.0; N=int(SR*DUR)
def load(f,tempo=1.0):
  af=['-af',f'atempo={tempo}'] if tempo!=1 else []
  r=subprocess.run(['ffmpeg','-v','error','-i',f,*af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
  return np.frombuffer(r.stdout,np.float32).copy()
NAR=json.load(open('audio/narration.json'))
voice=np.zeros(N,np.float32); speech=np.zeros(N,np.float32)
for s in NAR:
  a=load(f"audio/{s['id']}.mp3",s['tempo']); i=int(s['start']*SR); a=a[:N-i]; voice[i:i+len(a)]+=a
  speech[i:i+len(a)]=1
# сөйлеу маскасын тегістеу (музыка дикторды басып кетпесін)
def box(x,k):
  c=np.cumsum(np.concatenate([np.zeros(k//2),x,np.zeros(k-k//2)]));return (c[k:]-c[:-k])[:len(x)]/k
k=int(0.35*SR)
sm=np.clip(box((box(speech,k)>0.01).astype(np.float32),k),0,1)
t=np.arange(N)/SR; rng=np.random.default_rng(7)
# ---- музыка: баяу эмбиент аккордтар (D минор: Dm – Bb – F – C) ----
def note(f): return 440*2**((f-69)/12)
chords=[[50,57,62,65],[46,53,58,62],[53,57,60,65],[48,55,60,64]]
mus=np.zeros(N,np.float32); L=8.0
for ci in range(int(DUR/L)+1):
  c=chords[ci%4]; st=ci*L; i0=int(st*SR); n=min(int((L+3)*SR),N-i0)
  if n<=0: break
  tt=np.arange(n)/SR; env=np.minimum(1,tt/2.5)*np.exp(-np.maximum(0,tt-L+0.5)/1.5)
  seg=np.zeros(n)
  for m in c:
    f=note(m); ph=rng.random()*6.28
    seg+=(np.sin(2*np.pi*f*tt+ph)+0.35*np.sin(2*np.pi*2*f*tt+ph)+0.12*np.sin(2*np.pi*3.01*f*tt))*(0.8+0.2*np.sin(2*np.pi*0.2*tt+ph))
  seg+=0.6*np.sin(2*np.pi*note(c[0]-12)*tt)
  mus[i0:i0+n]+=(seg*env/len(c)).astype(np.float32)
# жұмсақ «пианино» нота өрнегі
for j in range(int(DUR/1.0)):
  if j%2: continue
  m=[74,77,81,79,77,74,72,74][(j//2)%8]; i0=int(j*SR+0.02*SR); n=min(int(2.5*SR),N-i0); tt=np.arange(n)/SR
  mus[i0:i0+n]+=0.18*np.sin(2*np.pi*note(m)*tt)*np.exp(-tt*2.2)*np.minimum(1,tt*80)
# қарапайым реверб (кешіктірілген көшірмелер)
rev=mus.copy()
for d,g in [(0.083,0.35),(0.127,0.3),(0.211,0.25),(0.37,0.18),(0.53,0.12)]:
  s=int(d*SR); rev[s:]+=g*mus[:-s]
mus=rev/np.max(np.abs(rev))
# ---- жел (түсті шу, баяу модуляция) ----
def lp(x,a): 
  y=np.empty_like(x); acc=0.0
  # біріктірілген бір полюсті сүзгі (векторлы)
  from scipy.signal import lfilter
  return lfilter([1-a],[1,-a],x)
try:
  import scipy
except ImportError:
  subprocess.run(['pip','install','-q','scipy'],check=True)
from scipy.signal import lfilter
wn=rng.standard_normal(N)
wind=lfilter([1-0.985],[1,-0.985],wn); wind=lfilter([1-0.9],[1,-0.9],wind)
wind=wind/np.max(np.abs(wind))*(0.55+0.45*np.sin(2*np.pi*t/7.3)*np.sin(2*np.pi*t/3.1+1))
# ---- толқын (Ақтау 63.7–66.8 және ауылдардан тыс) ----
sw=lfilter([1-0.92],[1,-0.92],rng.standard_normal(N)); sw/=np.max(np.abs(sw))
swell=np.clip(np.sin(2*np.pi*t/3.2),0,1)**3
wave=sw*swell
def win(a,b,f=0.4): return np.clip(np.minimum((t-a)/f,(b-t)/f),0,1)
# ---- сағат тықылы ----
tick=np.zeros(N)
for tt0 in (52.2,56.4):
  i0=int(tt0*SR); n=int(0.08*SR); x=np.arange(n)/SR
  tick[i0:i0+n]+=(np.sin(2*np.pi*3200*x)+0.6*np.sin(2*np.pi*1800*x))*np.exp(-x*90)
# ---- араластыру ----
duck=1-0.78*sm                                   # диктор кезінде музыка ≈ -13 дБ
music=mus*0.16*duck*win(0,80,1.2)
natw=wind*0.05*(win(0,9.4)+win(11.4,24.6)+win(54.9,59.4)+win(66.5,80,0.6)).clip(0,1)*(1-0.5*sm)
natv=wave*0.09*win(63.6,66.9,0.5)*(1-0.4*sm)
mix=voice*1.0+music+natw+natv+tick*0.35
fade=np.minimum(1,(DUR-t)/1.0); mix*=fade
peak=np.max(np.abs(mix)); mix=mix/peak*0.89
import wave as wv
with wv.open('audio/mix.wav','wb') as w:
  w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('peak',peak, 'voice rms',np.sqrt(np.mean(voice[speech>0]**2)),'music rms (speech)',np.sqrt(np.mean(music[speech>0]**2)))
