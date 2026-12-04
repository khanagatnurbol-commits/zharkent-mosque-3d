import json,subprocess,os
MUS=os.environ.get('MUSDB','0dB')
clips=json.load(open('public/subs.json'))['clips']
# (file, at, gain_dB, fade_in, fade_out, trim_dur)
SFX=[('clock',0.0,-8,0.02,1.0,4.2),('calendar',0.55,-10,0.05,0.5,2.6),('jungle',3.6,-8,0.05,0.2,0.6),('ice',4.2,-6,0.02,0.2,0.6),
('waves',4.8,-8,0.05,0.2,0.6),('crowd',5.4,-10,0.05,0.2,0.6),('whoosh',5.9,-6,0.01,0.6,2.0),('whoosh',8.55,-10,0.01,0.6,2.0),
('whoosh',10.9,-10,0.01,0.6,2.0),('pop',12.0,-8,0,0.2,1),('steps',18.8,-12,0.3,1.0,6.0),('wind',24.4,-16,0.8,1.0,4.0),
('jungle',27.2,-12,0.5,0.8,4.0),('cell',31.55,-8,0.0,0.5,2.5),('pop',30.0,-10,0,0.2,1),('whoosh',33.0,-12,0.01,0.6,2.0),
('wind',35.2,-12,0.6,1.0,8.0),('heli',35.7,-12,0.3,1.0,3.2),('ice',38.6,-7,0.02,0.6,5.0),('ice',41.6,-9,0.02,0.6,4.0),
('wind',39.5,-14,0.5,1.0,7.0),('pop',44.0,-8,0,0.2,1),('cell',46.5,-8,0,0.5,2.5),('calendar',48.0,-10,0.05,0.6,3.0),
('calendar',50.2,-14,0.05,0.6,2.0),('whoosh',53.0,-12,0.01,0.6,2.0),('calendar',57.0,-12,0.05,0.5,1.5),
('waves',58.6,-11,0.6,1.0,8.0),('pop',59.0,-8,0,0.2,1),('pop',62.6,-10,0,0.2,1),('whoosh',63.3,-12,0.01,0.6,2.0),('pop',64.8,-10,0,0.2,1),
('waves',66.9,-12,0.5,0.8,3.0),('pop',67.8,-10,0,0.2,1),('steps',68.3,-14,0.3,0.6,2.0),('crowd',69.9,-13,0.6,1.5,6.0),
('whoosh',75.8,-10,0.01,0.6,2.0),('pop',86.3,-10,0,0.2,1),('pop',87.1,-10,0,0.2,1),('pop',87.8,-10,0,0.2,1)]
inp=['-i','audio/voice_v1.mp3','-i','audio/music.mp3']
fc=[]
# voice: split into paragraphs and place
vl=[]
for i,c in enumerate(clips):
    fc.append(f"[0:a]atrim={c['from']}:{c['to']},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={c['to']-c['from']-0.03:.3f}:d=0.03,adelay={int(c['at']*1000)}:all=1[v{i}]")
    vl.append(f'[v{i}]')
fc.append(''.join(vl)+f"amix=inputs={len(vl)}:normalize=0,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,apad=whole_dur=90,atrim=0:90,asplit=3[voice][key1][key2]")
sl=[]
for j,(f,at,g,fi,fo,d) in enumerate(SFX):
    inp+=['-i',f'audio/sfx/{f}.mp3']
    k=j+2
    fc.append(f"[{k}:a]atrim=0:{d},asetpts=PTS-STARTPTS,afade=t=in:d={max(fi,0.005)},afade=t=out:st={max(0,d-fo)}:d={fo},volume={g}dB,adelay={int(at*1000)}:all=1[s{j}]")
    sl.append(f'[s{j}]')
fc.append(''.join(sl)+f"amix=inputs={len(sl)}:normalize=0,apad=whole_dur=90,atrim=0:90[sfx0]")
spans=[(c['at'],c['at']+c['to']-c['from']) for c in clips]
expr='+'.join(f'between(t,{a:.2f},{b:.2f})' for a,b in spans)
fc.append(f"[sfx0]volume='if({expr},0.45,1)':eval=frame[sfx]");fc.append("[key1]anullsink")
fc.append(f"[1:a]volume={MUS},afade=t=out:st=88.5:d=1.5,apad=whole_dur=90,atrim=0:90[mus0]")
fc.append("[mus0][key2]sidechaincompress=threshold=0.02:ratio=7:attack=20:release=600:makeup=1[mus]")
fc.append("[voice][mus][sfx]amix=inputs=3:normalize=0:weights=1 0.55 0.8,loudnorm=I=-14:TP=-1.5:LRA=9:linear=true,aresample=48000[out]")
cmd=['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fc),'-map','[out]','-c:a','pcm_s16le','out/mix.wav']
import sys
OUT=sys.argv[1] if len(sys.argv)>1 else 'mix'
if OUT!='mix':
    lab={'voice':'[voice]anull[o2];[mus]anullsink;[sfx]anullsink','music':'[voice]anullsink;[sfx]anullsink;[mus]volume=0.55[o2]','sfx':'[voice]anullsink;[mus]anullsink;[sfx]volume=0.8[o2]'}[OUT]
    fc[-1]=lab
    cmd=['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fc),'-map','[o2]',f'out/stem_{OUT}.wav']
subprocess.run(cmd,check=True)
# stems for checks
print('mixed')
