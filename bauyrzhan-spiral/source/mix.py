import json,subprocess,sys
ratio,vol,thr=sys.argv[1:4]
tl=json.load(open('web/timeline.json'));st={v['id']:v['start'] for v in tl['voice']}
ins=[];f=[];lab=[]
for i,(k,s) in enumerate(st.items()):
    ins+=['-i',f'audio/{k}.mp3'];ms=int(s*1000)
    f.append(f"[{i}:a]aresample=44100,aformat=channel_layouts=stereo,adelay={ms}|{ms}[a{i}]");lab.append(f"[a{i}]")
ins+=['-i','audio/music.wav'];MI=len(st)
f.append(''.join(lab)+f"amix=inputs={len(st)}:normalize=0,apad=whole_dur=140,atrim=0:140,loudnorm=I=-15:TP=-1.5:LRA=7[vo]")
f.append("[vo]asplit=3[v1][v2][v3]")
f.append(f"[{MI}:a]volume={vol},atrim=0:140[mu]")
f.append(f"[mu][v2]sidechaincompress=threshold={thr}:ratio={ratio}:attack=20:release=600:makeup=1,asplit=2[du][du2]")
f.append("[v1][du]amix=inputs=2:normalize=0:weights=1 1,alimiter=limit=0.95,apad=whole_dur=140,atrim=0:140[out]")
cmd=['ffmpeg','-y','-v','error']+ins+['-filter_complex',';'.join(f),'-map','[out]','-t','140','audio/mix140.wav','-map','[v3]','-t','140','audio/vo.wav','-map','[du2]','-t','140','audio/du.wav']
print(subprocess.run(cmd,capture_output=True,text=True).stderr[-400:])
