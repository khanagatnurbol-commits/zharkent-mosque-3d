# sources.md: деректер, фото авторлары мен лицензиялары
import json
P=json.load(open('data/persons.json')); M=json.load(open('data/media_meta.json')); MD=json.load(open('data/media.json'))
L=["# Дереккөздер мен лицензиялар — «35 ЖЫЛ – 35 ТҰЛҒА»","",
"## Картографиялық деректер",
"- Облыстар шекарасы (2022 жылғы әкімшілік бөлініс, 17 облыс + 3 қала): galymorg/new_qazaqstan_GeoJSON, MIT лицензиясы (geokz 2024 shapefiles негізінде). Файл: `assets/maps/regions_svg_source.json`.",
"- Проекцияны тексеру: GADM 3.6 (open-data-kazakhstan/geo-boundaries-kz), UTM 42N, IoU 0.985.",
"- Жер текстурасы: NASA Blue Marble (bmng), public domain (basemap-data пакеті арқылы).","",
"## Аудио",
"- Диктор: ElevenLabs, пайдаланушының клондалған дауысы «Nurik», eleven_v4, kk.",
"- Фондық музыка: осы жоба үшін кодпен синтезделген (src/music.py) — домбыра (Karplus-Strong), қобыз тәрізді әуен, ішекті пад. Үшінші тараптың құқығы жоқ.","",
"## Тұлғалар: туған жері, координаттар, фотосуреттер",""]
def ref(k):
    m=M.get(k); 
    if not m: return None
    return f"[{m['file']}]({m['page']}) — автор: {m['author'] or '—'}; лицензия: **{m['license'] or 'көрсетілмеген'}** {m.get('licenseUrl','')}"
for p in P:
    n=f"{p['n']:02d}"
    L.append(f"### {n}. {p['name']}")
    L.append(f"- Туған жері: {p['birthplace']} (дәлдік: {p['precision']}; координат: {p['lat']}, {p['lon']})" if p['lon'] else f"- Туған жері: {p['birthplace']} (тек облыс деңгейінде көрсетілді; нақты нүкте расталмаған)")
    for k in sorted(x for x in M if x.startswith(n+'_')):
        L.append(f"- Фото `{k}`: {ref(k)}")
    if not any(x.startswith(n+'_') for x in M): L.append("- Фото: ашық лицензиялы шынайы фото табылмады — экранда тек ақпараттық графика (ойдан фото жасалмады).")
    L.append("")
L.append("## Кіріспе және рәміздер")
for k in sorted(x for x in M if not x[:2].isdigit()): L.append(f"- `{k}`: {ref(k)}")
L+=["","## Ескертулер",
"- Деректер ru/kk Уикипедия мақалаларымен салыстырылды. Елдос Сметов: kk Уикипедия — Каменка ауылы, тапсырмада — Луговой ауылы; екеуі де Т. Рысқұлов ауданы, сондықтан экранда аудан деңгейі көрсетілді.",
"- Мұхтар Шаханов: ru Уикипедия — Шилік ауылы, Отырар ауданы; тапсырма бойынша тек Түркістан облысы көрсетілді.",
"- Зейнолла Самашев: Бестерек ауылының координаты расталмағандықтан нүкте облыс деңгейінде (Шығыс Қазақстан облысы) қойылды.",
"- «Fair use / non-free» белгісі бар суреттер Уикипедияның жергілікті файлдары; коммерциялық жариялау алдында құқық иесінен рұқсат алу ұсынылады."]
open('sources.md','w').write('\n'.join(L)+'\n'); print('ok')
