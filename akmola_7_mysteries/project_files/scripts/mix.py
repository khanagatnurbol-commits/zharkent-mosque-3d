# Audio mix: narration + ducked music + ambient beds + whooshes -> -14 LUFS, TP <= -1 dBTP
import subprocess,json,re
D=105.0
beds=[('rumble',0,10.2),('wind',10.0,28.9),('wind',28.8,41.7),('wind',41.6,52.4),('water',45.0,52.4),('water',52.3,61.4),('forest',61.3,70.9),('wind',70.8,82.1),('birds',82.0,94.6),('wind',94.5,105)]
wh=[2.6,4.85,7.7,10.0,14.4,28.9,41.7,52.4,61.4,70.9,82.1,94.5]
inputs=['-i','narration.wav','-i','music.mp3']
fc=['[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=6.7dB,apad=whole_dur=105[v]','[v]asplit=2[vo][vsc]',
    '[1:a]aresample=48000,atrim=0:105,asetpts=PTS-STARTPTS,volume=-12dB,afade=t=in:st=0:d=0.3,afade=t=out:st=101.5:d=3.5[m]',
    '[m][vsc]sidechaincompress=threshold=0.06:ratio=2.5:attack=30:release=650:makeup=1[md]']
labels=['[vo]','[md]'];k=2
for i,(n,a,b) in enumerate(beds):
    inputs+=['-stream_loop','-1','-i',f'mix/{n}.wav']
    fc.append(f'[{k}:a]atrim=0:{b-a:.2f},asetpts=PTS-STARTPTS,afade=t=in:d=0.8,afade=t=out:st={b-a-0.9:.2f}:d=0.9,adelay={int(a*1000)}|{int(a*1000)}[b{i}]');labels.append(f'[b{i}]');k+=1
for i,t in enumerate(wh):
    inputs+=['-i','mix/whoosh.wav'];fc.append(f'[{k}:a]adelay={int(t*1000)}|{int(t*1000)}[w{i}]');labels.append(f'[w{i}]');k+=1
fc.append(''.join(labels)+f'amix=inputs={len(labels)}:normalize=0:duration=first,atrim=0:{D}[mix]')
subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',';'.join(fc),'-map','[mix]','-c:a','pcm_s24le','mix/premix.wav'],check=True)
o=subprocess.run(['ffmpeg','-nostats','-i','mix/premix.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr
m=json.loads(o[o.rfind('{'):o.rfind('}')+1])
af=f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg','-v','error','-y','-i','mix/premix.wav','-af',af,'-ar','48000','-c:a','pcm_s24le','mix/final_mix.wav'],check=True)
o=subprocess.run(['ffmpeg','-nostats','-i','mix/final_mix.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
print(o[o.rfind('Summary'):])
