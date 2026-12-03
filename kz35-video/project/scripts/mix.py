import json,subprocess
A=json.load(open('scripts/anchors.json'))
w=json.load(open('audio/vo.words.json'))['words']; VO=w[-1]['end']; T=VO+2.8
S=[(A['22']-0.3,A['23']),(A['28']-0.3,A['30']),(A['32']-0.3,A['33'])]
def win(a,b,x=0.8): # smooth 0..1 window expression
    return f"clip((t-{a-x})/{x},0,1)*clip(({b+x}-t)/{x},0,1)"
som='+'.join(win(a,b) for a,b in S)
# main gain: 1-som ; somber gain: som. Somber track looped
main=f"volume='(1-({som}))*clip(({T}-t)/3,0,1)*(1+0.9*clip((30-t)/4,0,1))*(1-0.72*clip((t-115)/2,0,1))':eval=frame"
sombr=f"volume='({som})':eval=frame"
fc=(f"[0:a]aresample=48000,loudnorm=I=-16:TP=-2:LRA=7,asplit=2[vo][sc];"
    f"[1:a]aresample=48000,volume=-7dB,{main}[m1];"
    f"[2:a]aresample=48000,aloop=loop=-1:size=2880000,atrim=0:{T},volume=-11dB,{sombr}[m2];"
    f"[m1][m2]amix=inputs=2:normalize=0[mus];"
    f"[mus][sc]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=500:makeup=1[duck];"
    f"[vo]apad=whole_dur={T}[vop];[vop][duck]amix=inputs=2:normalize=0:duration=first,atrim=0:{T}[mix]")
subprocess.run(['ffmpeg','-v','error','-y','-i','audio/vo.mp3','-i','audio/music_main.mp3','-i','audio/music_somber.mp3','-filter_complex',fc,'-map','[mix]','-ar','48000','audio/premix.wav'],check=True)
# two-pass loudnorm
r=subprocess.run(['ffmpeg','-i','audio/premix.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr
s=r[r.rfind('{'):]; j=json.loads(s[:s.find('}')+1])
ln=f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
subprocess.run(['ffmpeg','-v','error','-y','-i','audio/premix.wav','-af',ln+',alimiter=limit=0.85:level=false','-ar','48000','audio/final.wav'],check=True)
print('T',T)
