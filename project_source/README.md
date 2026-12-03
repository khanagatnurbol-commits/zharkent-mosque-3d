# Шымкент: жалған жұмысқа орналастыру — 3D жаңалық анимациясы (бастапқы файлдар)

60 с, 1080×1920, 30 fps, қазақша диктор + субтитр. Барлық көріністер — шартты 3D реконструкция.

## Құрылым
- `audio/lines.json` — диктор мәтіні (субтитр түрі + TTS үшін сандар сөзбен).
- `audio/tts.py` — Piper TTS (ISSAI KazakhTTS2, `kk_KZ-issai-high`, speaker 0) арқылы жолдарды синтездеу.
- `audio/layout.py` — жолдарды 60 с шкалаға орналастыру, диктор микші, `subtitles_kk.srt`, `remotion/src/timeline.json`.
- `audio/music_sfx.py` — процедуралық фондық музыка (D minor) және дыбыс эффектілері (лицензиясыз, толық синтезделген).
- `data/kz_map.json` — Қазақстан контуры мен Павлодар облысы (Natural Earth 1:10m, public domain), қарапайымдатылған.
- `remotion/` — Remotion + Three.js (React Three Fiber) жобасы: 7 сахна `src/scenes/`, кейіпкерлер `src/characters.tsx`,
  3D типография (Montserrat ExtraBold, қазақ әріптері → `public/montserrat_800.typeface.json`, `scripts_make_typeface.js`),
  пост-эффектілер (DOF, bloom, vignette, grain) `src/Effects.tsx`, субтитр/жазулар `src/overlay/Overlay.tsx`.
- `final_mix.sh` — FFmpeg: дауыс + музыка (sidechain ducking) + SFX, H.264/AAC MP4 экспорт.

## Қайта жинау
```bash
pip install piper-tts scipy shapely
# Piper моделі: huggingface.co/rhasspy/piper-voices  kk/kk_KZ/issai/high
python3 audio/tts.py <kk_KZ-issai-high.onnx> 1.12
python3 audio/layout.py && python3 audio/music_sfx.py
cd remotion && npm i && cp ../audio/{narration_kk,music,sfx}.wav public/
npx remotion render src/index.ts News ../render/video_30.mp4 --crf=14
npx remotion still src/index.ts Thumb ../../deliverables/thumbnail.jpg --jpeg-quality=92
cd .. && ./final_mix.sh
```
Remotion конфигі `/usr/bin/google-chrome` және `swangle` (CPU WebGL) қолданады.
