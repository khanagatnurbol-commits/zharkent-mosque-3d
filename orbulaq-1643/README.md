# ОРБҰЛАҚ — 1643 · жоба файлдары

Қазақша тарихи деректі Shorts/Reels ролигінің бастапқы файлдары (Remotion + three.js).

- `data/script.txt` — диктор мәтіні; `data/lex.tsv` — айтылым сөздігі
- `audio/` — ElevenLabs-тан алынған сөз уақыттары (`words.json`) және түпнұсқа мәтінге байланған субтитр уақыттары (`captions.json`)
- `src/` — Remotion композициясы (`index.jsx`: `Orbulaq` 1080×1920, `--scale=2` арқылы 4K; `Cover`)
- `terrain/` — нақты DEM мен Sentinel-2 суреттерін жүктеу және 3D рельеф пен глобусты рендерлеу (Playwright + three.js)
- `make_srt.py` — SRT субтитр

Медиа файлдар (дауыс, музыка, түсірілімдер, MP4) репозиторийге салынбады. Олар деректерден қайта жасалады.

## 3D ұрыс көріністері (v2)

`terrain/battle.html` — нақты DEM үстінде мыңдаған атты әскер мен жаяу сарбазды (InstancedMesh, аяқ анимациясы шейдерде), оқ-дәрі түтіні мен жалынды, шаңды, жебелерді, тастар мен ор-үйіндіні салатын Playwright/three.js рендерері.

```bash
cd terrain
node battle_render.cjs --preview volley 1,5 /tmp   # жеке кадрлар
node battle_render.cjs hook volley smoke victory    # public/orb/shots/*.mp4
python3 tools/los.py "[x,h,z]"                      # камерадан не көрінетінін тексеру
```

Шоттар: `hook` (кіріспе), `volley` (ордан ату), `smoke` (сасықтеке түтіні), `victory` (Жалаңтөс келуі). Әскер саны, орналасуы, тулар — шартты.
