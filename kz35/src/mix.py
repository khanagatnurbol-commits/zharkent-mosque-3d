import json,subprocess
TM=json.load(open('web/timing.json'));OFF=TM['off'];T=TM['T']
ins=[];flt=[]
for i,(k,o) in enumerate(OFF.items()):
    ins+=['-i',f'audio/{k}.mp3']; ms=int(o*1000)
    flt.append(f'[{i}:a]aresample=44100,aformat=channel_layouts=mono,adelay={ms}|{ms}[v{i}]')
n=len(OFF)
flt.append(''.join(f'[v{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0,apad=whole_dur={T},atrim=0:{T},loudnorm=I=-15:TP=-1.5:LRA=9[voice]')
subprocess.run(['ffmpeg','-y','-loglevel','error',*ins,'-filter_complex',';'.join(flt),'-map','[voice]','-ar','44100','audio/voice.wav'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','audio/voice.wav','-i','audio/music.wav','-i','audio/sfx.wav','-filter_complex',
 '[0:a]asplit=2[vo][sc];[1:a]volume=-16dB[mu];[2:a]volume=-19dB[sf];[mu][sf]amix=inputs=2:normalize=0[bed];'
 '[bed][sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400:makeup=1[bedd];'
 '[vo][bedd]amix=inputs=2:normalize=0,alimiter=limit=0.89,atrim=0:'+str(T)+'[out]','-map','[out]','-ac','2','-ar','48000','audio/mix.wav'],check=True)
print('mix ok')
