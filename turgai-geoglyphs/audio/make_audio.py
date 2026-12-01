"""Procedural (original, royalty-free) score + SFX + voice mix for the Turgai geoglyphs film.
Everything here is synthesised from scratch with numpy/scipy - no third-party music.
Usage: python3 make_audio.py  ->  writes ../out/mix.wav, ../out/music.wav, ../out/voiceover_kk.wav
"""
import json, numpy as np, soundfile as sf
from pathlib import Path
from scipy import signal

SR = 48000
DUR = 96.5
N = int(SR * DUR)
ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(7)
t = np.arange(N) / SR


def env_adsr(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na) ** 2
    e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e


def lp(x, fc, order=2):
    b, a = signal.butter(order, fc / (SR / 2), 'low')
    return signal.lfilter(b, a, x)


def hp(x, fc, order=2):
    b, a = signal.butter(order, fc / (SR / 2), 'high')
    return signal.lfilter(b, a, x)


def bp(x, f1, f2):
    b, a = signal.butter(2, [f1 / (SR / 2), f2 / (SR / 2)], 'band')
    return signal.lfilter(b, a, x)


def reverb(x, secs=3.5, mix=0.35):
    n = int(secs * SR)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
    ir = lp(ir, 6000)
    ir /= np.sqrt((ir ** 2).sum())
    wet = signal.fftconvolve(x, ir)[: len(x)]
    return x * (1 - mix) + wet * mix * 2.2


def note(f):
    return 440 * 2 ** ((f - 69) / 12)


def saw_pad(freq, n, detune=0.12):
    tt = np.arange(n) / SR
    out = np.zeros(n)
    for d in (-detune, 0, detune):
        ph = 2 * np.pi * freq * (1 + d / 100) * tt + rng.uniform(0, 6.28)
        out += signal.sawtooth(ph) * 0.33
    return out


music = np.zeros(N)

# 1) Drone: D1/A1 with slowly breathing low-pass
drone = (np.sin(2 * np.pi * note(38) * t) * 0.5 + np.sin(2 * np.pi * note(45) * t) * 0.25
         + saw_pad(note(26), N, 0.2) * 0.12)
drone *= 0.55 + 0.45 * np.sin(2 * np.pi * t / 11) ** 2
music += lp(drone, 420) * 0.32

# 2) Pads: Dm - Bb - F - C ... (mysterious minor), 7.5 s each
chords = [[50, 53, 57, 62], [46, 50, 53, 58], [53, 57, 60, 65], [48, 52, 55, 60],
          [50, 53, 57, 64], [46, 50, 55, 58], [43, 50, 53, 58], [45, 49, 52, 57]]
step = 7.5
pads = np.zeros(N)
for i in range(int(DUR / step) + 1):
    ch = chords[i % len(chords)]
    s0 = int(i * step * SR)
    n = min(int((step + 2.5) * SR), N - s0)
    if n <= 0:
        break
    seg = sum(saw_pad(note(m), n) for m in ch) / len(ch)
    seg = lp(seg, 900 + 500 * (i % 3))
    pads[s0:s0 + n] += seg * env_adsr(n, 2.2, 2.8)
music += reverb(pads, 4.0, 0.45) * 0.20

# 3) Sparse high motif (glass-like plucks) – pentatonic, enters after intro
motif = np.zeros(N)
notes = [74, 77, 81, 79, 74, 72, 74, 69]
for k, tm in enumerate(np.arange(16, 76, 2.5)):
    m = notes[k % len(notes)]
    n = int(2.2 * SR)
    s0 = int(tm * SR)
    tt = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * note(m) * tt) + 0.3 * np.sin(2 * np.pi * note(m) * 2.01 * tt)) * np.exp(-tt * 2.2)
    motif[s0:s0 + n] += tone[: max(0, min(n, N - s0))]
music += reverb(motif, 3.0, 0.55) * 0.035

# 4) Steppe wind bed (strong in reconstruction & finale)
wind = bp(rng.standard_normal(N), 300, 1400)
wind *= 0.5 + 0.5 * np.sin(2 * np.pi * t / 5.3 + 1) ** 2
wenv = np.interp(t, [0, 47, 49, 67, 68, 77, 79, 90], [0.15, 0.15, 1, 1, 0.2, 0.2, 0.9, 0.7])
music += wind * wenv * 0.03

# 5) Low cinematic hits on key beats
def hit(tm, amp=1.0):
    n = int(2.5 * SR)
    tt = np.arange(n) / SR
    f = 55 * np.exp(-tt * 3) + 38
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 2.4)
    x += lp(rng.standard_normal(n), 400) * np.exp(-tt * 12) * 0.6
    s0 = int(tm * SR)
    m = min(n, N - s0)
    music[s0:s0 + m] += x[:m] * amp * 0.45

for tm, a in [(6.1, 1.0), (10.8, 0.7), (15.0, 0.8), (27.6, 0.6), (33.7, 0.6), (42.5, 0.6), (48.7, 0.8), (67.3, 0.8), (77.9, 0.7), (86.8, 1.1)]:
    hit(tm, a)

# final swell
sw = np.interp(t, [0, 82, 87, 91], [0, 0, 1, 0])
music += lp(saw_pad(note(50), N, 0.25) + saw_pad(note(57), N, 0.25), 1500) * sw * 0.10

# master fades
music *= np.interp(t, [0, 1.0, 89.0, 90.5, 95.0, 96.5], [0, 1, 1, 0.55, 0.55, 0])

# ---------- SFX ----------
sfx = np.zeros(N)

def whoosh(tm, dur=1.2, amp=1.0, up=True):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    tt = np.linspace(0, 1, n)
    out = np.zeros(n)
    # time-varying band-pass via short blocks
    blk = 1024
    for i in range(0, n, blk):
        p = tt[i]
        fc = 300 + (2600 if up else 1200) * (p if up else 1 - p)
        b, a = signal.butter(2, [max(80, fc * 0.6) / (SR / 2), min(15000, fc * 1.6) / (SR / 2)], 'band')
        out[i:i + blk] = signal.lfilter(b, a, x[i:i + blk])
    out *= np.sin(np.pi * tt) ** 2
    s0 = int((tm - dur * 0.6) * SR)
    s0 = max(0, s0)
    m = min(n, N - s0)
    sfx[s0:s0 + m] += out[:m] * amp * 0.35

def tick(tm, f=1800, amp=1.0):
    n = int(0.35 * SR)
    tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.5 * tt)) * np.exp(-tt * 18)
    s0 = int(tm * SR)
    m = min(n, N - s0)
    sfx[s0:s0 + m] += x[:m] * amp * 0.10

def digs(t0, t1):  # soft earth/shovel thuds during the reconstruction time-lapse
    for tm in np.arange(t0, t1, 0.9):
        n = int(0.25 * SR)
        tt = np.arange(n) / SR
        x = lp(rng.standard_normal(n), 700) * np.exp(-tt * 25)
        s0 = int((tm + rng.uniform(-0.15, 0.15)) * SR)
        m = min(n, N - s0)
        sfx[s0:s0 + m] += x[:m] * 0.09

F = 30.0
for fr, up in [(165, True), (322, True), (452, True), (829, True), (1012, True), (1160, True), (1276, True), (1400, True), (1462, False), (2020, True), (2108, True), (2184, True), (2335, False)]:
    whoosh(fr / F, 1.3, 1.0, up)
for fr in [572, 638, 666, 688, 714, 909, 939, 1070, 1094, 1206, 1224, 1326, 1346, 1608, 1780, 1850, 1900]:
    tick(fr / F)
digs(49.0, 58.0)
sfx = reverb(sfx, 1.6, 0.25)

# ---------- voice ----------
lines = json.load(open(ROOT / 'voice' / 'lines.json'))
voice = np.zeros(N)
for l in lines:
    v, sr = sf.read(ROOT / 'voice' / f"{l['id']}_p.wav")
    assert sr == SR, sr
    if v.ndim > 1:
        v = v.mean(1)
    s0 = int(l['start'] * SR)
    m = min(len(v), N - s0)
    voice[s0:s0 + m] += v[:m]
# a touch of room on the voice
voice = reverb(voice, 0.8, 0.08)
voice /= np.max(np.abs(voice)) + 1e-9
voice *= 0.5  # ~ -6 dBFS peak

# ---------- ducking ----------
active = np.zeros(N)
for l in lines:
    a, b = int((l['start'] - 0.15) * SR), int((l['start'] + l['dur'] + 0.25) * SR)
    active[max(0, a):min(N, b)] = 1
k = int(0.25 * SR)
from scipy.ndimage import uniform_filter1d
active = uniform_filter1d(active, k)
duck = 1 - 0.55 * active

music /= np.max(np.abs(music)) + 1e-9
mix = voice + music * 0.26 * duck + sfx * duck * 0.9
mix = np.tanh(mix * 1.1) / 1.1
mix /= np.max(np.abs(mix)) / 0.89

out = ROOT / 'out'
out.mkdir(exist_ok=True)
sf.write(out / 'mix.wav', np.stack([mix, mix], 1), SR, subtype='PCM_24')
sf.write(out / 'music.wav', np.stack([music * 0.3, music * 0.3], 1), SR, subtype='PCM_24')
sf.write(out / 'voiceover_kk.wav', voice, SR, subtype='PCM_24')
print('ok', mix.shape)
