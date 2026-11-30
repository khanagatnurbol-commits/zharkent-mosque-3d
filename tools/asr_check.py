# Transcribe the synthesized voice with Whisper to (1) check Kazakh intelligibility, (2) get word timings.
import json
import wave, numpy as np
from faster_whisper import WhisperModel
from scipy.signal import resample_poly
w = wave.open('audio/voice_60s.wav'); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2)[:, 0].astype(np.float32) / 32768
pcm = resample_poly(x, 1, 3).astype(np.float32)
m = WhisperModel('small', compute_type='int8', cpu_threads=2)
segs, info = m.transcribe(pcm, language='kk', word_timestamps=True, vad_filter=True)
words = []
for s in segs:
    print(f'[{s.start:5.2f}-{s.end:5.2f}] {s.text}')
    for w in s.words: words.append({'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3)})
json.dump(words, open('audio/asr_words.json', 'w'), ensure_ascii=False, indent=0)
