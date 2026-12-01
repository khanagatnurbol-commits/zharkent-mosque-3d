# Торғай геоглифтері: даланың «Наска» суреттері

90 секундтық ғылыми-танымдық 3D бейнеролик (9:16, 1080×1920, 30 fps, H.264 + AAC). Тілі қазақша.

## Дайын файлдар (`out/`)
| Файл | Сипаттама |
|---|---|
| `turgai_geoglyphs_90s.mp4` | дайын ролик, субтитрлері кадрға түсірілген |
| `voiceover_kk.wav` | қазақша диктор дауысы (48 кГц) |
| `subtitles_kk.srt` | уақыт кодтары бар қазақша субтитр |
| `thumbnail.png` | YouTube Shorts мұқабасы (1080×1920) |
| `mix.wav`, `music.wav` | толық дыбыс және синтезделген музыка |

Басқа материалдар: `public/sat/` (шынайы Sentinel-2 суреттері), `data/geo.json` (карталар), `models/*.obj` (бес геоглифтің масштабты 3D схемасы), `storyboard.md`, `sources.md` (дереккөздер мен лицензиялар).

## Құралдар
- **Remotion 4 + three.js (@remotion/three)**: барлық көріністер, 3D, карта, инфографика, субтитр (`src/`)
- **Copernicus Sentinel-2** COG суреттері (AWS Open Data), `rasterio` арқылы қиылды
- **Piper / ISSAI KazakhTTS** (CC BY 4.0) — диктор
- **numpy/scipy** — түпнұсқа музыка мен дыбыс эффектілері (`audio/make_audio.py`)
- **FFmpeg** — соңғы монтаж

Blender ортада жоқ болғандықтан 3D көріністер three.js арқылы жасалды.

## Қайта жасау
```bash
npm install
python3 audio/make_audio.py           # дыбыс
python3 audio/make_srt.py             # SRT
npx remotion render src/index.ts Main out/video_silent.mp4 --muted --crf=17
ffmpeg -i out/video_silent.mp4 -i out/mix.wav -map 0:v -map 1:a -c:v libx264 -crf 19 -preset slow \
  -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/turgai_geoglyphs_90s.mp4
npx remotion still src/index.ts Thumb out/thumbnail.png
```
Студияда өңдеу: `npx remotion studio src/index.ts`.
