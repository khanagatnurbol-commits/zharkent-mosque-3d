"""Builds all audio for the film: voice-over track, original synthesized music, sound design, final mix.
Everything here is generated procedurally (no third-party music/samples) -> no licensing issues.
Outputs: audio/voice_60s.wav, audio/music.wav, audio/sfx.wav, audio/mix.wav, audio/timing.json
"""
import json, sys, wave
import numpy as np
from scipy import signal

sys.path.insert(0, '/home/user/zharkent-mosque-3d/tools')
from narration import LINES

SR = 48000
DUR = 78.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
A = '/home/user/zharkent-mosque-3d/audio/'

# Narration placement (s) — aligned with the picture's sections
STARTS = {'s1': 3.0, 's2': 9.1, 's3': 15.4, 's4': 24.0, 's5': 31.2, 's6': 37.6, 's7': 45.6}


def write(fn, x):
    x = np.clip(x, -1, 1)
    if x.ndim == 1: x = np.stack([x, x], 1)
    with wave.open(fn, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def t_axis(n): return np.arange(n) / SR


def env_adsr(n, a, d, s, r):
    e = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n); e[:na] = np.linspace(0, 1, na)
    nd = min(nd, n - na); e[na:na + nd] = np.linspace(1, s, nd)
    if nr > 0 and nr < n: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lp(x, fc, order=2): b, a = signal.butter(order, fc / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, fc, order=2): b, a = signal.butter(order, fc / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f1, f2, order=2): b, a = signal.butter(order, [f1 / (SR / 2), f2 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)


def add(buf, x, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * gain * l * 1.414
    buf[i:i + len(x), 1] += x * gain * r * 1.414


def reverb(x, secs=1.8, mix=0.25, seed=1):
    # simple stereo convolution reverb with exponentially decaying noise IR
    r = np.random.default_rng(seed); n = int(secs * SR)
    tt = t_axis(n); out = np.zeros_like(x)
    for ch in range(2):
        ir = r.standard_normal(n) * np.exp(-tt * 6.5 / secs); ir = lp(ir, 5000); ir[: int(0.012 * SR)] = 0
        ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
        out[:, ch] = signal.fftconvolve(x[:, ch], ir)[: len(x)]
    return x * (1 - mix) + out * mix


def midi(m): return 440.0 * 2 ** ((m - 69) / 12)


# ------------------------------------------------------------------ voice
def build_voice():
    meta = json.load(open(A + 'durations.json'))
    vsr = meta['sr']
    v = np.zeros(N)
    timing = []
    for lid, _, sub in LINES:
        x = np.load(A + f'trim_{lid}.npy').astype(np.float64) / 32768
        x = signal.resample_poly(x, SR // 1000 * 1, vsr // 50 * 1) if False else signal.resample(x, int(len(x) * SR / vsr))
        t0 = STARTS[lid]; i = int(t0 * SR)
        v[i:i + len(x)] += x[: N - i]
        timing.append({'id': lid, 'start': t0, 'end': t0 + len(x) / SR, 'text': sub})
    # warm "қоңыр" colour: gentle low-shelf + presence, de-harsh top, light compression
    low = lp(v, 220) * 0.35
    pres = bp(v, 2500, 5000) * 0.12
    v = v + low + pres
    v = lp(v, 9500)
    v = hp(v, 70)
    # soft compression
    env = np.sqrt(np.maximum(lp(v ** 2, 12), 0) + 1e-9)
    gain = np.where(env > 0.12, (0.12 / env) ** 0.45, 1.0)
    v = v * gain
    v = v / (np.max(np.abs(v)) + 1e-9) * 0.89
    st = np.stack([v, v], 1)
    st = reverb(st, 0.6, 0.07, seed=3)
    json.dump(timing, open(A + 'timing.json', 'w'), ensure_ascii=False, indent=1)
    return st, timing


# ------------------------------------------------------------------ music (original)
def pluck(f, dur, bright=0.5, seed=0):
    # Karplus-Strong string (dombra-like)
    r = np.random.default_rng(seed)
    n = int(dur * SR); p = max(2, int(SR / f))
    buf = r.uniform(-1, 1, p) * (0.6 + 0.4 * bright)
    out = np.zeros(n); damp = 0.996
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = damp * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    out = out * np.exp(-t_axis(n) * 1.6)
    return bp(out, 90, 5000)


_pl_cache = {}
def pluck_c(m, dur=1.4, seed=0):
    k = (m, round(dur, 2), seed % 3)
    if k not in _pl_cache: _pl_cache[k] = pluck(midi(m), dur, 0.5, seed % 3)
    return _pl_cache[k]


def bowed(f, dur, vib=5.2, seed=0):
    # kobyz-like bowed tone: saw with vibrato + body resonances + bow noise
    n = int(dur * SR); tt = t_axis(n)
    fm = f * (1 + 0.006 * np.sin(2 * np.pi * vib * tt) * np.clip(tt / 0.6, 0, 1))
    ph = np.cumsum(fm) / SR
    saw = 2 * (ph % 1) - 1
    x = bp(saw, 200, 2600) + 0.6 * bp(saw, 700, 1100) + 0.03 * bp(np.random.default_rng(seed).standard_normal(n), 1500, 4000)
    x *= env_adsr(n, 0.35, 0.2, 0.85, 0.6)
    return x * 0.5


def pad(freqs, dur, seed=0):
    n = int(dur * SR); tt = t_axis(n); x = np.zeros(n)
    r = np.random.default_rng(seed)
    for f in freqs:
        for d in (-0.12, 0.0, 0.13):
            ph = r.uniform(0, 1)
            x += 2 * ((tt * f * (1 + d / 100) + ph) % 1) - 1
    x = lp(x, 1400, 2) / (len(freqs) * 3)
    return x * env_adsr(n, 1.2, 0.5, 0.9, 1.4)


def build_music():
    m = np.zeros((N, 2))
    D2, A2 = 38, 45
    # drone (D + A), swells
    tt = t_axis(N)
    dr = np.zeros(N)
    for f, g in ((midi(D2), 1.0), (midi(A2), 0.6), (midi(D2 + 12), 0.35)):
        ph = (tt * f) % 1
        dr += g * (2 * ph - 1)
    dr = lp(dr, 380, 2) * (0.5 + 0.25 * np.sin(2 * np.pi * tt / 11))
    dr *= np.clip(tt / 3, 0, 1) * np.clip((DUR - tt) / 2.5, 0, 1)
    add(m, dr * 0.10, 0)
    # string pad progression Dm – Bb – F – C | Dm – Gm – A – Dm  (4 s each from 4 s)
    chords = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55], [50, 53, 57], [43, 50, 55], [45, 49, 52], [50, 53, 57]]
    t = 4.0; k = 0
    while t < 73:
        c = chords[k % len(chords)]
        lvl = 0.16 if (31 <= t < 46 or 54 <= t < 73) else 0.11
        add(m, pad([midi(x) for x in c], 4.6, k), t, lvl, pan=-0.2 + 0.4 * (k % 2))
        t += 4.0; k += 1
    add(m, pad([midi(x) for x in [38, 50, 57, 62]], 4.8, 99), 73.4, 0.17)
    # kobyz melody (D dorian/pentatonic), intro and outro + bridge
    mel1 = [(0.8, 62, 2.2), (3.0, 60, 1.2), (4.2, 57, 2.6), (7.0, 60, 1.4), (8.4, 62, 3.0)]
    mel2 = [(46.0, 69, 1.6), (47.6, 67, 1.2), (48.8, 65, 1.6), (50.4, 64, 1.0), (51.4, 62, 2.6)]
    mel3 = [(54.0, 62, 1.4), (55.4, 65, 1.4), (56.8, 64, 1.0), (57.8, 62, 2.2)]
    # drone flight (53.4–73.4) and finale
    mel4 = [(62.0, 69, 1.6), (63.6, 67, 1.2), (64.8, 65, 1.6), (66.4, 64, 1.0), (67.4, 62, 2.2), (69.8, 60, 1.2), (71.0, 62, 2.2)]
    mel5 = [(73.6, 62, 1.4), (75.0, 57, 2.4)]
    for (st, n_, d) in mel1 + mel2 + mel3 + mel4 + mel5:
        add(m, bowed(midi(n_ - 12), d + 0.4, seed=int(st)), st, 0.28, pan=0.15)
    # dombra: 6/8-like strummed pattern (küy feel) 15–53 s, two strings a fourth apart
    beat = 60 / 132 / 2
    t = 15.2; i = 0
    roots = {15: 50, 23: 48, 31: 46, 39: 50, 46: 45, 53: 50, 61: 48, 65: 46, 69: 45}
    while t < 73.0:
        r_ = [v for k_, v in roots.items() if t >= k_][-1]
        pat = [1, 0.5, 0.7, 1, 0.5, 0.8][i % 6]
        g = 0.13 * pat * (1.25 if (31 <= t < 46 or 54 <= t < 73) else 1.0)
        for s_, off in ((r_, 0.0), (r_ + 5, 0.012)):
            add(m, pluck_c(s_ + (12 if i % 12 in (3, 9) else 0), 0.9, i), t + off, g, pan=0.25)
        t += beat; i += 1
    # low hits at section changes
    for th in (15.0, 24.0, 31.0, 37.6, 53.4, 73.4):
        n = int(2.2 * SR); x = np.sin(2 * np.pi * 52 * t_axis(n) * (1 - 0.15 * t_axis(n))) * np.exp(-t_axis(n) * 2.4)
        x += lp(rng.standard_normal(n), 300) * np.exp(-t_axis(n) * 9) * 0.6
        add(m, x * 0.35, th - 0.02)
    m = reverb(m, 2.6, 0.32, seed=5)
    return m


# ------------------------------------------------------------------ sound design
def knock(f=420, dec=28, g=1.0, seed=0):
    n = int(0.35 * SR); tt = t_axis(n); r = np.random.default_rng(seed)
    x = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 2.7 * tt)) * np.exp(-tt * dec)
    x += bp(r.standard_normal(n), 800, 4000) * np.exp(-tt * 90) * 0.8
    return x * g


def chop(seed=0):
    n = int(0.25 * SR); tt = t_axis(n); r = np.random.default_rng(seed)
    return bp(r.standard_normal(n), 900, 3500) * np.exp(-tt * 45) + 0.6 * np.sin(2 * np.pi * 180 * tt) * np.exp(-tt * 30)


def saw_sound(dur, seed=0):
    n = int(dur * SR); tt = t_axis(n); r = np.random.default_rng(seed)
    stroke = 0.5 + 0.5 * np.sin(2 * np.pi * 1.6 * tt)
    return bp(r.standard_normal(n), 2000, 6000) * stroke ** 2 * 0.5


def whoosh(dur=0.9, seed=0, up=True):
    n = int(dur * SR); tt = t_axis(n); r = np.random.default_rng(seed)
    x = r.standard_normal(n); out = np.zeros(n)
    # sweeping band-pass via short blocks
    blk = 1024
    for i in range(0, n, blk):
        u = i / n; fc = 300 + 3500 * (u if up else 1 - u)
        out[i:i + blk] = bp(x[i:i + blk], fc * 0.6, min(fc * 1.6, 20000))
    e = np.sin(np.pi * np.clip(tt / dur, 0, 1)) ** 2
    return out * e


def chime(f=1318.5, seed=0):
    n = int(1.6 * SR); tt = t_axis(n)
    x = sum(g * np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (3 + k * 2)) for k, g in ((1, 1), (2.01, 0.35), (3.0, 0.12)))
    return x * 0.5


def bird(seed=0):
    r = np.random.default_rng(seed)
    n = int(0.5 * SR); tt = t_axis(n); out = np.zeros(n)
    for k in range(3):
        st = int(k * 0.13 * SR); ln = int(0.08 * SR)
        f0 = 3200 + r.uniform(-400, 600); seg_t = t_axis(ln)
        f = f0 + 1600 * np.sin(np.pi * seg_t / 0.08)
        out[st:st + ln] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * seg_t / 0.08)
    return out * 0.35


def build_sfx():
    s = np.zeros((N, 2))
    tt = t_axis(N)
    # wind bed (stronger outdoors at intro/outro, absent in the studio detail segment)
    w = lp(rng.standard_normal(N), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * tt / 7.3))
    wl = np.interp(tt, [0, 4, 15, 17.5, 23.8, 24.2, 30.8, 31.2, 49.4, 53.4, 73, 78], [0.9, 0.6, 0.45, 0.55, 0.35, 0, 0, 0.3, 0.3, 0.6, 0.6, 0.8])
    w2 = lp(rng.standard_normal(N), 500)
    s[:, 0] += w * wl * 0.16; s[:, 1] += w2 * wl * 0.16
    # birds far away
    for tb in (1.2, 2.6, 6.1, 11.3, 15.6, 16.4, 45.9, 54.6, 56.9, 58.4, 60.2, 64.7, 68.3, 70.1, 74.6, 76.2):
        add(s, bird(int(tb * 10)), tb, 0.10, pan=rng.uniform(-0.8, 0.8))
    # craftsmen at work 5–15: adze chops + saw
    t = 5.2
    while t < 14.8:
        add(s, chop(int(t * 100)), t, 0.11, pan=0.5); t += rng.uniform(0.45, 0.8)
    add(s, saw_sound(4.0, 1), 9.6, 0.10, pan=-0.4)
    # platform / stone plinths
    for k in range(10):
        add(s, knock(180, 30, 1, k), 9.1 + k * 0.36, 0.12, pan=rng.uniform(-0.5, 0.5))
    # columns landing (17.5–21.4) and beams (20.4–23.6)
    for k in range(14):
        add(s, knock(330 + rng.uniform(-40, 40), 24, 1, k), 17.95 + k * 0.24, 0.16, pan=rng.uniform(-0.6, 0.6))
    for k in range(10):
        add(s, knock(250 + rng.uniform(-30, 30), 20, 1, 50 + k), 20.9 + k * 0.28, 0.14, pan=rng.uniform(-0.6, 0.6))
    # detail: explode (whoosh) + precise joint "clicks" on assembly
    add(s, whoosh(1.4, 3, up=True), 24.25, 0.18)
    for o in range(12):
        ta = 24.0 + 2.9 + (o / 11) * 2.2 + 0.5
        add(s, knock(520 + o * 25, 34, 1, 90 + o), ta, 0.2, pan=0)
    # roof sheets / rafters
    for k in range(12):
        add(s, knock(600, 40, 1, 200 + k), 31.2 + k * 0.33, 0.08, pan=rng.uniform(-0.6, 0.6))
    for k in range(6):
        add(s, bp(rng.standard_normal(int(0.4 * SR)), 1500, 7000) * np.exp(-t_axis(int(0.4 * SR)) * 9), 32.4 + k * 0.42, 0.05)
    # transitions
    for tw in (14.75, 17.15, 23.7, 30.75, 35.55, 37.35, 49.2, 53.1, 57.35, 61.55, 64.75, 73.15):
        add(s, whoosh(0.8, int(tw * 10)), tw, 0.16)
    # infographic chimes
    for tc in (9.3, 15.4, 19.1, 25.5, 28.9, 32.1, 38.1, 39.1, 40.1, 41.4, 42.6, 43.8, 46.5, 75.1):
        add(s, chime(1318.5 if tc < 41 else 1174.7, int(tc)), tc, 0.07)
    return s


def duck(music, voice_mono):
    env = np.sqrt(np.maximum(lp(voice_mono ** 2, 4), 0) + 1e-12)
    g = 1 - 0.55 * np.clip(env / 0.08, 0, 1)
    g = lp(g, 3)
    return music * g[:, None]


if __name__ == '__main__':
    voice, timing = build_voice()
    write(A + 'voice_60s.wav', voice)
    music = build_music(); write(A + 'music.wav', music * 0.9)
    sfx = build_sfx(); write(A + 'sfx.wav', sfx)
    mus = duck(music, voice[:, 0])
    # no narration after ~53 s: music carries the drone flight and finale
    mus *= np.interp(t_axis(N), [0, 53.3, 54.5, DUR], [1, 1, 2.0, 2.0])[:, None]
    mix = voice * 1.0 + mus * 0.55 + sfx * 0.8
    tt = t_axis(N)
    mix *= np.clip((DUR - tt) / 0.7, 0, 1)[:, None]
    mix /= np.max(np.abs(mix)) + 1e-9; mix *= 0.93
    write(A + 'mix.wav', mix)
    print(json.dumps(timing, ensure_ascii=False, indent=1))
