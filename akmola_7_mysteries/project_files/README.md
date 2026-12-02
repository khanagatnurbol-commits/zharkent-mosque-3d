# Жоба файлдары (Remotion)
- `src/A7.tsx` — бүкіл видео: карта камерасы, фото кадрлар, чиптер, субтитр, логотип, финал; `A7Cover` — мұқаба.
- `src/a7words.json` — диктор сөздерінің уақыттары (ElevenLabs /with-timestamps, бөлімдер арасына 0,4 с үзіліс қосылған).
- `src/a7geo.json` — шекаралар мен нүктелер (z9 Web Mercator пиксельдері).
- `public/a7/` ішіне `media_assets` ішіндегі фотолар мен `satellite/*.jpg` көшіріледі (akm.jpg, kz.jpg, site_*.jpg).
- `scripts/` — tts.py (озвучка), fetch*.py + geo.py (спутник және шекара), mix.py (аудио), srt.mjs (SRT).

Рендер:
```
npx remotion render src/index.ts A7 video_4k.mp4 --scale=2 --codec=h264 --crf=17 --muted
python3 scripts/mix.py   # final_mix.wav
ffmpeg -i video_4k.mp4 -i final_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart akmola_7_mysteries_4k.mp4
```
