import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {FPS, clamp, ease, lerp, GOLD, RED, FONT} from './lib';
import {MapView, Marker} from './MapView';
import {Globe, Village3D} from './Three3D';
import {Photo, Card, Caption, Tag, BigYear, Subtitles, Logo, PopChart, img, Grain} from './Parts';

export const TOTAL = 180.0;
const KOS = {lat: 50.9758, lon: 71.3539};
const TAI = {lat: 50.9821, lon: 71.2925};
const NURA = {lat: 50.958, lon: 71.305};

// --- map flight keyframes [time, lat, lon, zoom, tilt, bearing]
const KF: number[][] = [
  [6.0, 47.5, 67.0, 3.6, 0, 0], [7.2, 48.3, 67.8, 4.3, 12, 0], [8.4, 51.5, 70.3, 6.4, 28, 0], [10.0, 51.6, 70.6, 6.9, 30, 0],
  [10.8, 51.13, 71.43, 9.7, 38, 0], [12.4, 51.06, 71.41, 10.6, 42, -5], [14.6, 50.985, 71.36, 12.5, 48, -8],
  [16.2, 50.98, 71.345, 12.7, 50, -10], [18.0, 50.98, 71.325, 12.9, 52, -12], [21.6, 50.976, 71.35, 13.4, 55, -20],
];
const cam = (t: number) => {
  if (t <= KF[0][0]) return KF[0];
  for (let i = 1; i < KF.length; i++) if (t <= KF[i][0]) {
    const a = KF[i - 1], b = KF[i]; const k = ease((t - a[0]) / (b[0] - a[0]));
    // zoom-aware interpolation: interpolate center in mercator weighted
    return a.map((v, j) => lerp(v, b[j], k));
  }
  return KF[KF.length - 1];
};
const fadeIn = (t: number, at: number, d = 0.6) => clamp((t - at) / d);

const MapFlight: React.FC<{t: number}> = ({t}) => {
  const [, lat, lon, zoom, tilt, bearing] = cam(t);
  const markers: Marker[] = [
    {lat: 48.3, lon: 67.0, label: 'ҚАЗАҚСТАН', big: true, color: GOLD, opacity: fadeIn(t, 7.1) * (1 - fadeIn(t, 8.3, 0.4))},
    {lat: 51.9, lon: 69.9, label: 'Ақмола облысы', color: '#7FD8FF', opacity: fadeIn(t, 8.1) * (1 - fadeIn(t, 10.4, 0.4))},
    {lat: 51.16, lon: 71.43, label: 'АСТАНА', big: true, color: '#33C3FF', opacity: fadeIn(t, 10.3) * (1 - fadeIn(t, 13.6, 0.5))},
    {lat: NURA.lat, lon: NURA.lon, label: 'Нұра өзені', color: '#5EC8FF', opacity: fadeIn(t, 13.0) * (1 - fadeIn(t, 17.4, 0.5))},
    {lat: KOS.lat, lon: KOS.lon, label: 'ҚОСШЫ', sub: 'қала, Ақмола облысы', big: true, color: RED, opacity: fadeIn(t, 14.5)},
    {lat: TAI.lat, lon: TAI.lon, label: 'Тайтөбе', sub: '≈ 4 км', color: GOLD, opacity: fadeIn(t, 17.8)},
  ];
  return <MapView lat={lat} lon={lon} zoom={zoom} tilt={tilt} bearing={bearing}
    show={{kz: fadeIn(t, 7.0) * (1 - 0.7 * fadeIn(t, 10.3)), akmola: fadeIn(t, 8.1) * (1 - 0.8 * fadeIn(t, 11.5)), astana: fadeIn(t, 10.3) * (1 - 0.5 * fadeIn(t, 15)), esil: fadeIn(t, 10.3) * (1 - fadeIn(t, 14)), osm: 0.5 * fadeIn(t, 12.0, 1.2)}}
    markers={markers}
    lines={[{pts: [[KOS.lat, KOS.lon], [TAI.lat, TAI.lon]], color: GOLD, width: 6, progress: clamp((t - 17.8) / 0.8), opacity: fadeIn(t, 17.8)}]} />;
};

type Shot = {a: number; b: number; r: (t: number, d: number) => React.ReactNode; fade?: number};
const S = (a: number, b: number, r: Shot['r'], fade = 0.35): Shot => ({a, b, r, fade});
const P = (src: string, o: {archival?: boolean; dir?: number; fit?: 'contain' | 'cover'; focusY?: number; zoom?: number} = {}) => (t: number, d: number) => <Photo src={img(src)} t={t} dur={d} {...o} />;

const SHOTS: Shot[] = [
  // ---------- 1. intro globe + map flight ----------
  S(0, 6.6, (t, d) => <AbsoluteFill><Globe t={t / 6.3} />
    <div style={{position: 'absolute', top: 300, left: 0, right: 90, textAlign: 'center', opacity: clamp(t / 0.6) * (1 - clamp((t - 5) / 0.6))}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 104, color: 'white', textShadow: '0 8px 30px #000', lineHeight: 1}}>ҚОСШЫҒА</div>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 190, color: GOLD, textShadow: '0 8px 30px #000', lineHeight: 1}}>100 ЖЫЛ</div>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 40, color: '#dfe8f5', marginTop: 14}}>тарихтан болашаққа</div></div></AbsoluteFill>, 0.6),
  S(5.6, 21.6, (t) => <AbsoluteFill><MapFlight t={t + 5.6} />
    <Caption text="Спутниктік сурет: Sentinel-2 cloudless 2020 © EOX IT Services (Copernicus Sentinel деректері) · Карта: © OpenStreetMap contributors · Шекаралар: geoBoundaries (CC BY 4.0)" /></AbsoluteFill>, 0.8),
  // ---------- 2. rewind ----------
  ...([
    [21.3, '2026', 'modern_city/courtyard_drone.jpg', 'Қосшы, қазіргі тұрғын үй кешені', false],
    [22.7, '2021', 'modern_city/sunset_drone.jpg', 'Қосшы, дрон түсірілімі', false],
    [24.0, '2009', 'modern_city/tg2017_street.jpg', 'Қосшы көшесі. Фото: Tengrinews, 2017', false],
    [25.2, '1999', 'history/tg2017_soviet_era_houses_kosshy.jpg', 'Қосшыдағы кеңестік үйлер. Фото: Tengrinews, 2017', false],
    [26.4, '1967', 'archive/combine_field.jpg', 'Тың өлкесіндегі егін (мұрағаттық иллюстрация, Қосшы емес)', true],
    [27.5, '1964', 'archive/sovkhoz_harvest_group.jpg', 'Кеңшар еңбеккерлері (мұрағаттық иллюстрация, Қосшы емес)', true],
    [28.6, '1926', 'archive/harvest_horses.jpg', '1920 жж. шаруалар (мұрағаттық иллюстрация, Қосшы емес)', true],
    [29.6, 'XIX ғ.', 'archive/yurt_sheep_gallica.jpg', 'Қазақ ауылы, XIX ғ. соңы. Source: gallica.bnf.fr / BnF', true],
  ] as [number, string, string, string, boolean][]).map(([a, y, src, cap, arch], i, arr) => S(a, i < arr.length - 1 ? arr[i + 1][0] + 0.15 : 32.2, (t, d) => <AbsoluteFill>
    <Photo src={img(src)} t={t} dur={d} archival={arch} dir={i % 2 ? -1 : 1} />
    <AbsoluteFill style={{filter: 'none', background: `rgba(10,10,10,${0.25 * clamp(1 - t / 0.3)})`}} />
    <BigYear t={t} text={y} sub={i === 0 ? 'уақыт кері айналады' : undefined} y={250} /><Tag text="⏪ REWIND" color="rgba(0,0,0,.6)" y={1180} /><Caption text={cap} /></AbsoluteFill>, 0.12)),
  // ---------- 3. Baikop ----------
  S(32.0, 34.9, (t, d) => <AbsoluteFill>{P('archive/horseman_steppe.jpg', {archival: true})(t, d)}<Card t={t - 0.3} title="Сарыарқа даласы" sub="XIX ғ. соңы — XX ғ. басы" /><Caption text="Дала өмірі (мұрағаттық иллюстрация; нақты орны белгісіз)" /></AbsoluteFill>),
  S(34.9, 39.9, (t, d) => <AbsoluteFill>{P('kosshygulov/baimukhamet_portrait_crop.jpg', {archival: true, fit: 'contain', zoom: 1.05})(t, d)}<Card t={t - 0.2} title="Баймұхамбет (Байкөп) Қосшығұлов" sub="1848–1918 · Ақмоланың көпесі" lines={['Ел аузында — «Байкөп»']} y={1010} /><Caption text="Портрет: архивтік фото (жариялым коллажынан кесілді, бет-әлпеті өзгертілмеген). Өмірбаян: e-history.kz" /></AbsoluteFill>),
  S(39.9, 41.8, (t, d) => <AbsoluteFill>{P('history/akmolinsk_dom_gorodskogo_obshchestva_pastvu1149296.jpg', {archival: true})(t, d)}<Card t={t - 0.1} title="1-гильдия көпесі" sub="1906 — 2-гильдия · 1911 — 1-гильдия" /><Caption text="Ақмолинск, «Дом городского общества», XX ғ. басы. Ашықхат: pastvu.com/1149296" /></AbsoluteFill>),
  S(41.8, 43.1, (t, d) => <AbsoluteFill>{P('history/akmolinsk_trade_rows_soviet.jpg', {archival: true, dir: -1})(t, d)}<Card t={t - 0.1} title="Ақмоладағы сауда үйлері" sub="«Ақ жапа» сауда қатарында — 16 дүкен" /><Caption text="Ақмола сауда қатарлары (кеңес кезеңіндегі фото). Дерек: e-history.kz" /></AbsoluteFill>),
  S(43.1, 46.6, (t, d) => <AbsoluteFill>{P('kosshygulov/factory_staff_1915.jpg', {archival: true})(t, d)}<BigYear t={t} text="1895" sub="кәмпит-тоқаш фабрикасы" y={230} /><Caption text="«Директора и служащие конфектно-пряничной фабрики Баймухамета Кощегулова. г. Акмолинскъ. 1915 г.» (мұрағат фотосы)" /></AbsoluteFill>),
  S(46.6, 47.4, (t, d) => <AbsoluteFill>{P('kosshygulov/factory_3d_reconstruction.jpg', {dir: -1})(t, d)}<Tag text="3D РЕКОНСТРУКЦИЯ" color="rgba(30,90,160,.9)" /><Caption text="Ақмола көпестік ғимаратының 3D реконструкциясы (пайдаланушы ұсынған материал)" /></AbsoluteFill>, 0.2),
  S(47.0, 52.3, (t) => <AbsoluteFill><MapView lat={50.93} lon={71.36} zoom={lerp(10.6, 11.0, t / 5)} tilt={45} bearing={-6} show={{osm: 0.55, astana: 0.5}}
    markers={[{lat: KOS.lat, lon: KOS.lon, label: 'Қосшы', color: RED}, {lat: 50.8617, lon: 71.3597, label: 'Қабанбай батыр', color: GOLD}]} />
    <Card t={t - 0.3} title="Байкөптің жазғы жайлауы" sub="қазіргі Қосшы мен Қабанбай батыр ауылы маңы" lines={['Өлкетанушылар дерегі (e-history.kz, 2021)']} y={1000} /></AbsoluteFill>, 0.5),
  // ---------- 4. Shaimerden ----------
  S(52.3, 59.6, (t, d) => <AbsoluteFill>{P('shaymerden/shaymerden_portrait_from_bulla_1907.jpg', {archival: true, focusY: 20})(t, d)}<Card t={t - 1.4} title="Шаймерден Қосшығұлұлы" sub="1874–1932 · Алаш қайраткері" lines={['Көкшетау оязы, Қотыркөл болысы', 'Ақмола облысынан II Мемлекеттік Дума депутаты']} y={960} /><Caption text="Фото: Карл Булла, 1907 (II Дума мұсылман фракциясы, отырғандар — сол жақтан 1-ші). Wikimedia Commons, Public Domain" /></AbsoluteFill>),
  S(59.6, 63.6, (t, d) => <AbsoluteFill>{P('shaymerden/two_portraits_duma.jpg', {archival: true})(t, d)}<BigYear t={t} text="1906" sub="I Мемлекеттік Дума" y={230} /><Card t={t - 1.2} title="Сайланды" sub="бірақ «орыс тілін білмейді» деген сылтаумен тіркелмеді" y={1020} /><Caption text="Коллаж: Таврия сарайы фонындағы портреттер (пайдаланушы ұсынған). Дерек: kk.wikipedia, «Алаш» қозғалысы (2008)" /></AbsoluteFill>),
  S(63.6, 65.4, (t, d) => <AbsoluteFill>{P('shaymerden/commons_Deputats_II_Duma_muslim_fraction.jpg', {archival: true})(t, d)}<BigYear t={t} text="1907" sub="II Мемлекеттік Дума — депутат" y={230} /><Caption text="II Думаның мұсылман фракциясы депутаттары. Фото: К. Булла. Wikimedia Commons (Public Domain)" /></AbsoluteFill>),
  S(65.4, 67.1, (t) => <AbsoluteFill style={{background: '#efe6d2'}}><Grain />
    <div style={{position: 'absolute', top: 360, left: 90, right: 180, border: '6px double #2a2118', padding: 40, transform: `rotate(-2deg) scale(${lerp(1.1, 1, ease(clamp(t / 0.5)))})`}}>
      <div style={{fontFamily: 'PT Serif', fontWeight: 700, fontSize: 150, color: '#2a2118', textAlign: 'center'}}>«СЕРКЕ»</div>
      <div style={{fontFamily: 'PT Serif', fontWeight: 700, fontSize: 40, color: '#2a2118', textAlign: 'center'}}>қазақ газеті · Петербург · 1907</div>
      <div style={{fontFamily: 'PT Serif', fontSize: 30, color: '#4a3d2e', textAlign: 'center', marginTop: 18}}>«Улфат» газетіне қосымша</div></div>
    <Caption text="Графикалық белгі: газеттің түпнұсқа суреті табылмады. Дерек: kk.wikipedia «Шаймерден Қосшығұлұлы»" /></AbsoluteFill>, 0.2),
  S(67.1, 73.4, (t) => <AbsoluteFill style={{background: '#0b0b0d'}}>
    <div style={{position: 'absolute', left: 0, width: 540, top: 280, height: 700, overflow: 'hidden'}}><Img src={img('kosshygulov/baimukhamet_portrait_crop.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.1)'}} /></div>
    <div style={{position: 'absolute', left: 540, width: 540, top: 280, height: 700, overflow: 'hidden'}}><Img src={img('shaymerden/shaymerden_portrait_from_bulla_1907.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 10%', filter: 'grayscale(1) contrast(1.1)'}} /></div>
    <div style={{position: 'absolute', left: 470, top: 540, width: 140, height: 140, borderRadius: 70, background: RED, color: 'white', fontFamily: FONT, fontWeight: 900, fontSize: 90, textAlign: 'center', lineHeight: '140px', transform: `scale(${ease(clamp(t / 0.4))})`}}>?</div>
    <Card t={t - 0.3} warn title="Туыстығы расталмаған" sub="Қала атауының осы әулеттен шыққаны да құжатпен дәлелденбеген" y={1010} /><Grain /></AbsoluteFill>),
  // ---------- 5. Union / name origin ----------
  S(73.4, 81.0, (t, d) => <AbsoluteFill>{P('archive/peasants_crop.jpg', {archival: true})(t, d)}<Tag text="1-НҰСҚА" color="rgba(30,90,160,.9)" /><BigYear t={t - 2.6} text="1921" sub="«Қосшы» одағы" y={300} /><Card t={t - 4.6} title="Кедей шаруалар одағы" sub="Қазақстандағы «Қосшы» одағы" y={1030} /><Caption text="Шаруалар, 1920–30 жж. (мұрағаттық иллюстрация, Қосшы емес)" /></AbsoluteFill>),
  S(81.0, 84.1, (t, d) => <AbsoluteFill>{P('modern_city/tg2020_kosshy_street.jpeg', {fit: 'cover'})(t, d)}<Tag text="2-НҰСҚА" color="rgba(30,90,160,.9)" /><Card t={t - 0.6} title="Дүйсенбай Өміржанов" sub="Қосшы тұрғыны (1986 жылдан)" lines={['«Артельдер бірігіп, қосылғаннан кейін Қосшы атауы шыққан»']} y={960} /><Caption text="Қосшы көшесі. Фото: Тұрар Қазанғапов / Tengrinews.kz, 2020. Дәйексөз: «Аты қандай, заты қандай» (Tengrinews, 25.02.2020)" /></AbsoluteFill>),
  S(84.1, 91.1, (t, d) => <AbsoluteFill>{P('archive/harvest_horses.jpg', {archival: true})(t, d)}<BigYear t={t} text="1926" sub="артельдер қосылып, ұжымшар ашылды" y={230} /><Caption text="Ат күшімен орақ (мұрағаттық иллюстрация, Қосшы емес). Дерек: Tengrinews, 2020 (жергілікті тұрғынның айтуы)" /></AbsoluteFill>),
  S(91.1, 94.8, (t) => <AbsoluteFill><Village3D p={0} cam={lerp(0.2, 0.75, t / 3.7)} showLRT={false} /><Tag text="ТАРИХИ РЕКОНСТРУКЦИЯ · 1926" color="rgba(30,90,160,.9)" /><Card t={t - 0.6} title="Бір көше · ~25 үй" sub="Алғашқы ауыл (жергілікті тұрғын айтуы бойынша)" y={1030} /></AbsoluteFill>),
  // ---------- 6. timeline ----------
  S(94.8, 98.7, (t, d) => <AbsoluteFill>{P('archive/sovkhoz_harvest_group.jpg', {archival: true})(t, d)}<BigYear t={t} text="1964" sub="Қосшы кеңшары" y={230} /><Caption text="Кеңшар еңбеккерлері (мұрағаттық иллюстрация, Қосшы емес). Дерек: Tengrinews, 2020" /></AbsoluteFill>),
  S(98.7, 102.0, (t, d) => <AbsoluteFill>{P('archive/combine_field.jpg', {archival: true, dir: -1})(t, d)}<BigYear t={t} text="1967" sub="ауыл шаруашылығы техникумы" y={230} /><Card t={t - 1.2} title="1967–1991" sub="кеңшар-техникум" y={1060} /><Caption text="Комбайн, тың өлкесі (мұрағаттық иллюстрация, Қосшы емес)" /></AbsoluteFill>),
  S(102.0, 113.1, (t) => <PopChart t={t} times={[0.2, 4.3, 7.3]} />),
  S(113.1, 115.8, (t, d) => <AbsoluteFill>{P('maps/kosshy_official_boundary_2022.jpg', {zoom: 2.1, focusY: 50})(t, d)}<Card t={t - 0.2} title="Қаланың ресми шекарасы" sub="5 198 га · Үкімет қаулысының қосымшасы" y={1030} /><Caption text="«Границы города Косшы Акмолинской области», ҚР Үкіметі қаулысының жобасына қосымша, 2022" /></AbsoluteFill>),
  S(115.8, 118.1, (t, d) => <AbsoluteFill>{P('modern_city/tg2017_kosshy_sign.jpg', {fit: 'cover'})(t, d)}<BigYear t={t} text="27.07.2021" sub="Президент Жарлығы · қала мәртебесі" y={260} /><Caption text="Фото: Tengrinews.kz, 2017. Жарлық: akorda.kz, 27.07.2021" /></AbsoluteFill>),
  // ---------- 7. modern ----------
  S(118.1, 121.1, (t, d) => <AbsoluteFill>{P('modern_city/sunset_drone.jpg', {fit: 'cover'})(t, d)}<Card t={t - 0.3} title="Бүгінгі Қосшы" sub="Астананың серік қаласы" y={1030} /><Caption text="Қосшы, дрон түсірілімі (пайдаланушы ұсынған кадр)" /></AbsoluteFill>),
  S(121.1, 129.5, (t, d) => <AbsoluteFill>{P('modern_city/courtyard_drone.jpg', {fit: 'cover', zoom: 1.05})(t, d)}<AbsoluteFill style={{background: 'rgba(6,12,22,.55)'}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 300}}>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 34, color: GOLD, opacity: clamp(t / 0.4)}}>РЕСМИ СТАТИСТИКА · 01.10.2026</div>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 150, color: 'white', lineHeight: 1}}>{Math.round(71097 * ease(clamp(t / 1.8))).toLocaleString('ru-RU')}</div>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 36, color: '#dfe8f5'}}>тұрғын (Ұлттық статистика бюросы, QazAtlas арқылы)</div>
      <div style={{marginTop: 60, opacity: clamp((t - 4.2) / 0.5)}}>
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 34, color: GOLD}}>ӘКІМДІКТІҢ БАҒАСЫ</div>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 120, color: 'white', lineHeight: 1}}>≈120 000+</div>
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 32, color: '#dfe8f5'}}>нақты тұрғындар (24.kz, 2026)</div></div></div>
    <Caption text="Фото: Қосшыдағы жаңа тұрғын үй кешені (пайдаланушы ұсынған кадр)" /></AbsoluteFill>),
  S(129.5, 131.8, (t, d) => <AbsoluteFill>{P('modern_city/school.jpg', {fit: 'cover'})(t, d)}<BigYear t={t} text="4" sub="жаңа мектеп (2021 жылдан бері)" y={260} /><Caption text="Қосшыдағы мектеп ғимараты (пайдаланушы ұсынған кадр). Дерек: gov.kz, Ақмола облысы әкімдігі" /></AbsoluteFill>),
  S(131.8, 134.1, (t, d) => <AbsoluteFill>{P('modern_city/tg2017_new_blocks.jpg', {fit: 'cover', dir: -1})(t, d)}<BigYear t={t} text="80+ км" sub="жол салынып, жөнделді" y={260} /><Caption text="Фото: Tengrinews.kz, 2017. Дерек: gov.kz (2022 жылдан бері 80 км-ден астам жол)" /></AbsoluteFill>),
  S(134.1, 136.7, (t, d) => <AbsoluteFill>{P('modern_city/tg2017_mosque_park.jpg', {fit: 'cover'})(t, d)}<Card t={t - 0.2} title="Жаңа мешіт" sub="қала орталығында (gov.kz)" y={1030} /><Caption text="Фото: Қосшыдағы саябақ пен мешіт, Tengrinews.kz, 2017 (жаңа мешіттің суреті емес)" /></AbsoluteFill>),
  // ---------- 8. LRT ----------
  S(136.7, 140.6, (t) => { const pr = clamp((t - 0.6) / 2.6); return <AbsoluteFill><MapView lat={51.035} lon={71.395} zoom={lerp(11.3, 11.8, t / 4)} tilt={46} bearing={-4} show={{astana: 0.45, osm: 0.5}}
    lines={[{pts: [[51.085, 71.408], [51.06, 71.402], [51.04, 71.393], [51.02, 71.384], [50.997, 71.372]], color: GOLD, width: 12, progress: pr}]}
    markers={[{lat: 51.13, lon: 71.43, label: 'Астана', color: '#33C3FF'}, {lat: 51.04, lon: 71.393, label: '403', color: GOLD, opacity: clamp((pr - 0.45) * 5)}, {lat: 51.02, lon: 71.384, label: '402', color: GOLD, opacity: clamp((pr - 0.7) * 5)}, {lat: 50.997, lon: 71.372, label: '401 · Қосшы', color: RED, opacity: clamp((pr - 0.95) * 10)}]} />
    <Tag text="СҰЛБА · ресми 2-кезек схемасы бойынша" color="rgba(0,0,0,.7)" /><Caption text="Бағыт сұлбалық түрде көрсетілген (нақты трасса емес). Негіз: «Схема 2 очереди LRT» (401–403, 8,1 км). Спутник: © EOX / Sentinel-2; © OpenStreetMap" /></AbsoluteFill>; }, 0.5),
  S(140.6, 145.5, (t, d) => <AbsoluteFill>{P('lrt/lrt_phase2_scheme.jpg', {zoom: 1.25, focusY: 50})(t, d)}<Card t={t - 0.5} title="2-кезек: Қосшы тармағы" sub="401–403 · 8,1 км · 3 бекет" y={1040} /><Caption text="«Схема 2 очереди LRT» — ресми таныстырылым слайды (пайдаланушы ұсынған)" /></AbsoluteFill>),
  S(145.5, 149.2, (t, d) => <AbsoluteFill>{P('lrt/lrt_line1_map_train.jpg', {fit: 'cover', focusY: 50})(t, d)}<AbsoluteFill style={{background: 'rgba(6,12,22,.5)'}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 300, fontFamily: FONT}}>
      {[['Құрылыс басталды', '2026 жылы'], ['Тіректер', '~97% орнатылды (қазан, 2026)'], ['Қозғалыс', '2027 жылы (жоспар)']].map(([a, b], i) => <div key={i} style={{marginBottom: 34, opacity: clamp((t - 0.2 - i * 0.9) / 0.4)}}>
        <div style={{fontWeight: 700, fontSize: 36, color: GOLD}}>{a}</div><div style={{fontWeight: 900, fontSize: 58, color: 'white'}}>{b}</div></div>)}</div>
    <Caption text="Фото: Астана LRT 1-кезегі пойызы мен желісі (пайдаланушы ұсынған). Дерек: nur.kz, qumash.kz, zakon.kz (2026). Тармақ әлі пайдалануға берілмеген." /></AbsoluteFill>),
  S(149.2, 153.0, (t) => <AbsoluteFill><Village3D p={1} cam={lerp(-0.35, 0.1, t / 3.8)} showLRT /><Tag text="ЖОБАЛЫҚ ВИЗУАЛИЗАЦИЯ" color={RED} /><Card t={t - 0.4} title="2027" sub="қозғалысты бастау жоспарланған" y={1060} /></AbsoluteFill>),
  // ---------- 9. final transformation ----------
  S(152.9, 163.4, (t) => { const p = ease(clamp((t - 6.4) / 3.4)); return <AbsoluteFill><Village3D p={p} cam={lerp(0.9, 0.3, t / 10.5)} showLRT />
    <Tag text={p < 0.5 ? 'ТАРИХИ РЕКОНСТРУКЦИЯ · 1926' : 'ВИЗУАЛИЗАЦИЯ · 2026'} color={p < 0.5 ? 'rgba(30,90,160,.9)' : RED} />
    <BigYear t={t} text={p < 0.5 ? '1926' : '2026'} y={280} /></AbsoluteFill>; }, 0.6),
  S(163.4, 172.0, (t) => <AbsoluteFill style={{background: '#000'}}>
    <div style={{position: 'absolute', left: 0, top: 0, width: 540, height: 1920, overflow: 'hidden'}}><div style={{position: 'absolute', left: -270}}><Village3D p={0} cam={0.5 + t * 0.02} showLRT={false} /></div></div>
    <div style={{position: 'absolute', left: 540, top: 0, width: 540, height: 1920, overflow: 'hidden'}}><div style={{position: 'absolute', left: -270}}><Village3D p={1} cam={0.5 + t * 0.02} showLRT /></div></div>
    <div style={{position: 'absolute', left: 536, top: 0, width: 8, height: 1920, background: GOLD, boxShadow: `0 0 30px ${GOLD}`}} />
    {[['1926', 'Шағын ауыл · бір көше\n~25 үй · ат арба · мал шаруашылығы', 0], ['2026', 'Заманауи қала · көпқабатты үйлер\nондаған мың тұрғын · LRT жобасы', 540]].map(([y, s, x]) => <div key={y as string} style={{position: 'absolute', left: (x as number) + 30, width: 470, top: 250, textAlign: 'center'}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 110, color: 'white', textShadow: '0 6px 20px #000'}}>{y}</div>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 28, color: GOLD, whiteSpace: 'pre-line', textShadow: '0 3px 10px #000'}}>{s}</div></div>)}
    {t > 5.9 && <div style={{position: 'absolute', left: 90, right: 180, top: 760, textAlign: 'center', opacity: ease(clamp((t - 5.9) / 0.5)), transform: `scale(${lerp(1.4, 1, ease(clamp((t - 5.9) / 0.6)))})`}}>
      <div style={{background: 'rgba(0,0,0,.65)', borderRadius: 30, padding: '30px 10px', border: `4px solid ${GOLD}`}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 80, color: 'white'}}>1926 → 2026</div>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 150, color: GOLD, lineHeight: 1}}>100 ЖЫЛ</div>
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 34, color: 'white', marginTop: 10}}>Бір көшеден тұтас қалаға дейін</div></div></div>}
    <Caption text="Екі жақ та бірдей камера бұрышынан: сол — тарихи реконструкция, оң — визуализация" /></AbsoluteFill>, 0.5),
  // ---------- 10. outro ----------
  S(171.9, TOTAL, (t) => <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #1a2333, #05070b)'}}>
    <Logo big t={t} />
    <div style={{position: 'absolute', left: 0, right: 90, top: 900, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 76, color: 'white', opacity: clamp(t / 0.5)}}>@qanagat_nurbol</div>
    <div style={{position: 'absolute', left: 0, right: 90, top: 1010, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 36, color: GOLD, opacity: clamp((t - 0.4) / 0.5)}}>👍 Лайк · 🔔 Тіркелу · ↗ Бөлісу</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1180, fontFamily: FONT, fontWeight: 500, fontSize: 19, color: 'rgba(255,255,255,.6)', lineHeight: 1.35, opacity: clamp((t - 1) / 0.6)}}>
      Дереккөздер: e-history.kz (Қосшығұловтар әулеті, 2017, 2021); kk.wikipedia «Шаймерден Қосшығұлұлы»; ru.wikipedia «Косшы» (санақтар 1989/1999/2009); Tengrinews.kz (2017, 2020); gov.kz; akorda.kz; 24.kz; QazAtlas/ҰСБ; nur.kz, qumash.kz, zakon.kz (LRT, 2026); Wikimedia Commons (К. Булла, PD); gallica.bnf.fr; pastvu.com; Sentinel-2 cloudless © EOX; © OpenStreetMap contributors; geoBoundaries.</div>
  </AbsoluteFill>, 0.4),
];

// ---------- 0. HOOK (global 0..HOOK) ----------
export const HOOK = 5.4;           // hook voice length (padded)
const CUT_A = 1.94, CUT_B = 5.34;   // removed inner voice span ("Бірақ ... білесіз бе?")
const D = HOOK + CUT_A - CUT_B;     // inner -> global shift after the cut
export const G_TOTAL = 180.0;
const visT = (T: number) => T < HOOK + CUT_A ? (T - HOOK) * (CUT_B / CUT_A) : T - D;
const subT = (T: number) => T < HOOK + CUT_A ? T - HOOK : T - D;

const Hook: React.FC<{t: number}> = ({t}) => {
  const out = clamp((t - (HOOK - 0.5)) / 0.5);
  const half = (x: number, p: number) => <div style={{position: 'absolute', left: x, top: 0, width: 540, height: 1920, overflow: 'hidden'}}><div style={{position: 'absolute', left: -270}}><Village3D p={p} cam={0.62 + t * 0.03} showLRT={p > 0.5} /></div></div>;
  const pop = (at: number) => ease(clamp((t - at) / 0.45));
  return <AbsoluteFill style={{background: '#000', opacity: 1 - out}}>
    {half(0, 0)}{half(540, 1)}
    <div style={{position: 'absolute', left: 536, top: 0, width: 8, height: 1920, background: GOLD, boxShadow: `0 0 30px ${GOLD}`}} />
    {[['1926', 0], ['2026', 540]].map(([y, x]) => <div key={y as string} style={{position: 'absolute', left: (x as number), width: 540, top: 245, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 96, color: 'white', textShadow: '0 6px 20px #000', opacity: pop(0.1)}}>{y}</div>)}
    <div style={{position: 'absolute', left: 90, right: 180, top: 640, textAlign: 'center', opacity: pop(0.0), transform: `scale(${lerp(1.3, 1, pop(0.0))})`}}>
      <div style={{background: 'rgba(0,0,0,.7)', borderRadius: 30, padding: '28px 10px', border: `4px solid ${GOLD}`}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 64, color: 'white'}}>«ҚОСШЫ» АТАУЫ</div>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 150, color: GOLD, lineHeight: 1.05, opacity: pop(1.9), transform: `scale(${lerp(1.5, 1, pop(1.9))})`}}>2 НҰСҚА</div>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 120, color: RED, lineHeight: 1, opacity: pop(3.3), transform: `rotate(${lerp(-25, 0, pop(3.3))}deg)`}}>?</div></div></div>
    <Caption text="Сол — тарихи реконструкция (1926), оң — визуализация (2026)" />
  </AbsoluteFill>;
};

export const Kosshy100: React.FC = () => {
  const fr = useCurrentFrame(); const T = fr / FPS; const t = visT(T);
  const active = T < HOOK ? [] : SHOTS.filter((s) => t >= s.a - 0.001 && t < s.b + (s.fade ?? 0));
  const musicVol = (f: number) => { const tt = f / FPS; return tt < HOOK + 2 ? 0.3 : tt > G_TOTAL - 4.6 ? 0.6 * clamp((G_TOTAL - tt) / 3) : 0.17; };
  return (
    <AbsoluteFill style={{background: 'black'}}>
      {active.map((s, i) => { const lt = t - s.a; const fd = s.fade ?? 0.35; const op = i === 0 ? 1 : clamp(lt / fd);
        return <AbsoluteFill key={s.a + '-' + i} style={{opacity: op}}>{s.r(lt, s.b - s.a)}</AbsoluteFill>; })}
      {T < HOOK && <Hook t={T} />}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.6) 0px, rgba(0,0,0,0) 230px)', pointerEvents: 'none'}} />
      {t < 171.9 && <Logo t={T} />}
      <Subtitles t={subT(T)} />
      <Audio src={staticFile('k100/voice2.mp3')} />
      <Audio src={staticFile('k100/music.mp3')} volume={musicVol} />
    </AbsoluteFill>
  );
};
