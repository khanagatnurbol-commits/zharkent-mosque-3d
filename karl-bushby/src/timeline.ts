// All times are in seconds of the final 90 s video (30 fps).
// Facts and their sources: see ../SOURCES.md

export type Cam = {t: number; lon: number; lat: number; alt: number; tilt?: number; cut?: boolean};
export type KF = [number, number];

// ---------- Camera ----------
export const CAMERA: Cam[] = [
  // Hook: flashbacks (hard cuts)
  {t: 0, lon: -77.6, lat: 8.1, alt: 0.09, tilt: 25, cut: true},
  {t: 3.6, lon: -77.7, lat: 8.15, alt: 0.085, tilt: 25, cut: true},
  {t: 4.2, lon: -77.6, lat: 8.1, alt: 0.075, tilt: 25},
  {t: 4.2, lon: -168.9, lat: 65.95, alt: 0.07, tilt: 28, cut: true},
  {t: 4.8, lon: -168.85, lat: 66.0, alt: 0.06, tilt: 28},
  {t: 4.8, lon: 50.6, lat: 41.6, alt: 0.12, tilt: 28, cut: true},
  {t: 5.4, lon: 50.5, lat: 41.4, alt: 0.1, tilt: 28},
  // spinning globe with full route
  {t: 6.0, lon: 150, lat: 30, alt: 2.7, tilt: 0, cut: true},
  {t: 8.6, lon: -20, lat: 25, alt: 2.5, tilt: 0},
  {t: 11.2, lon: -68, lat: -38, alt: 1.6, tilt: 0},
  // Start: Punta Arenas
  {t: 13.0, lon: -71.2, lat: -52.0, alt: 0.32, tilt: 22},
  {t: 19.0, lon: -70.8, lat: -50.5, alt: 0.4, tilt: 22},
  {t: 24.9, lon: -70.2, lat: -35.0, alt: 0.9, tilt: 12},
  // Desert & jungle
  {t: 27.0, lon: -75.0, lat: -8.0, alt: 0.95, tilt: 12},
  {t: 28.7, lon: -77.6, lat: 7.6, alt: 0.15, tilt: 26},
  {t: 31.4, lon: -78.6, lat: 8.3, alt: 0.18, tilt: 26},
  {t: 33.2, lon: -92, lat: 22, alt: 1.25, tilt: 6},
  // Americas -> Alaska
  {t: 34.6, lon: -118, lat: 46, alt: 1.4, tilt: 6},
  {t: 35.9, lon: -161.5, lat: 63.6, alt: 0.24, tilt: 22},
  {t: 37.9, lon: -163.5, lat: 64.4, alt: 0.24, tilt: 22},
  // Bering Strait
  {t: 39.3, lon: -168.95, lat: 65.75, alt: 0.12, tilt: 30},
  {t: 44.2, lon: -169.2, lat: 66.0, alt: 0.12, tilt: 30},
  {t: 45.6, lon: -170.6, lat: 65.9, alt: 0.2, tilt: 26},
  // Russia, years of barriers
  {t: 47.8, lon: -175, lat: 65.5, alt: 0.4, tilt: 18},
  {t: 52.8, lon: -228, lat: 60, alt: 1.15, tilt: 8},
  // Asia & Kazakhstan
  {t: 54.2, lon: 100, lat: 46, alt: 0.95, tilt: 8},
  {t: 55.6, lon: 69, lat: 46, alt: 0.62, tilt: 10},
  {t: 57.6, lon: 60, lat: 42.5, alt: 0.62, tilt: 12},
  {t: 59.2, lon: 50.8, lat: 41.2, alt: 0.24, tilt: 24},
  {t: 63.0, lon: 50.0, lat: 40.6, alt: 0.24, tilt: 24},
  // Europe
  {t: 64.5, lon: 29.03, lat: 40.92, alt: 0.016, tilt: 30},
  {t: 65.7, lon: 29.04, lat: 40.95, alt: 0.02, tilt: 30},
  {t: 66.6, lon: 10, lat: 46, alt: 0.8, tilt: 10},
  {t: 67.4, lon: 1.55, lat: 50.82, alt: 0.035, tilt: 30},
  {t: 68.4, lon: 1.5, lat: 50.9, alt: 0.04, tilt: 30},
  {t: 69.6, lon: 0.2, lat: 52.0, alt: 0.2, tilt: 20},
  {t: 70.4, lon: -0.3, lat: 53.6, alt: 0.12, tilt: 24},
  // Finale: full route
  {t: 75.9, lon: -95, lat: 15, alt: 2.7, tilt: 0, cut: true},
  {t: 81.4, lon: 30, lat: 40, alt: 2.7, tilt: 0},
  {t: 90, lon: 80, lat: 35, alt: 3.2, tilt: 0},
];

// ---------- Route progress (geodesic km along approximated route) ----------
export const KM: KF[] = [
  [0, 0], [6.0, 0], [6.01, 34400], [8.8, 34400], [8.81, 0],
  [19.0, 0], [24.9, 2486], [28.4, 7713], [30.0, 7882], [31.0, 8060],
  [33.2, 8060], [35.6, 17911], [36.4, 17991],
  [37.9, 17991], [39.0, 18359], [44.0, 18584],
  [47.8, 18584], [49.0, 19701], [50.4, 19701], [51.6, 21736], [53.0, 22973],
  [53.8, 24089], [55.0, 26274], [56.6, 27786], [57.8, 27786], [59.0, 29174], [62.6, 29495],
  [63.3, 29495], [64.8, 31289], [66.9, 33918], [67.8, 33960], [69.4, 34326],
  [75.9, 34326], [75.91, 34400],
];
// route opacity (hook shows full route briefly)
export const ROUTE_ALPHA: KF[] = [[0, 0], [5.99, 0], [6.3, 1], [8.6, 1], [8.8, 0], [8.81, 0], [9.0, 1]];

// ---------- Year (decimal) ----------
export const YEAR: KF[] = [
  [11.2, 1998.84], [19, 1998.84], [24.9, 1999.5], [28.4, 2000.9], [31.0, 2001.15],
  [33.2, 2001.2], [35.6, 2005.3], [37.9, 2006.0], [39.0, 2006.2], [44.0, 2006.25],
  [47.8, 2006.3], [49.0, 2008.4], [50.4, 2010.9], [51.6, 2013.5], [53.0, 2016.8],
  [53.8, 2017.6], [55.0, 2018.5], [56.6, 2019.5], [57.8, 2024.5], [62.6, 2024.8],
  [64.8, 2025.4], [66.9, 2026.68], [67.8, 2026.76], [69.4, 2026.84],
];

export const TOTAL_KM_CLAIMED = 50000; // "about 50,000 km" (AP, SCMP)

// ---------- Map labels ----------
export type Label = {t0: number; t1: number; text: string; lon: number; lat: number; kind: 'country' | 'city' | 'sea' | 'region'; flag?: string; prio?: number};
export const LABELS: Label[] = [
  {t0: 11.6, t1: 24.9, text: 'ПУНТА-АРЕНАС', lon: -70.91, lat: -53.16, kind: 'city', prio: 3},
  {t0: 12.0, t1: 24.9, text: 'ЧИЛИ', lon: -71.6, lat: -47.0, kind: 'country', flag: 'cl'},
  {t0: 12.0, t1: 26.0, text: 'АРГЕНТИНА', lon: -67.5, lat: -44.0, kind: 'country', flag: 'ar'},
  {t0: 12.0, t1: 24.9, text: 'МАГЕЛЛАН БҰҒАЗЫ', lon: -72.8, lat: -54.3, kind: 'sea'},
  {t0: 20.5, t1: 27.0, text: 'САНТЬЯГО', lon: -70.65, lat: -33.45, kind: 'city'},
  {t0: 24.0, t1: 28.0, text: 'АТАКАМА ШӨЛІ', lon: -69.6, lat: -24.5, kind: 'region', prio: 2},
  {t0: 24.0, t1: 28.0, text: 'АНД ТАУЛАРЫ', lon: -67.0, lat: -19.0, kind: 'region', prio: 2},
  {t0: 24.0, t1: 28.4, text: 'ТЫНЫҚ МҰХИТЫ', lon: -84, lat: -18, kind: 'sea'},
  {t0: 25.0, t1: 28.0, text: 'ПЕРУ', lon: -75.5, lat: -10.5, kind: 'country', flag: 'pe'},
  {t0: 25.5, t1: 28.2, text: 'ЭКВАДОР', lon: -78.4, lat: -1.6, kind: 'country', flag: 'ec'},
  {t0: 26.2, t1: 33.0, text: 'КОЛУМБИЯ', lon: -76.6, lat: 6.6, kind: 'country', flag: 'co'},
  {t0: 28.5, t1: 33.0, text: 'ПАНАМА', lon: -79.2, lat: 8.75, kind: 'country', flag: 'pa'},
  {t0: 29.0, t1: 32.6, text: 'КАРИБ ТЕҢІЗІ', lon: -77.6, lat: 9.6, kind: 'sea'},
  {t0: 33.3, t1: 34.5, text: 'МЕКСИКА', lon: -102, lat: 24, kind: 'country', flag: 'mx', prio: 3},
  {t0: 33.9, t1: 35.2, text: 'АҚШ', lon: -100, lat: 39, kind: 'country', flag: 'us', prio: 3},
  {t0: 34.4, t1: 35.6, text: 'КАНАДА', lon: -118, lat: 56, kind: 'country', flag: 'ca', prio: 3},
  {t0: 35.2, t1: 37.9, text: 'АЛЯСКА (АҚШ)', lon: -158.0, lat: 65.2, kind: 'country', flag: 'us', prio: 3},
  {t0: 35.6, t1: 37.9, text: 'НОРТОН ШЫҒАНАҒЫ', lon: -163.2, lat: 63.2, kind: 'sea'},
  {t0: 35.6, t1: 37.9, text: 'УНАЛАКЛИТ', lon: -160.79, lat: 63.87, kind: 'city'},
  {t0: 38.2, t1: 44.5, text: 'АЛЯСКА (АҚШ)', lon: -166.4, lat: 65.35, kind: 'country', flag: 'us'},
  {t0: 38.2, t1: 47.8, text: 'ЧУКОТКА (РЕСЕЙ)', lon: -172.2, lat: 66.55, kind: 'country', flag: 'ru'},
  {t0: 38.2, t1: 44.5, text: 'БЕРИНГ БҰҒАЗЫ', lon: -169.2, lat: 65.55, kind: 'sea', prio: 2},
  {t0: 38.2, t1: 44.5, text: 'ЧУКОТКА ТЕҢІЗІ', lon: -168.0, lat: 67.2, kind: 'sea'},
  {t0: 43.5, t1: 47.8, text: 'УЭЛЕН', lon: -169.81, lat: 66.16, kind: 'city', prio: 3},
  {t0: 48.0, t1: 50.0, text: 'БИЛИБИНО', lon: 166.44, lat: 68.05, kind: 'city'},
  {t0: 50.4, t1: 53.0, text: 'ЯКУТСК', lon: 129.73, lat: 62.03, kind: 'city'},
  {t0: 49.0, t1: 53.4, text: 'РЕСЕЙ', lon: 140, lat: 66, kind: 'country', flag: 'ru'},
  {t0: 53.2, t1: 54.8, text: 'МОҢҒОЛИЯ', lon: 103, lat: 46.5, kind: 'country', flag: 'mn', prio: 3},
  {t0: 53.4, t1: 54.8, text: 'ГОБИ ШӨЛІ', lon: 104, lat: 43.2, kind: 'region'},
  {t0: 54.2, t1: 55.4, text: 'ҚЫТАЙ', lon: 86, lat: 41, kind: 'country', flag: 'cn', prio: 3},
  {t0: 55.0, t1: 57.6, text: 'АЛМАТЫ', lon: 76.89, lat: 43.24, kind: 'city'},
  {t0: 55.0, t1: 57.6, text: 'ШЫМКЕНТ', lon: 69.6, lat: 42.32, kind: 'city'},
  {t0: 55.6, t1: 58.0, text: 'ӨЗБЕКСТАН', lon: 63.5, lat: 41.6, kind: 'country', flag: 'uz'},
  {t0: 56.2, t1: 58.6, text: 'ҚЫЗЫЛҚҰМ', lon: 63.0, lat: 42.6, kind: 'region'},
  {t0: 56.0, t1: 58.6, text: 'БҰХАРА', lon: 64.42, lat: 39.77, kind: 'city'},
  {t0: 57.0, t1: 59.0, text: '✕ ИРАН: ЖОЛ ЖАБЫҚ', lon: 53.0, lat: 35.6, kind: 'region', prio: 3},
  {t0: 57.0, t1: 59.0, text: '✕ РЕСЕЙ: ЖОЛ ЖАБЫҚ', lon: 47.6, lat: 46.6, kind: 'region', prio: 3},
  {t0: 58.6, t1: 63.3, text: 'КАСПИЙ ТЕҢІЗІ', lon: 50.4, lat: 42.9, kind: 'sea', prio: 3},
  {t0: 58.6, t1: 63.3, text: 'ҚАЗАҚСТАН', lon: 53.4, lat: 43.9, kind: 'country', flag: 'kz', prio: 3},
  {t0: 58.6, t1: 63.3, text: 'АҚТАУ', lon: 51.17, lat: 43.65, kind: 'city'},
  {t0: 60.0, t1: 64.0, text: 'ӘЗЕРБАЙЖАН', lon: 47.9, lat: 40.3, kind: 'country', flag: 'az', prio: 3},
  {t0: 60.0, t1: 63.8, text: 'БАКУ', lon: 49.86, lat: 40.4, kind: 'city'},
  {t0: 60.0, t1: 63.3, text: 'ТҮРІКМЕНСТАН', lon: 55.5, lat: 39.6, kind: 'country'},
  {t0: 63.4, t1: 64.4, text: 'ГРУЗИЯ', lon: 43.8, lat: 42.2, kind: 'country', flag: 'ge'},
  {t0: 63.4, t1: 64.4, text: 'ТҮРКИЯ', lon: 35.0, lat: 39.0, kind: 'country', flag: 'tr'},
  {t0: 64.4, t1: 65.8, text: 'ЫСТАНБҰЛ', lon: 28.97, lat: 41.01, kind: 'city', prio: 3},
  {t0: 64.4, t1: 65.8, text: 'ЕУРОПА', lon: 28.82, lat: 41.2, kind: 'region', prio: 3},
  {t0: 64.4, t1: 65.8, text: 'АЗИЯ', lon: 29.25, lat: 40.92, kind: 'region', prio: 3},
  {t0: 64.4, t1: 65.8, text: 'БОСФОР', lon: 29.07, lat: 41.12, kind: 'sea', prio: 2},
  {t0: 65.8, t1: 66.8, text: 'БОЛГАРИЯ', lon: 25.3, lat: 42.7, kind: 'country', flag: 'bg'},
  {t0: 65.8, t1: 66.8, text: 'РУМЫНИЯ', lon: 25.0, lat: 45.8, kind: 'country', flag: 'ro'},
  {t0: 65.9, t1: 66.9, text: 'ВЕНГРИЯ', lon: 19.4, lat: 47.1, kind: 'country', flag: 'hu'},
  {t0: 66.2, t1: 67.0, text: 'ГЕРМАНИЯ', lon: 10.4, lat: 51.0, kind: 'country', flag: 'de'},
  {t0: 66.9, t1: 69.6, text: 'ФРАНЦИЯ', lon: 2.2, lat: 50.45, kind: 'country', flag: 'fr', prio: 3},
  {t0: 66.9, t1: 70.0, text: 'ҰЛЫБРИТАНИЯ', lon: 0.6, lat: 51.45, kind: 'country', flag: 'gb', prio: 3},
  {t0: 67.0, t1: 69.0, text: 'КАЛЕ', lon: 1.86, lat: 50.95, kind: 'city'},
  {t0: 67.0, t1: 69.8, text: 'ДУВР', lon: 1.31, lat: 51.12, kind: 'city'},
  {t0: 68.6, t1: 70.0, text: 'ЛОНДОН', lon: -0.12, lat: 51.51, kind: 'city'},
  {t0: 68.6, t1: 70.0, text: 'ХАЛЛ', lon: -0.34, lat: 53.74, kind: 'city', prio: 3},
  // finale overview
  {t0: 76.0, t1: 81.4, text: 'ПУНТА-АРЕНАС', lon: -70.91, lat: -53.16, kind: 'city'},
  {t0: 76.0, t1: 90, text: 'ХАЛЛ', lon: -0.34, lat: 53.74, kind: 'city'},
];

// Pins that "pop" when reached
export const PINS: {t: number; lon: number; lat: number}[] = [
  {t: 12.0, lon: -70.91, lat: -53.16}, {t: 30.0, lon: -77.98, lat: 8.5}, {t: 36.3, lon: -162.3, lat: 63.6},
  {t: 44.0, lon: -169.81, lat: 66.16}, {t: 59.0, lon: 51.4, lat: 43.05}, {t: 62.6, lon: 49.86, lat: 40.4},
  {t: 64.8, lon: 28.97, lat: 41.01}, {t: 67.8, lon: 1.31, lat: 51.12}, {t: 69.4, lon: -0.34, lat: 53.74},
];

// ---------- Fact cards anchored to a map point ----------
export type Card = {t0: number; t1: number; head: string; body: string; lon?: number; lat?: number; icon?: string; side?: 'left' | 'right'; y?: number; tag?: string};
export const CARDS: Card[] = [
  {t0: 12.3, t1: 15.6, head: 'ЧИЛИ | 1998', body: '1 қараша · Пунта-Аренас. Сапар осы жерден басталды', lon: -70.91, lat: -53.16, icon: 'flag', side: 'right'},
  {t0: 15.7, t1: 18.7, head: 'БҰРЫНҒЫ ДЕСАНТШЫ', body: 'Британ армиясы, парашют полкі — 11 жыл қызмет', icon: 'medal', side: 'left'},
  {t0: 21.4, t1: 24.8, head: 'ЖАЛҒЫЗ ЕРЕЖЕ', body: 'Моторлы көлікпен жолды қысқартпау. Жоспар — 12 жыл', icon: 'boot', side: 'right'},
  {t0: 28.4, t1: 30.3, head: 'ДАРЬЕН ДЖУНГЛИІ', body: 'Колумбия–Панама: батпақ, қауіпті өзендер, жол жоқ', lon: -77.4, lat: 7.9, icon: 'jungle', side: 'left'},
  {t0: 30.3, t1: 33.0, head: 'ПАНАМА | 2001', body: 'Мететі: визасыз кіргені үшін 18 күн қамауда', lon: -77.98, lat: 8.5, icon: 'bars', side: 'right'},
  {t0: 35.9, t1: 37.9, head: 'АЛЯСКА | НОРТОН ШЫҒАНАҒЫ', body: 'Мұз теңізге ~30 км ығысты — тікұшақ құтқарды', lon: -162.3, lat: 63.6, icon: 'heli', side: 'left'},
  {t0: 39.6, t1: 43.8, head: 'БЕРИНГ БҰҒАЗЫ | 2006', body: 'Карл Бушби мен Димитри Киффер мұз арасындағы суды құрғақ костюммен жүзіп өтті', lon: -168.9, lat: 66.3, icon: 'ice', side: 'right'},
  {t0: 44.1, t1: 47.8, head: 'РЕСЕЙ | 2006', body: 'Уэлен: ресми өткізу пунктінен тыс кіргені үшін ұсталды', lon: -169.81, lat: 66.16, icon: 'bars', side: 'left'},
  {t0: 59.1, t1: 63.1, head: 'КАСПИЙ ТЕҢІЗІ | 2024', body: 'Карл Бушби мен Анджела Максвелл кезең-кезеңімен, қолдау кемесімен жүзді', lon: 50.6, lat: 41.6, icon: 'waves', side: 'right'},
  {t0: 64.6, t1: 66.3, head: 'ТҮРКИЯ | 2025', body: 'Ыстанбұл: Босфор арқылы Азиядан Еуропаға', lon: 29.03, lat: 41.04, icon: 'bridge', side: 'left'},
  {t0: 67.0, t1: 69.8, head: 'ЛА-МАНШ | 2026', body: 'Тоннельмен жаяу өтуге рұқсат болмады. Жүзіп өтіп, 5 қазанда Дуврға шықты', lon: 1.31, lat: 51.12, icon: 'waves', side: 'right'},
];

// ---------- Big stat chips ----------
export type Stat = {t0: number; t1: number; items: {t: number; big: string; small: string}[]};
export const STATS: Stat[] = [
  {t0: 11.6, t1: 24.8, items: [{t: 11.7, big: '1998', small: 'ЖЫЛ'}, {t: 12.6, big: '29', small: 'ЖАС'}, {t: 19.6, big: '$500', small: 'ҚАЛТАСЫНДА'}]},
  {t0: 38.0, t1: 44.0, items: [{t: 38.1, big: '2006', small: 'ЖЫЛ'}, {t: 41.0, big: '14', small: 'КҮН'}, {t: 41.9, big: '≈240', small: 'КМ МҰЗБЕН'}]},
  {t0: 59.4, t1: 63.2, items: [{t: 59.5, big: 'KZ → AZ', small: 'ҚАЗАҚСТАН → ӘЗЕРБАЙЖАН'}, {t: 60.4, big: '288', small: 'КМ'}, {t: 61.3, big: '31', small: 'КҮН'}]},
  {t0: 67.3, t1: 69.8, items: [{t: 67.4, big: '≈34', small: 'КМ · БҰҒАЗ ЕНІ'}]},
];

// Alert banners (center)
export const BANNERS: {t0: number; t1: number; text: string; sub?: string; color: string}[] = [
  {t0: 45.6, t1: 47.8, text: 'ЕКІ АЙҒА ЖУЫҚ ҚАМАУДА', sub: '≈54 күн', color: '#e0453a'},
  {t0: 47.9, t1: 49.3, text: 'ВИЗАЛЫҚ ШЕКТЕУЛЕР', color: '#e0453a'},
  {t0: 49.3, t1: 50.7, text: '2008 · ҚАРЖЫ ДАҒДАРЫСЫ', sub: 'демеушілер кетті, сапар тоқтады', color: '#e0453a'},
  {t0: 56.8, t1: 58.4, text: 'ПАНДЕМИЯ · ЖАБЫҚ ШЕКАРАЛАР', sub: '2019 → 2024', color: '#e0453a'},
];

// Voice paragraphs placement (see tools/subs.py)
export const VOICE_START = [0.5, 11.5, 24.9, 33.2, 37.9, 47.8, 53.0, 63.3, 70.0, 76.0, 81.4, 85.0];
