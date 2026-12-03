export type LL = [number, number];
export const P: Record<string, LL> = {
  almaty: [76.95, 43.24], akmola: [71.43, 51.13], ny: [-74.0, 40.71], tengiz: [53.38, 46.15], atyrau: [51.92, 47.1],
  baikonur: [63.31, 45.96], zhanaozen: [52.8, 43.34], stp: [78.1, 50.1], semey: [80.25, 50.41],
  london: [-0.13, 51.5], moscow: [37.6, 55.75], beijing: [116.4, 39.9], berlin: [13.4, 52.5], washington: [-77.04, 38.9],
  seoul: [126.98, 37.57], geneva: [6.14, 46.2], vienna: [16.37, 48.21], rome: [12.45, 41.9], mecca: [39.83, 21.42],
  jerusalem: [35.21, 31.77], delhi: [77.2, 28.61], ulaanbaatar: [106.9, 47.92], urumqi: [87.6, 43.8], istanbul: [28.97, 41.0],
  tashkent: [69.24, 41.3], omsk: [73.37, 54.98], tehran: [51.39, 35.69], paris: [2.35, 48.86], tokyo: [139.69, 35.69],
};
export type Marker = {p: LL; label: string; side?: 'l' | 'r' | 't' | 'b'; main?: boolean};
export type Arc = {from: LL; to: LL};
export type MapShot = {
  kind: 'map'; view: 'kz' | 'globe'; center?: LL; R?: number; cy?: number;
  markers?: Marker[]; arcs?: Arc[]; regions?: string[]; kzru?: boolean; neutral?: boolean; caption?: string; peace?: boolean;
};
export type PhotoShot = {kind: 'photo'; id: string};
export type GfxShot = {kind: 'chart-pop' | 'fund' | 'plan2030' | 'kurultai' | 'compare' | 'flag'; ids?: string[]; label?: string};
export type Shot = (MapShot | PhotoShot | GfxShot) & {w?: number};
export type Ev = {n: number; date: string; year: number; title: string; shots: Shot[]; somber?: boolean};

const A = P;
export const EVENTS: Ev[] = [
  {n: 1, date: '16.12.1991', year: 1991, title: 'Қазақстан Тәуелсіздігін жариялады', shots: [
    {kind: 'map', view: 'kz', markers: [{p: A.almaty, label: 'Алматы', main: true}], caption: 'Тәуелсіздік туралы Конституциялық заң'},
    {kind: 'photo', id: 'e01'}]},
  {n: 2, date: '02.03.1992', year: 1992, title: 'БҰҰ-ға мүше болды', shots: [
    {kind: 'map', view: 'globe', center: [-5, 50], R: 560, markers: [{p: A.almaty, label: 'Алматы', side: 'l'}, {p: A.ny, label: 'Нью-Йорк', main: true}], arcs: [{from: A.almaty, to: A.ny}]},
    {kind: 'photo', id: 'e02'}]},
  {n: 3, date: '07.05.1992', year: 1992, title: 'Қарулы күштер құрылды', shots: [{kind: 'photo', id: 'e03'}]},
  {n: 4, date: '04.06.1992', year: 1992, title: 'Мемлекеттік рәміздер қабылданды', shots: [{kind: 'photo', id: 'e04'}]},
  {n: 5, date: '29.09.1992', year: 1992, title: 'Дүниежүзі қазақтарының алғашқы құрылтайы', shots: [
    {kind: 'map', view: 'globe', center: [70, 42], R: 640, markers: [{p: A.almaty, label: 'Алматы', main: true}],
     arcs: [A.ulaanbaatar, A.urumqi, A.istanbul, A.tashkent, A.omsk, A.berlin, A.tehran].map((f) => ({from: f, to: A.almaty}))}]},
  {n: 6, date: '28.01.1993', year: 1993, title: 'Алғашқы Конституция қабылданды', shots: [{kind: 'photo', id: 'e06'}]},
  {n: 7, date: '06.04.1993', year: 1993, title: '«Теңізшевройл» құрылды', shots: [
    {kind: 'map', view: 'kz', regions: ['KZ-ATY'], markers: [{p: A.tengiz, label: 'Теңіз кен орны', main: true}, {p: A.atyrau, label: 'Атырау', side: 'l'}]},
    {kind: 'photo', id: 'e07'}]},
  {n: 8, date: '05.11.1993', year: 1993, title: '«Болашақ» бағдарламасы құрылды', shots: [
    {kind: 'map', view: 'globe', center: [45, 45], R: 600, markers: [{p: A.almaty, label: 'Алматы', main: true}],
     arcs: [A.london, A.paris, A.berlin, A.moscow, A.beijing, A.seoul, A.tokyo].map((t) => ({from: A.almaty, to: t}))}]},
  {n: 9, date: '15.11.1993', year: 1993, title: 'Ұлттық валюта – теңге енгізілді', shots: [{kind: 'photo', id: 'e09'}]},
  {n: 10, date: '1995', year: 1995, title: 'Ядролық қарудан толық арылу', shots: [
    {kind: 'map', view: 'kz', peace: true, markers: [{p: A.stp, label: 'Семей сынақ полигоны', main: true, side: 't'}]},
    {kind: 'photo', id: 'e10b'}]},
  {n: 11, date: '30.08.1995', year: 1995, title: 'Жаңа Конституция қабылданды', shots: [{kind: 'photo', id: 'e11'}]},
  {n: 12, date: '1997', year: 1997, title: '«Қазақстан – 2030» стратегиясы', shots: [{kind: 'plan2030'}]},
  {n: 13, date: '10.12.1997', year: 1997, title: 'Елорда Алматыдан Ақмолаға көшірілді', shots: [
    {kind: 'map', view: 'kz', markers: [{p: A.almaty, label: 'Алматы'}, {p: A.akmola, label: 'Ақмола', main: true}], arcs: [{from: A.almaty, to: A.akmola}]}]},
  {n: 14, date: '06.05.1998', year: 1998, title: 'Ақмола атауы Астана болып өзгертілді', shots: [{kind: 'compare', ids: ['e14old', 'e14a']}]},
  {n: 15, date: '2000', year: 2000, title: 'Ұлттық қор құрылды', shots: [{kind: 'fund'}]},
  {n: 16, date: '2003', year: 2003, title: 'Әлемдік және дәстүрлі діндер лидерлерінің I съезі', shots: [
    {kind: 'map', view: 'globe', center: [55, 40], R: 620, markers: [{p: A.akmola, label: 'Астана', main: true}],
     arcs: [A.rome, A.mecca, A.jerusalem, A.moscow, A.delhi, A.beijing, A.istanbul].map((f) => ({from: f, to: A.akmola}))},
    {kind: 'photo', id: 'e16'}]},
  {n: 17, date: '18.01.2005', year: 2005, title: 'Қазақстан–Ресей мемлекеттік шекарасы туралы шарт', shots: [
    {kind: 'map', view: 'kz', kzru: true, caption: 'Қазақстан–Ресей шекарасы'}]},
  {n: 18, date: '2006', year: 2006, title: 'Жаңа Мемлекеттік Әнұран қабылданды', shots: [{kind: 'flag', label: '«МЕНІҢ ҚАЗАҚСТАНЫМ»'}]},
  {n: 19, date: '18.06.2006', year: 2006, title: 'Алғашқы KazSat жерсерігі ұшырылды', shots: [
    {kind: 'map', view: 'kz', markers: [{p: A.baikonur, label: 'Байқоңыр ғарыш айлағы', main: true}]},
    {kind: 'photo', id: 'e19'}]},
  {n: 20, date: '01–02.12.2010', year: 2010, title: 'Астанада ЕҚЫҰ саммиті өтті', shots: [
    {kind: 'map', view: 'globe', center: [45, 50], R: 640, markers: [{p: A.akmola, label: 'Астана', main: true}, {p: A.vienna, label: 'Вена (ЕҚЫҰ)'}], arcs: [{from: A.vienna, to: A.akmola}]},
]},
  {n: 21, date: '30.01–06.02.2011', year: 2011, title: 'VII қысқы Азия ойындары', shots: [
    {kind: 'map', view: 'kz', markers: [{p: A.akmola, label: 'Астана', main: true}, {p: A.almaty, label: 'Алматы', main: true}]},
    {kind: 'photo', id: 'e21'}]},
  {n: 22, date: '16.12.2011', year: 2011, title: 'Жаңаөзен оқиғасы', somber: true, shots: [
    {kind: 'map', view: 'kz', neutral: true, regions: ['KZ-MAN'], markers: [{p: A.zhanaozen, label: 'Жаңаөзен', main: true}]},
    {kind: 'photo', id: 'e22'}]},
  {n: 23, date: '02.09.2015', year: 2015, title: 'Айдын Айымбетов ғарышқа ұшты', shots: [{kind: 'photo', id: 'e23'}]},
  {n: 24, date: '30.11.2015', year: 2015, title: 'Қазақстан ДСҰ-ға мүше болды', shots: [
    {kind: 'map', view: 'globe', center: [40, 42], R: 640, markers: [{p: A.akmola, label: 'Астана', main: true}, {p: A.geneva, label: 'Женева (ДСҰ)'}],
     arcs: [{from: A.geneva, to: A.akmola}, {from: A.akmola, to: A.beijing}, {from: A.akmola, to: A.moscow}, {from: A.akmola, to: A.istanbul}, {from: A.akmola, to: A.delhi}]},
    {kind: 'photo', id: 'e24'}]},
  {n: 25, date: '01.01.2017', year: 2017, title: 'БҰҰ Қауіпсіздік Кеңесіне мүшелік басталды', shots: [{kind: 'photo', id: 'e25'}]},
  {n: 26, date: '10.06.2017', year: 2017, title: 'EXPO-2017 халықаралық көрмесі ашылды', shots: [{kind: 'photo', id: 'e26'}]},
  {n: 27, date: '20.03.2019', year: 2019, title: 'Президенттік билік ауысты', shots: [{kind: 'photo', id: 'e27'}]},
  {n: 28, date: '2020', year: 2020, title: 'Коронавирус пандемиясы', somber: true, shots: [{kind: 'map', view: 'kz', neutral: true, caption: '16.03.2020 – төтенше жағдай режимі'}]},
  {n: 29, date: 'Қаңтар, 2022', year: 2022, title: 'Қаңтар оқиғасы', somber: true, shots: [
    {kind: 'map', view: 'kz', neutral: true, caption: 'Елде төтенше жағдай режимі енгізілді'}]},
  {n: 30, date: '05.06.2022', year: 2022, title: 'Конституциялық референдум өтті', shots: [{kind: 'photo', id: 'e06'}]},
  {n: 31, date: '14.11.2023', year: 2023, title: 'Қазақстан халқы 20 миллионға жетті', shots: [{kind: 'chart-pop'}]},
  {n: 32, date: '2024, көктем', year: 2024, title: 'Ауқымды су тасқыны', somber: true, shots: [
    {kind: 'map', view: 'kz', neutral: true, regions: ['KZ-AKT', 'KZ-ATY', 'KZ-ZAP', 'KZ-KUS', 'KZ-SEV', 'KZ-AKM', 'KZ-VOS', 'KZ-KAR'], caption: 'Төтенше жағдай жарияланған өңірлер'},
    ]},
  {n: 33, date: '08–13.09.2024', year: 2024, title: 'V Дүниежүзілік көшпенділер ойындары', shots: [{kind: 'photo', id: 'e33'}]},
  {n: 34, date: '15.03.2026', year: 2026, title: 'Жаңа Конституция қабылданды', shots: [{kind: 'photo', id: 'e34'}]},
  {n: 35, date: '23.08.2026', year: 2026, title: 'Құрылтайдың алғашқы сайлауы өтті', shots: [{kind: 'photo', id: 'e35b'}, {kind: 'kurultai'}]},
];
export const REGION_KK: Record<string, string> = {
  'KZ-AKT': 'Ақтөбе', 'KZ-ATY': 'Атырау', 'KZ-ZAP': 'Батыс Қазақстан', 'KZ-KUS': 'Қостанай', 'KZ-SEV': 'Солтүстік Қазақстан',
  'KZ-AKM': 'Ақмола', 'KZ-VOS': 'Шығыс Қазақстан', 'KZ-KAR': 'Қарағанды', 'KZ-MAN': 'Маңғыстау',
};
