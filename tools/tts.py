import sys, wave, numpy as np, json
sys.path.insert(0,'/home/user/zharkent-mosque-3d/tools')
from narration import LINES
from piper import PiperVoice
from piper.config import SynthesisConfig
LS=float(sys.argv[1]) if len(sys.argv)>1 else 0.92
v=PiperVoice.load('/root/voices/kk_KZ-issai-high.onnx')
out={}
for id,t,_ in LINES:
    fn=f'audio/raw_{id}.wav'
    with wave.open(fn,'wb') as w:
        v.synthesize_wav(t,w,syn_config=SynthesisConfig(speaker_id=1,length_scale=LS,noise_scale=0.55,noise_w_scale=0.6))
    w=wave.open(fn); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)
    env=np.abs(x)>500; idx=np.nonzero(env)[0]; a=max(0,idx[0]-int(.03*sr)); b=min(len(x),idx[-1]+int(.08*sr))
    x=x[a:b]; np.save(f'audio/trim_{id}.npy',x); out[id]=len(x)/sr
json.dump({'sr':sr,'dur':out},open('audio/durations.json','w'),indent=1)
print(out, 'sum', sum(out.values()))
