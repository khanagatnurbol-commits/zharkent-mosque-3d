# Montage: clips -> 60s 1080x1920@30 with graphics, mixed audio, subtitles, exports.
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

P = os.path.dirname(os.path.abspath(__file__)) + '/..'
os.chdir(P)
B = 'build'; os.makedirs(B + '/shots', exist_ok=True); os.makedirs('final', exist_ok=True)
S = json.load(open('storyboard/shots.json'))
W, H, FPS = 1080, 1920, 30
FB = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
FX = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
def run(*a): subprocess.run(['ffmpeg', '-y', '-v', 'error', *a], check=True)

# per-shot edit params: speed and source offset (s)
EDIT = {'s03': (1.5, 0.0), 's07': (1.25, 0.0), 's09': (1.3, 0.0), 's10': (1.0, 0.0),
        's13': (1.6, 0.0), 's17': (1.3, 0.0), 's18': (1.3, 0.0), 's19': (1.0, 0.0),
        's20': (1.3, 1.0), 's21': (1.0, 0.5), 's24': (1.0, 0.3), 's25': (0.9, 0.0)}

# 1. shots
parts = []
for s in S:
    dur = round(s['t'][1] - s['t'][0], 3)
    sp, off = EDIT.get(s['id'], (1.0, 0.0))
    src, out = f"clips/{s['id']}.mp4", f"{B}/shots/{s['id']}.mp4"
    if os.path.exists(f"clips/kling/{s['id']}.mp4"): src = f"clips/kling/{s['id']}.mp4"  # identity-safe redo
    vf = f"setpts=(PTS-STARTPTS)/{sp},fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},setsar=1"
    if s['id'] == 's25':  # 3s of motion, then hold the last good frame with a slow push-in
        vf = f"trim=0:2.7,setpts=(PTS-STARTPTS)/{sp},fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},tpad=stop_mode=clone:stop_duration=3.2,zoompan=z='1+0.00035*in':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS},setsar=1"
    if os.path.exists(src):
        run('-ss', str(off), '-i', src, '-vf', vf, '-t', str(dur), '-an', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', out)
    else:  # placeholder only so the cut can be reviewed; never shipped
        print('!! жоқ клип, уақытша сурет:', s['id'])
        run('-loop', '1', '-i', f"keyframes/{s['id']}.png", '-vf', f"scale={W}:{H},zoompan=z='1+0.0008*on':d=1:s={W}x{H}:fps={FPS}", '-t', str(dur), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', out)
    parts.append(out)
open(f'{B}/concat.txt', 'w').write(''.join(f"file 'shots/{os.path.basename(p)}'\n" for p in parts))
run('-f', 'concat', '-safe', '0', '-i', f'{B}/concat.txt', '-c', 'copy', f'{B}/video_raw.mp4')

# 2. graphics (transparent PNG overlays)
def card(name, lines, y, sizes, pill=True):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    fonts = [ImageFont.truetype(FB if i == 0 else FX, sz) for i, sz in enumerate(sizes)]
    boxes = [d.textbbox((0, 0), t, font=f) for t, f in zip(lines, fonts)]
    hs = [b[3] - b[1] for b in boxes]; ws = [b[2] - b[0] for b in boxes]
    gap = 18; total = sum(hs) + gap * (len(lines) - 1)
    if pill:
        bw = max(ws) + 90; x0 = (W - bw) // 2
        d.rounded_rectangle((x0, y - 36, x0 + bw, y + total + 36), 42, fill=(16, 56, 170, 225), outline=(255, 214, 0, 255), width=6)
    yy = y
    for t, f, b, w_, h_, i in zip(lines, fonts, boxes, ws, hs, range(9)):
        col = (255, 214, 0, 255) if i == 0 else (255, 255, 255, 255)
        d.text(((W - w_) // 2 - b[0], yy - b[1]), t, font=f, fill=col, stroke_width=4 if not pill else 0, stroke_fill=(10, 30, 110, 255))
        yy += h_ + gap
    im.save(f'{B}/{name}.png')
card('g_sponge', ['Freken BOK Maxima', 'Асүй губкалары · 5+1'], 250, [70, 46])
card('g_bags', ['Freken BOK', 'Қоқыс пакеттері · 35 л · 30 дана'], 250, [70, 42])
card('g_logo', ['FREKEN BOK', 'ТАЗАЛЫҚ ОҢАЙ, ӨМІР ҚЫЗЫҚ!'], 250, [120, 54], pill=False)
# (start, end, png) — titles sit in the top safe zone, away from faces and packs
G = [(23.4, 27.8, 'g_sponge'), (33.3, 38.8, 'g_bags'), (56.4, 60.0, 'g_logo')]
inp, fl, last = ['-i', f'{B}/video_raw.mp4'], [], '[0:v]'
for k, (a, e, n) in enumerate(G, 1):
    inp += ['-loop', '1', '-t', '60', '-i', f'{B}/{n}.png']
    fl.append(f"[{k}:v]format=rgba,fade=in:st={a}:d=0.35:alpha=1,fade=out:st={e-0.3}:d=0.3:alpha=1[g{k}]" if e < 59.9 else
              f"[{k}:v]format=rgba,fade=in:st={a}:d=0.5:alpha=1[g{k}]")
    fl.append(f"{last}[g{k}]overlay=0:0:enable='between(t,{a},{e})'[v{k}]"); last = f'[v{k}]'
fl.append(f"{last}fade=out:st=59.6:d=0.4:color=white,format=yuv420p[vout]")
run(*inp, '-filter_complex', ';'.join(fl), '-map', '[vout]', '-t', '60', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', f'{B}/video_gfx.mp4')

# 3. audio: voice + music (ducked) + sfx
sfx = json.load(open('storyboard/sfx.json'))
ai = ['-i', f'{B}/voiceover.wav', '-i', 'audio/music.mp3'] + sum([['-i', f'audio/sfx/{n}.mp3'] for n, *_ in sfx], [])
af = ['[0:a]aresample=48000,asplit=2[vo][sc]', '[1:a]aresample=48000,volume=0.42[mu]', '[mu][sc]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=350[mud]']
for i, (n, at, d, t) in enumerate(sfx):
    af.append(f"[{i+2}:a]aresample=48000,volume=0.55,adelay={int(at*1000)}:all=1[x{i}]")
af.append('[vo][mud]' + ''.join(f'[x{i}]' for i in range(len(sfx))) + f"amix=inputs={len(sfx)+2}:normalize=0,atrim=0:60,afade=out:st=59.2:d=0.8,loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
run(*ai, '-filter_complex', ';'.join(af), '-map', '[aout]', '-ar', '48000', f'{B}/mix.wav')

# 4. subtitles (ASS) — bottom, above platform UI; final slogan line omitted (shown as graphics)
def t2a(t): return f"{int(t//3600)}:{int(t%3600//60):02}:{t%60:05.2f}"
srt = open(f'{B}/freken_bok_subtitles.srt').read().strip().split('\n\n')
ev = []
for blk in srt:
    L = blk.split('\n'); a, e = L[1].split(' --> ')
    f = lambda s: (lambda h, m, x: int(h) * 3600 + int(m) * 60 + float(x.replace(',', '.')))(*s.split(':'))
    if f(a) >= 55: continue
    ev.append(f"Dialogue: 0,{t2a(f(a))},{t2a(f(e))},Sub,,0,0,0,,{'\\N'.join(L[2:])}")
ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Inter ExtraBold,60,&H00FFFFFF,&H00FFFFFF,&H00101010,&H64000000,0,0,0,0,100,100,1.5,0,1,4.5,2,2,110,110,430,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + '\n'.join(ev) + '\n'
open(f'{B}/subs.ass', 'w').write(ass)

# 5. exports
run('-i', f'{B}/video_gfx.mp4', '-i', f'{B}/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', 'final/freken_bok_clean_no_subtitles.mp4')
run('-i', f'{B}/video_gfx.mp4', '-i', f'{B}/mix.wav', '-vf', f'ass={B}/subs.ass', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', 'final/freken_bok_final_60s.mp4')
run('-i', f'{B}/voiceover.wav', '-c:a', 'pcm_s16le', 'final/freken_bok_voiceover.wav')
subprocess.run(['cp', f'{B}/freken_bok_subtitles.srt', 'final/'])
run('-ss', '59.0', '-i', f'{B}/video_gfx.mp4', '-frames:v', '1', 'final/freken_bok_cover_9x16.png')
print('ok')
