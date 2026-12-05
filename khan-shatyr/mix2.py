import json,subprocess
W=json.load(open('words.json')); segs=W['segs']; OFF,GAP,DUR=0.3,0.6,71.5
cuts=[0]+[(segs[k][1]+segs[k+1][0])/2 for k in range(5)]+[segs[5][1]+0.4]
# soft synthesized pad: Am F C G, 4 s each, sine tones only
ch=[[220,261.63,329.63],[174.61,220,261.63],[130.81,196,261.63],[196,246.94,293.66]]
expr='+'.join(f"if(eq(floor(mod(t,16)/4),{i}),({'+'.join(f'sin(2*PI*{f}*t)' for f in c)})/3,0)" for i,c in enumerate(ch))
subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f"aevalsrc='{expr}':s=48000:d={DUR}",'-af','lowpass=f=900,aecho=0.8:0.7:120|240:0.35|0.25,volume=0.5,afade=t=in:d=2,afade=t=out:st=%s:d=3'%(DUR-3),'-ac','2','pad.wav'],check=True)
inp=['-i','voice.mp3','-i','pad.wav','-i','sfx/wind.mp3']
f=['[0]volume=6.7dB,aresample=48000,asplit=6'+''.join(f'[v{k}]' for k in range(6))]
for k in range(6):
    d=int((OFF+k*GAP)*1000)
    f.append(f'[v{k}]atrim={cuts[k]}:{cuts[k+1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={cuts[k+1]-cuts[k]-0.03}:d=0.03,adelay={d}|{d}[w{k}]')
f.append('[w0][w1][w2][w3][w4][w5]amix=inputs=6:normalize=0,aformat=channel_layouts=stereo[voice]')
f.append('[1]loudnorm=I=-38,aresample=48000[pad]')
f.append('[2]loudnorm=I=-40,aresample=48000,atrim=0:8,afade=t=out:st=5:d=3[wind]')
f.append(f'[voice][pad][wind]amix=inputs=3:normalize=0,atrim=0:{DUR},alimiter=limit=0.89[out]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(f),'-map','[out]','-ar','48000','mix2.wav'],check=True)
