# Жаркент мешіті — 3D тарихи-деректі бейнеролик (78 с, 3:4)

Жаркент мешітінің бос алаңнан толық ғимаратқа дейін құрастырылуын көрсететін 3D анимация (78 с). Соңында (53–73 с) аяқталған мешіт дрон кадрларындай жан-жақтан көрсетіледі: галерея бойымен төмен ұшу, мұнараны айнала көтерілу, жоғарыдан көрініс, 330° айналма ұшу; содан кейін алтын сағаттағы финал.
Бүкіл ролик кодпен жасалған: 3D модель мен анимация — **three.js** (WebGL, headless Chromium арқылы кадрма-кадр рендер),
диктор — **Piper TTS** (ISSAI KazakhTTS «Iseke» ер дауысы), музыка мен дыбыс эффектілері — **Python/NumPy** синтезі,
монтаж — **FFmpeg**, Blender файлы — **bpy 5.3**.

## Дайын файлдар (`dist/`)

| Файл | Сипаттама |
|------|-----------|
| `Zharkent_Mosque_3D_78sec.mp4` | Негізгі ролик: 78 с, 3:4 (1080×1440), 30 fps, H.264 + AAC, субтитрмен, NURBOL QANAGAT логотипімен |
| `Zharkent_Mosque_3D_No_Subtitles.mp4` | Субтитрсіз нұсқа |
| `Zharkent_Mosque_Voiceover_KZ.wav` | Диктор дауысы (78 с уақыт сызығына орналастырылған, 3–53 с, 48 кГц) |
| `Zharkent_Mosque_KZ.srt` | Қазақша субтитр |
| `Zharkent_Mosque_Cover.png` | Мұқаба 1080×1440 (3:4) |
| `Zharkent_Mosque_3D.glb` | Аяқталған 3D модель (кез келген 3D бағдарламада ашылады) |
| `Zharkent_Mosque_3D.blend` | Blender жобасы: GLB модель + күн, аспан, жер, 3:4 камера (Cycles) |
| `Zharkent_Mosque_Project.zip` | Барлық бастапқы код, текстура генераторлары, аудио, субтитр PNG |

## Құрылымы

```
web/            three.js сахнасы
  index.html    кадр + инфографика қабаты (HTML/SVG, Montserrat қаріпі), логотип (assets/logo.png)
  main.js       уақыт шкаласы, камера жолдары, инфографика анимациясы
  building.js   мешіт моделі (122 бағана, тұғырлар, арқалықтар, доу-гун, шатырлар, мұнара, қақпа) + құрастыру анимациясы
  roof.js       иілген шатыр генераторы (ойыс профиль, көтерілген бұрыштар, қаңқа, сәндік белдеу)
  detail.js     Exploded View студиясы: бағана–ойық–доу–гун–ағаш тығын, жүктеме ағыны
  world.js      аспан, таулар, қала, теректер, Тянь-Шань шыршалары
  textures.js   процедуралық текстуралар (ағаш, жасыл металл шатыр, ою-өрнек, кірпіш, т.б.)
  subs.html     субтитр PNG шаблоны
tools/
  narration.py  диктор мәтіні (TTS нұсқасы + субтитр нұсқасы)
  tts.py        Piper TTS → audio/raw_*.wav
  audio.py      диктор өңдеу, музыка (домбыра/қобыз/ішекті синтез), дыбыс эффектілері, микс
  subs.py       субтитр бөлу + SRT;  subs_render.js — субтитр PNG
  render.js     кадрларды рендерлеу (параллель worker-лер)
  still.js      тексеру кадрлары;  cover.js — мұқаба;  export_glb.js — GLB;  make_blend.py — .blend
  assemble.sh   FFmpeg: финалдық MP4 (субтитрмен/субтитрсіз), -14 LUFS
```

## Қайта рендерлеу

```bash
npm i three@0.170.0 @fontsource/montserrat@5           # JS тәуелділіктер
pip install piper-tts numpy scipy pillow bpy==5.3.0      # Python тәуелділіктер
# Piper дауысы: kk_KZ-issai-high (huggingface.co/rhasspy/piper-voices) -> ~/voices/
python3 -m http.server 8123 --bind 127.0.0.1 &           # репозиторий түбірінен
python3 tools/tts.py 0.88 && python3 tools/audio.py      # дауыс + музыка + микс
python3 tools/subs.py && node tools/subs_render.js       # субтитр
node tools/render.js build/frames3 0 2 & node tools/render.js build/frames3 1 2   # 2340 кадр (CPU-да ≈1,5 сағ)
node tools/cover.js build/Zharkent_Mosque_Cover.png
bash tools/assemble.sh                                    # dist/*.mp4
```

Бір кадрды тексеру: `node tools/still.js build/check 26 44 56` (секундтар).
Браузерде интерактивті қарау: `http://127.0.0.1:8123/web/index.html`, консольде `renderTime(30)`.

## Өңдеу

- Мәтін/сандар: `web/index.html` (инфографика), `tools/narration.py` (диктор, субтитр).
- Уақыт: `web/main.js` → `T` (құрылыс кезеңдері), `SHOTS` (камера), `tools/audio.py` → `STARTS` (диктор).
- Өлшемдер: `web/building.js` → `DIM`.
- Blender: `dist/Zharkent_Mosque_3D.blend` ашып, Cycles-пен кез келген ракурсты 4K-та рендерлеуге болады (анимация three.js-те, .blend-те тек аяқталған модель).

Модель пішіні тапсырыс беруші жіберген дрон бейнелері мен фотоларға сай келтірілді: ұзын жотасы бар бір үлкен негізгі шатыр, артқы шетінде үшбұрышты фронтон (сешань), мұнараның жоғарғы қабаты алтықырлы, ақшыл көкшіл-жасыл металл шатыр, қою қызыл бағаналар және көк түсті табандары.

Деректер мен олардың расталуы: [SOURCES.md](SOURCES.md).
