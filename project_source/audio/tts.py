"""Synthesize Kazakh narration lines with Piper (ISSAI KazakhTTS2 M2 voice).
usage: python3 tts.py <model.onnx> <length_scale>"""
import json, sys, wave, subprocess, os
from piper import PiperVoice
from piper.config import SynthesisConfig
here=os.path.dirname(os.path.abspath(__file__))
v=PiperVoice.load(sys.argv[1]); ls=float(sys.argv[2])
cfg=SynthesisConfig(speaker_id=0,length_scale=ls,noise_scale=0.6,noise_w_scale=0.7)
L=json.load(open(f'{here}/lines.json')); os.makedirs(f'{here}/lines',exist_ok=True); tot=0
for l in L:
    raw=f'{here}/lines/{l["id"]:02d}_raw.wav'; out=f'{here}/lines/{l["id"]:02d}.wav'
    with wave.open(raw,'wb') as w: v.synthesize_wav(l['tts'],w,syn_config=cfg)
    subprocess.run(['ffmpeg','-v','error','-y','-i',raw,'-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.03','-ar','44100',out],check=True)
    os.remove(raw)
    l['dur']=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out])); tot+=l['dur']
json.dump(L,open(f'{here}/lines_dur.json','w'),ensure_ascii=False,indent=1)
print('total',round(tot,2),[round(l['dur'],2) for l in L])
