// Сату беті, кіру беті, админ панель және сабақ бетіндегі аккаунт жолағы. Екі тілде: html[lang] бойынша.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const B = (kk, ru) => `<span class="kk">${kk}</span><span class="ru">${ru}</span>`;
const digits = p => { let d = String(p || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); if (d.length === 10) d = '7' + d; return d; };

const CSS = `
:root{color-scheme:light dark;--bg:light-dark(#f5f2f0,#100d12);--card:light-dark(#fff,#1b171e);--ink:light-dark(#141016,#f4f0ee);--soft:light-dark(#5b535e,#b4abb3);--line:light-dark(#e7e1de,#2d2630);--tip:light-dark(#fff6c9,#2e2a14);--red:#ff3d2e;--green:#1fae5b}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif}
html[lang=ru] .kk,html:not([lang=ru]) .ru{display:none}
h1,h2,h3{font-family:Rubik,Inter,sans-serif;line-height:1.1;letter-spacing:-.02em;margin:0}p{margin:0}
.top{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--card) 94%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.topb{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px max(4vw,16px);max-width:980px;margin:0 auto}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:inherit;font:800 16px Rubik,sans-serif}
.rec{width:32px;height:32px;border-radius:50%;background:var(--red);display:grid;place-items:center;flex:none}.rec::after{content:"";width:10px;height:10px;border-radius:50%;background:#fff}
.lang{display:flex;border:1.5px solid var(--line);border-radius:14px;padding:3px;gap:2px}.lang button{border:0;background:none;color:var(--ink);font:700 14px Rubik,sans-serif;padding:7px 10px;border-radius:10px;cursor:pointer;min-height:36px}
html:not([lang=ru]) .lang [data-l=kk],html[lang=ru] .lang [data-l=ru]{background:color-mix(in srgb,var(--red) 14%,transparent);color:var(--red)}
.wrap{max-width:980px;margin:0 auto;padding:0 max(4vw,16px) 60px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 24px;border-radius:999px;font:800 17px Rubik,sans-serif;text-decoration:none;border:0;cursor:pointer}
.b1{background:var(--red);color:#fff}.b2{border:1.5px solid var(--line);color:var(--ink);background:var(--card)}.bw{background:var(--green);color:#fff}
.card{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:22px}
input,select{width:100%;font:16px Inter,sans-serif;padding:14px 16px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);min-height:52px}
label{display:block;font-weight:600;font-size:14px;margin:14px 0 6px}
.err{background:color-mix(in srgb,var(--red) 12%,transparent);color:var(--red);border-radius:14px;padding:12px 14px;margin-top:14px;font-weight:600}
.small{font-size:14px;color:var(--soft)}
`;
const HEAD = title => `<!DOCTYPE html><html lang="kk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="robots" content="noindex">
<script>try{if(localStorage.getItem('ls-lang')==='ru')document.documentElement.lang='ru'}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@500;700;800&family=Inter:wght@400;500;600;700&display=swap&subset=cyrillic-ext" rel="stylesheet">
<style>${CSS}</style>`;

const LANGJS = `<script>document.querySelectorAll('.lang button').forEach(b=>b.onclick=()=>{document.documentElement.lang=b.dataset.l;try{localStorage.setItem('ls-lang',b.dataset.l)}catch(e){}if(window.onLang)onLang()})</script>`;
const TOP = right => `<header class="top"><div class="topb"><a class="brand" href="/"><span class="rec"></span>${B('Claude-қа тапсыр', 'Поручи Claude')}</a>
<div style="display:flex;gap:8px;align-items:center"><div class="lang"><button data-l="kk" type="button">Қаз</button><button data-l="ru" type="button">Рус</button></div>${right || ''}</div></div></header>`;

export function landingPage(c, origin = '') {
  const wa = digits(c.wa);
  const msgKk = `Сәлеметсіз бе! «Claude-қа тапсыр» курсына ${c.price} ₸ төледім, чекті жіберіп отырмын. Атым: `;
  const msgRu = `Здравствуйте! Я оплатил(а) курс «Поручи Claude» — ${c.price} ₸, отправляю чек. Меня зовут: `;
  const waL = m => `https://wa.me/${wa}?text=${encodeURIComponent(m)}`;
  const kaspi = c.kaspi ? `<div class="pay"><div><div class="small">${B('Kaspi нөмірі', 'Номер Kaspi')}</div><b id="kn">${esc(c.kaspi)}</b>${c.kaspiName ? `<div class="small">${esc(c.kaspiName)}</div>` : ''}</div>
    <button class="btn b2 cp" type="button" data-t="${esc(c.kaspi)}" style="min-height:44px;padding:0 16px;font-size:15px">${B('Көшіру', 'Копировать')}</button></div>` : '';
  const klink = c.kaspiLink ? `<a class="btn b1" style="width:100%;margin-top:12px" href="${esc(c.kaspiLink)}" target="_blank" rel="noopener">${B('Kaspi арқылы төлеу', 'Оплатить через Kaspi')}</a>` : '';
  const mods = [
    ['01', B('Негіз', 'Основа'), B('Claude, дауыс және алғашқы видео · 7 сабақ', 'Claude, голос и первое видео · 7 уроков')],
    ['02', B('Монтаж', 'Монтаж'), B('Камерамен түсірген видеоны өңдеу · 3 сабақ', 'Обработка видео с камеры · 3 урока')],
    ['03', B('Бизнеске видео', 'Видео для бизнеса'), B('Жарнама, тауар анимациясы және табыс · 3 сабақ', 'Реклама, анимация товара и заработок · 3 урока')],
    ['✦', B('Бонус', 'Бонус'), B('Той мен іс-шараға 10 дайын шақыру стилі', '10 готовых стилей приглашений на тои и мероприятия')],
  ].map(([n, h, p]) => `<div class="mod"><b>${n}</b><div><h3>${h}</h3><p class="small">${p}</p></div></div>`).join('');
  return `${HEAD('Claude-қа тапсыр · онлайн курс')}
<meta name="description" content="Телефоннан Claude арқылы видео жасау, монтаж және өз дауысыңыз: 13 сабақ, қазақша және орысша. Бағасы ${esc(c.price)} ₸.">
<meta property="og:type" content="website"><meta property="og:title" content="Claude-қа тапсыр · онлайн курс">
<meta property="og:description" content="Телефоннан видео жасау, монтаж және өз дауысыңыз · 13 сабақ · ${esc(c.price)} ₸">
<meta property="og:image" content="${origin}/video/s1.jpg"><meta property="og:image:width" content="1280"><meta property="og:image:height" content="720"><meta name="twitter:card" content="summary_large_image">
<style>
.hero{padding:34px 0 10px}.badge{display:inline-block;background:color-mix(in srgb,var(--red) 14%,transparent);color:var(--red);font:700 14px Rubik,sans-serif;padding:6px 14px;border-radius:999px}
.hero h1{font-size:clamp(34px,7vw,56px);margin-top:16px}.hero h1 em{font-style:normal;color:var(--red)}.lead{color:var(--soft);font-size:18px;margin-top:14px;max-width:640px}
.vid{margin-top:24px;border-radius:22px;overflow:hidden;background:#141016;aspect-ratio:16/9}.vid video{width:100%;height:100%;display:block}
h2.sec{font-size:clamp(26px,5vw,34px);margin:40px 0 16px}
.mods{display:grid;gap:12px}@media(min-width:720px){.mods{grid-template-columns:1fr 1fr}}
.mod{display:flex;gap:16px;align-items:flex-start}.mod>b{font:800 22px Rubik,sans-serif;color:var(--red);min-width:34px}.mod{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px}
.price{display:grid;gap:18px}@media(min-width:760px){.price{grid-template-columns:1fr 1.2fr;align-items:start}}
.sum{font:800 clamp(44px,10vw,64px) Rubik,sans-serif;color:var(--red);line-height:1}.sum small{font-size:20px;color:var(--ink)}
.chk{list-style:none;padding:0;margin:16px 0 0;display:grid;gap:8px}.chk li::before{content:"✓ ";color:var(--green);font-weight:800}
.steps{counter-reset:s;display:grid;gap:14px}.st{display:flex;gap:14px}.st::before{counter-increment:s;content:counter(s);flex:none;width:34px;height:34px;border-radius:50%;background:var(--red);color:#fff;display:grid;place-items:center;font:800 16px Rubik,sans-serif}
.pay{display:flex;justify-content:space-between;align-items:center;gap:12px;background:var(--bg);border-radius:16px;padding:12px 14px;margin-top:10px}.pay b{font:800 20px Rubik,sans-serif}
.need{width:100%;border-collapse:collapse;font-size:15px}.need td{padding:12px 8px;border-top:1px solid var(--line);vertical-align:top}.need td:nth-child(2){color:var(--red);font-weight:700;white-space:nowrap}
</style></head><body>
${TOP(`<a class="btn b2" href="/login" style="min-height:42px;padding:0 16px;font-size:15px">${B('Кіру', 'Войти')}</a>`)}
<main class="wrap">
<section class="hero"><span class="badge">${B('Онлайн курс', 'Онлайн-курс')}</span>
<h1>${B('Claude-қа тапсыр: <em>телефоннан</em> видео жасау, монтаж және өз дауысыңыз', 'Поручи Claude: <em>с телефона</em> создание видео, монтаж и ваш собственный голос')}</h1>
<p class="lead">${B('13 сабақ қадам-қадаммен: кіріспе видео, аудио түсіндірме, телефон экрандарының суреттері және көшіруге дайын промпттар. Қазақша және орысша.', '13 уроков шаг за шагом: вступительное видео, аудиообъяснение, схемы экранов телефона и готовые промпты для копирования. На казахском и русском.')}</p>
<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:22px"><a class="btn b1" href="#buy">${B('Курсты сатып алу', 'Купить курс')} · ${esc(c.price)} ₸</a><a class="btn b2" href="/login">${B('Менде логин бар', 'У меня есть логин')}</a></div>
<div class="vid"><video id="tr" controls playsinline preload="metadata" poster="/video/s1.jpg" src="/video/s1.mp4"></video></div>
<p class="small" style="margin-top:8px">${B('1-сабақтың кіріспе видеосы · тегін үзінді', 'Вступительное видео урока 1 · бесплатный фрагмент')}</p>
</section>
<h2 class="sec">${B('Курста не бар', 'Что в курсе')}</h2><div class="mods">${mods}</div>
<h2 class="sec" id="buy">${B('Бағасы және төлем', 'Цена и оплата')}</h2>
<div class="price"><div class="card"><div class="sum">${esc(c.price)} <small>₸</small></div><p class="small" style="margin-top:8px">${B(`${c.days} күнге толық қолжетімділік`, `Полный доступ на ${c.days} дней`)}</p>
<ul class="chk"><li>${B('13 сабақ, 2 тілде', '13 уроков на 2 языках')}</li><li>${B('Дайын скилл файлдары', 'Готовые файлы скиллов')}</li><li>${B('10 шақыру стилі', '10 стилей приглашений')}</li><li>${B('Жеке логин мен пароль', 'Личный логин и пароль')}</li></ul></div>
<div class="card steps">
<div class="st"><div style="flex:1"><h3>${B('Төлем жасаңыз', 'Оплатите')}</h3><p class="small">${B(`${esc(c.price)} ₸ соманы Kaspi арқылы аударыңыз.`, `Переведите ${esc(c.price)} ₸ через Kaspi.`)}</p>${kaspi}${klink}${!c.kaspi && !c.kaspiLink ? `<p class="small" style="margin-top:6px">${B('Төлем деректерін WhatsApp арқылы сұраңыз.', 'Реквизиты для оплаты уточните в WhatsApp.')}</p>` : ''}</div></div>
<div class="st"><div style="flex:1"><h3>${B('Чекті WhatsApp-қа жіберіңіз', 'Отправьте чек в WhatsApp')}</h3><p class="small">${B('Чектің скриншотын және атыңызды жазыңыз.', 'Пришлите скриншот чека и ваше имя.')}</p>
<a class="btn bw kk" style="width:100%;margin-top:10px" href="${waL(msgKk)}" target="_blank" rel="noopener"><span>WhatsApp · ${B('чекті жіберу', 'отправить чек')}</span></a><a class="btn bw ru" style="width:100%;margin-top:10px" href="${waL(msgRu)}" target="_blank" rel="noopener"><span>WhatsApp · ${B('чекті жіберу', 'отправить чек')}</span></a></div></div>
<div class="st"><div style="flex:1"><h3>${B('Логин мен пароль аласыз', 'Получите логин и пароль')}</h3><p class="small">${B('Төлем тексерілген соң WhatsApp-қа жеке логин, пароль және сілтеме келеді.', 'После проверки оплаты в WhatsApp придут личный логин, пароль и ссылка.')}</p></div></div>
</div></div>
<h2 class="sec">${B('Тағы не керек', 'Что ещё нужно')}</h2>
<div class="card" style="padding:6px 16px"><table class="need"><tr><td><b>Claude Pro</b></td><td>≈ 20 $ / ${B('ай', 'мес')}</td><td>${B('Видео жасау, код орындау', 'Создание видео, выполнение кода')}</td></tr>
<tr><td><b>ElevenLabs Starter</b></td><td>≈ 5 $ / ${B('ай', 'мес')}</td><td>${B('Қазақша және орысша дауыс, дауысты клондау', 'Голос на казахском и русском, клонирование голоса')}</td></tr>
<tr><td><b>${B('Телефон', 'Телефон')}</b></td><td>iPhone / Android</td><td>${B('Браузер және Claude қосымшасы', 'Браузер и приложение Claude')}</td></tr></table></div>
<p class="small" style="margin-top:10px">${B('Бағалар шамамен, салықсыз; елге байланысты өзгереді.', 'Цены примерные, без налогов; зависят от страны.')}</p>
<div style="text-align:center;margin-top:30px"><a class="btn bw" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp · +${wa}</a></div>
</main>
${LANGJS}<script>
const tr=document.getElementById('tr');window.onLang=()=>{const ru=document.documentElement.lang==='ru';const s=ru?'/video/ru/s1':'/video/s1';if(!tr.src.endsWith(s+'.mp4')){tr.poster=s+'.jpg';tr.src=s+'.mp4'}};onLang();
document.querySelectorAll('.cp').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.t);b.innerHTML='✓'}catch(e){}});
</script></body></html>`;
}

export function loginPage(c, e) {
  const err = { bad: B('Логин немесе пароль қате.', 'Неверный логин или пароль.'), expired: B('Қолжетімділік мерзімі бітті. Ұзарту үшін WhatsApp-қа жазыңыз.', 'Срок доступа истёк. Чтобы продлить, напишите в WhatsApp.'), many: B('Тым көп әрекет. 15 минуттан кейін қайталаңыз.', 'Слишком много попыток. Повторите через 15 минут.') }[e];
  const wa = digits(c.wa);
  return `${HEAD('Кіру · Claude-қа тапсыр')}</head><body>${TOP()}
<main class="wrap" style="max-width:460px;padding-top:40px"><div class="card">
<h1 style="font-size:32px">${B('Курсқа кіру', 'Вход в курс')}</h1><p class="small" style="margin-top:8px">${B('Логин мен пароль WhatsApp-қа жіберілген.', 'Логин и пароль были отправлены в WhatsApp.')}</p>
${err ? `<div class="err">${err}</div>` : ''}
<form method="post" action="/login"><label for="l">${B('Логин', 'Логин')}</label><input id="l" name="login" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>
<label for="p">${B('Пароль', 'Пароль')}</label><input id="p" name="password" type="password" autocomplete="current-password" autocapitalize="none" required>
<button class="btn b1" style="width:100%;margin-top:20px" type="submit">${B('Кіру', 'Войти')}</button></form>
<p class="small" style="margin-top:16px">${B('Курсты әлі алмадыңыз ба?', 'Ещё не купили курс?')} <a href="/#buy">${B('Сатып алу', 'Купить')}</a> · <a href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a></p>
</div></main>${LANGJS}</body></html>`;
}

export function accountBar(u) {
  const d = new Date(u.exp).toLocaleDateString('ru-RU');
  return `<style>.acc-bar{max-width:980px;margin:10px auto 40px;padding:14px max(4vw,16px);display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:center;font:14px Inter,sans-serif;color:var(--soft)}.acc-bar a{color:var(--red);font-weight:700}html[lang=ru] .acc-kk,html:not([lang=ru]) .acc-ru{display:none}</style>
<div class="acc-bar"><span>👤 ${esc(u.name)} · ${esc(u.login)}</span><span><span class="acc-kk">${d} дейін ашық</span><span class="acc-ru">Доступ до ${d}</span></span><a href="/logout"><span class="acc-kk">Шығу</span><span class="acc-ru">Выйти</span></a></div>`;
}

export function adminPage() {
  return `<!DOCTYPE html><html lang="kk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Админ · Claude-қа тапсыр</title><meta name="robots" content="noindex">
<style>${CSS}</style>
<style>
.wrap{max-width:760px;padding-top:24px}.row{display:flex;gap:10px;flex-wrap:wrap}.row>*{flex:1 1 160px}
.tabs{display:flex;gap:8px;margin-bottom:16px}.tabs button{flex:1;min-height:46px;border-radius:999px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:700 15px Rubik,sans-serif;cursor:pointer}.tabs button.on{background:var(--ink);color:var(--bg)}
.u{border-top:1px solid var(--line);padding:14px 0}.u h3{font-size:17px}.u .meta{font-size:14px;color:var(--soft);margin-top:4px}
.tag{display:inline-block;font:700 12px Rubik,sans-serif;padding:3px 9px;border-radius:999px;margin-left:6px;vertical-align:middle}.ok{background:color-mix(in srgb,var(--green) 16%,transparent);color:var(--green)}.no{background:color-mix(in srgb,var(--red) 14%,transparent);color:var(--red)}
.acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.acts button{min-height:38px;padding:0 12px;border-radius:999px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:600 13px Inter,sans-serif;cursor:pointer}.acts .del{color:var(--red)}
.res{background:var(--tip);border-radius:18px;padding:16px;margin-top:16px;white-space:pre-wrap;font-size:15px}
.hide{display:none!important}.toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 18px;border-radius:999px;font-weight:600;z-index:9}
</style></head><body>
<main class="wrap">
<h1 style="font-size:28px;margin-bottom:16px">Админ панель</h1>

<section id="vSetup" class="card hide"><h2 style="font-size:22px">Алғашқы баптау</h2><p class="small" style="margin-top:6px">Claude берген бір реттік кодты және өзіңіздің жаңа админ пароліңізді жазыңыз (кемінде 8 таңба).</p>
<label>Бір реттік код</label><input id="sCode" autocapitalize="none"><label>Жаңа пароль</label><input id="sP1" type="password" autocomplete="new-password"><label>Парольді қайталаңыз</label><input id="sP2" type="password" autocomplete="new-password">
<button class="btn b1" style="width:100%;margin-top:18px" id="sGo">Сақтау</button><div id="sErr" class="err hide"></div></section>

<section id="vLogin" class="card hide"><label>Админ пароль</label><input id="lP" type="password" autocomplete="current-password"><button class="btn b1" style="width:100%;margin-top:18px" id="lGo">Кіру</button><div id="lErr" class="err hide"></div></section>

<section id="vMain" class="hide">
<div class="tabs"><button data-v="pUsers" class="on">Оқушылар</button><button data-v="pCfg">Баптаулар</button></div>
<div id="pUsers">
<div class="card"><h2 style="font-size:20px">Жаңа оқушы қосу</h2>
<div class="row"><div><label>Аты</label><input id="nName" placeholder="Айгерим"></div><div><label>WhatsApp нөмірі</label><input id="nPhone" inputmode="tel" placeholder="8 707 000 00 00"></div></div>
<div class="row"><div><label>Хат тілі</label><select id="nLang"><option value="kk">Қазақша</option><option value="ru">Русский</option></select></div><div><label>Мерзімі (күн)</label><input id="nDays" inputmode="numeric"></div></div>
<button class="btn b1" style="width:100%;margin-top:18px" id="nGo">Қосу және логин жасау</button>
<div id="nRes" class="hide"><div class="res" id="nMsg"></div><div class="row" style="margin-top:10px"><a class="btn bw" id="nWa" target="_blank" rel="noopener">WhatsApp-қа жіберу</a><button class="btn b2" id="nCopy">Мәтінді көшіру</button></div></div>
</div>
<div class="card" style="margin-top:16px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 style="font-size:20px">Оқушылар <span id="cnt" class="small"></span></h2></div>
<input id="q" placeholder="Іздеу: аты, логин, нөмір" style="margin-top:12px"><div id="list" style="margin-top:8px"></div></div>
</div>
<div id="pCfg" class="hide">
<div class="card"><h2 style="font-size:20px">Сату беті</h2>
<div class="row"><div><label>Бағасы (₸)</label><input id="cPrice"></div><div><label>Мерзімі (күн)</label><input id="cDays" inputmode="numeric"></div></div>
<div class="row"><div><label>Kaspi нөмірі</label><input id="cKaspi" inputmode="tel"></div><div><label>Kaspi аты-жөні</label><input id="cKaspiName"></div></div>
<label>Kaspi төлем сілтемесі (міндетті емес)</label><input id="cKaspiLink" placeholder="https://pay.kaspi.kz/...">
<div class="row"><div><label>WhatsApp нөмірі (чек осыған келеді)</label><input id="cWa" inputmode="tel"></div><div><label>Бір логинге құрылғы саны</label><input id="cMax" inputmode="numeric"></div></div>
<button class="btn b1" style="width:100%;margin-top:18px" id="cGo">Сақтау</button></div>
<div class="card" style="margin-top:16px"><h2 style="font-size:20px">Админ пароль</h2><label>Қазіргі пароль</label><input id="aOld" type="password"><label>Жаңа пароль</label><input id="aNew" type="password" autocomplete="new-password">
<button class="btn b2" style="width:100%;margin-top:18px" id="aGo">Парольді ауыстыру</button></div>
<button class="btn b2" style="width:100%;margin-top:16px" id="out">Админнен шығу</button>
</div>
</section>
</main>
<script>
const $=id=>document.getElementById(id);const DAY=864e5;let CFG={},USERS=[];
const toast=t=>{const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),2200)};
const api=async(p,b)=>{const r=await fetch('/admin/api/'+p,b===undefined?{}:{method:'POST',headers:{'content-type':'application/json','x-admin':'1'},body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));if(r.status===401){show('vLogin');throw j}return Object.assign(j,{_s:r.status})};
const show=v=>['vSetup','vLogin','vMain'].forEach(x=>$(x).classList.toggle('hide',x!==v));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dig=p=>{let d=String(p||'').replace(/\\D/g,'');if(d.length===11&&d[0]==='8')d='7'+d.slice(1);if(d.length===10)d='7'+d;return d};
const fdate=t=>new Date(t).toLocaleDateString('ru-RU');
const msg=(u,pass)=>{const url=location.origin+'/login',d=fdate(u.exp),n=CFG.maxDev;return u.lang==='ru'
 ?\`Здравствуйте, \${u.name}! Оплата получена ✅\\n\\nВход в курс «Поручи Claude»:\\n🔗 \${url}\\n👤 Логин: \${u.login}\\n🔑 Пароль: \${pass}\\n⏳ Доступ до \${d}.\\n\\nНе передавайте логин и пароль другим: с одного логина можно войти только с \${n} устройств.\`
 :\`Сәлеметсіз бе, \${u.name}! Төлеміңіз қабылданды ✅\\n\\n«Claude-қа тапсыр» курсына кіру:\\n🔗 \${url}\\n👤 Логин: \${u.login}\\n🔑 Пароль: \${pass}\\n⏳ \${d} дейін ашық.\\n\\nЛогин мен парольді басқаға бермеңіз: бір логинмен \${n} құрылғыдан ғана кіруге болады.\`};
const waUrl=(phone,t)=>'https://wa.me/'+dig(phone)+'?text='+encodeURIComponent(t);
function showRes(u,pass){const t=msg(u,pass);$('nMsg').textContent=t;$('nWa').href=waUrl(u.phone,t);$('nCopy').onclick=async()=>{try{await navigator.clipboard.writeText(t);toast('Көшірілді')}catch(e){}};$('nRes').classList.remove('hide');$('nRes').scrollIntoView({behavior:'smooth',block:'center'})}
async function load(){CFG=await api('cfg');$('nDays').value=CFG.days;for(const[k,id]of[['price','cPrice'],['days','cDays'],['kaspi','cKaspi'],['kaspiName','cKaspiName'],['kaspiLink','cKaspiLink'],['wa','cWa'],['maxDev','cMax']])$(id).value=CFG[k]??'';USERS=await api('users');draw()}
function draw(){const q=$('q').value.trim().toLowerCase();const now=Date.now();const L=(Array.isArray(USERS)?USERS:[]).filter(u=>!q||[u.name,u.login,u.phone].join(' ').toLowerCase().includes(q));
 $('cnt').textContent='· '+L.length;
 $('list').innerHTML=L.map(u=>{const left=Math.ceil((u.exp-now)/DAY);return \`<div class="u" data-l="\${u.login}"><h3>\${esc(u.name)}<span class="tag \${left>0?'ok':'no'}">\${left>0?left+' күн қалды':'мерзімі өтті'}</span></h3>
 <div class="meta">\${u.login} · \${esc(u.phone||'нөмір жоқ')} · \${fdate(u.exp)} дейін · құрылғы \${u.dev||0}/\${CFG.maxDev} · кіру \${u.logins||0} рет</div>
 <div class="acts"><button data-a="extend">+\${CFG.days} күн</button><button data-a="newpass">Жаңа пароль + WhatsApp</button><button data-a="reset">Құрылғыларды тазалау</button><button data-a="delete" class="del">Өшіру</button></div></div>\`}).join('')||'<p class="small" style="padding:12px 0">Әзірге оқушы жоқ.</p>'}
$('list').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const login=b.closest('.u').dataset.l,a=b.dataset.a,u=USERS.find(x=>x.login===login);
 if(a==='delete'&&!confirm(u.name+' өшірілсін бе? Ол курсқа кіре алмайды.'))return;
 if(a==='newpass'&&!confirm(u.name+' үшін жаңа пароль жасалсын ба? Ескі пароль істемей қалады.'))return;
 const r=await api('users/'+login,{action:a,days:CFG.days});if(r.error){toast('Қате: '+r.error);return}
 if(a==='newpass'){showRes(r,r.pass);$('pUsers').scrollIntoView()}
 toast({extend:'Ұзартылды',reset:'Құрылғылар тазаланды',delete:'Өшірілді',newpass:'Жаңа пароль жасалды'}[a]);USERS=await api('users');draw()};
$('q').oninput=draw;
$('nGo').onclick=async()=>{const b={name:$('nName').value,phone:$('nPhone').value,lang:$('nLang').value,days:$('nDays').value};if(!b.name.trim()){toast('Атын жазыңыз');return}
 $('nGo').disabled=true;try{const r=await api('users',b);if(r.error){toast('Қате: '+r.error);return}showRes(r,r.pass);$('nName').value='';$('nPhone').value='';USERS=await api('users');draw()}finally{$('nGo').disabled=false}};
$('cGo').onclick=async()=>{const r=await api('cfg',{price:$('cPrice').value,days:$('cDays').value,kaspi:$('cKaspi').value,kaspiName:$('cKaspiName').value,kaspiLink:$('cKaspiLink').value,wa:$('cWa').value,maxDev:$('cMax').value});if(!r.error){CFG=r;toast('Сақталды');draw()}};
$('aGo').onclick=async()=>{const r=await api('password',{old:$('aOld').value,password:$('aNew').value});toast(r.ok?'Пароль ауыстырылды':r.error==='short'?'Кемінде 8 таңба':'Қазіргі пароль қате');if(r.ok){$('aOld').value='';$('aNew').value=''}};
$('out').onclick=async()=>{await api('logout',{});show('vLogin')};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));['pUsers','pCfg'].forEach(v=>$(v).classList.toggle('hide',v!==b.dataset.v))});
const err=(id,t)=>{$(id).textContent=t;$(id).classList.remove('hide')};
$('sGo').onclick=async()=>{if($('sP1').value!==$('sP2').value)return err('sErr','Парольдер сәйкес емес');if($('sP1').value.length<8)return err('sErr','Кемінде 8 таңба');
 const r=await api('setup',{code:$('sCode').value,password:$('sP1').value});if(r.ok){show('vMain');load()}else err('sErr',{code:'Код қате',many:'Тым көп әрекет, 15 минут күтіңіз',exists:'Пароль бұрын қойылған, кіріңіз'}[r.error]||'Қате')};
$('lGo').onclick=async()=>{const r=await api('login',{password:$('lP').value});if(r.ok){$('lP').value='';show('vMain');load()}else err('lErr',r.error==='many'?'Тым көп әрекет, 15 минут күтіңіз':'Пароль қате')};
$('lP').onkeydown=e=>{if(e.key==='Enter')$('lGo').click()};
(async()=>{const s=await api('state');if(s.setup)show('vSetup');else if(s.authed){show('vMain');load()}else show('vLogin')})();
</script></body></html>`;
}
