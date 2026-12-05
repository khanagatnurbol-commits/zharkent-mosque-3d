import json,subprocess
W=json.load(open('words.json')); segs=W['segs']; OFF,GAP,DUR=0.3,0.6,71.5
cuts=[0]+[(segs[k][1]+segs[k+1][0])/2 for k in range(5)]+[segs[5][1]+0.4]
T=[7.68,17.8,32.4,49.12,60.8]
inp=['-i','voice.mp3','-stream_loop','-1','-i','sfx/music.mp3','-stream_loop','-1','-i','sfx/wind.mp3','-i','sfx/metal.mp3','-i','sfx/cable.mp3']+sum([['-i','sfx/whoosh.mp3'] for _ in T],[])
f=[]
f.append('[0]asplit=6'+''.join(f'[v{k}]' for k in range(6)))
for k in range(6):
    d=int((OFF+k*GAP)*1000)
    f.append(f'[v{k}]atrim={cuts[k]}:{cuts[k+1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={cuts[k+1]-cuts[k]-0.03}:d=0.03,adelay={d}|{d}[w{k}]')
f.append('[w0][w1][w2][w3][w4][w5]amix=inputs=6:normalize=0,aformat=channel_layouts=stereo,asplit=2[voice][sc]')
f.append(f'[1]atrim=0:{DUR},volume=0.30,afade=t=in:d=1.5,afade=t=out:st={DUR-2.5}:d=2.5[mus]')
f.append('[mus][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[musd]')
f.append(f'[2]atrim=0:{DUR},volume=0.35,volume=\'if(lt(t,{T[1]}),1,if(lt(t,{T[2]}),0.5,if(between(t,{T[2]},{T[3]}),0.0,if(lt(t,{T[3]+0.5}),0,if(lt(t,{T[4]}),0.15,1)))))\':eval=frame[wind]')
dm=int((T[1]+0.5+4.6)*1000); f.append(f'[3]volume=0.45,adelay={dm}|{dm}[met]')
dc=int((T[2]+0.4)*1000); f.append(f'[4]volume=0.5,adelay={dc}|{dc}[cab]')
for i,t in enumerate(T):
    dw=int((t-0.6)*1000); f.append(f'[{5+i}]volume=0.5,adelay={dw}|{dw}[wh{i}]')
f.append('[voice][musd][wind][met][cab]'+''.join(f'[wh{i}]' for i in range(5))+f'amix=inputs={5+len(T)}:normalize=0,atrim=0:{DUR},alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=11[out]')
cmd=['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(f),'-map','[out]','-ar','48000','mix.wav']
subprocess.run(cmd,check=True); print('ok')
