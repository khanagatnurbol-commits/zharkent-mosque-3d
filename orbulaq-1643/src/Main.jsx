import React from 'react';
import {AbsoluteFill, Sequence, OffthreadVideo, Audio, Img, staticFile, useCurrentFrame, interpolate, Easing} from 'remotion';
import captions from '../../public/orb/audio/captions.json';
import {F, FPS, GOLD, GOLD2, RED, BLUE, SANS, SERIF, shadow, useT, fadeIn, fadeOut, win, CountUp, BigStat, Title, Chip, NameCard, Badge, Logo, FilmLook, Dust, Rays, Smoke, Captions, ZONE} from './ui';
import {META, MapView, Region, City, Arrow, GeoOutline, Globe, MapNote} from './maps';
import {BRAND} from './brand';
import {SHOTS} from './shots';

export const DURATION = 143.5;
export const PHOTO = {sherdor: 'orb/photos/registan.jpg'};

// first word start (absolute seconds) matching re, at/after time `after`
const wt = (re, after = 0) => {
  const w = captions.find((x) => x.start >= after - 0.01 && re.test(x.text));
  return w ? w.start : after;
};

// Scene wrapper: absolute [a, b] seconds with crossfade
const Scene = ({a, b, fade = 0.35, children, fadeOutToo = true}) => (
  <Sequence from={F(a - fade)} durationInFrames={F(b - a + fade * 2)} layout="none">
    <SceneFade len={b - a + fade * 2} fade={fade} fadeOutToo={fadeOutToo}>{children}</SceneFade>
  </Sequence>
);
const SceneFade = ({len, fade, children, fadeOutToo}) => {
  const t = useT();
  const o = Math.min(interpolate(t, [0, fade * 2], [0, 1], {extrapolateRight: 'clamp'}), fadeOutToo ? interpolate(t, [len - fade * 2, len], [1, 0], {extrapolateLeft: 'clamp'}) : 1);
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};
// Inside a Scene, time 0 == a - fade. Helper to convert absolute → local.
const L = (a, fade = 0.35) => (abs) => abs - (a - fade);

const Shot = ({id, rate = 1, style}) => (
  <AbsoluteFill style={style}>
    <OffthreadVideo src={staticFile(`orb/shots/${id}.mp4`)} muted playbackRate={rate} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
  </AbsoluteFill>
);

const KZ = [[56, 50], [62, 52.5], [70, 53.5], [77, 52], [81, 49.5], [80.5, 46.5], [77.5, 44.3], [72, 42.6], [68.5, 42.3], [64, 44], [58, 45.5]];
const DZ = [[81, 49.5], [86, 49.8], [91, 47.5], [93, 45], [89, 43], [84, 42.8], [80, 43.3], [77.8, 44.4], [80.5, 46.5]];
const BU = [[59, 42], [63.5, 42.6], [67, 42], [69.5, 41.2], [70.5, 39.5], [68.5, 37.2], [64, 37.5], [60, 38.5]];

// ---------- 1. HOOK ----------
const Hook = () => {
  const l = L(0, 0);
  return (
    <AbsoluteFill>
      <Shot id="dawn" />
      <Rays x={880} y={760} color="255,190,130" strength={0.4} />
      <Dust count={70} seed="hook" />
      <BigStat at={l(0.15)} until={l(6.9)} top={360} sub="САРБАЗ" color={GOLD} size={170}>600</BigStat>
      <BigStat at={l(wt(/^елу$/))} until={l(6.9)} top={600} sub="ЖАУЫНГЕР" color="#fff" size={150}>
        <CountUp to={50000} at={l(wt(/^елу$/))} dur={1.2} />
      </BigStat>
      <BigStat at={l(3.64)} until={l(6.9)} top={830} sub="ЖЫЛ" color={GOLD2} size={120}>1643</BigStat>
    </AbsoluteFill>
  );
};

// ---------- 2. HISTORICAL MAP ----------
const History = ({a, b}) => {
  const l = L(a);
  const t1635 = wt(/^1635$/, a), t1643 = wt(/^1643$/, a), tErd = wt(/Ердене/, a), t50 = wt(/^елу$/, 20);
  return (
    <AbsoluteFill>
      <MapView m={META.ca} from={{lat: 43.6, lon: 73.8, s: 1.15}} to={{lat: 43.2, lon: 74.6, s: 1.22}} dur={b - a + 0.7} grade="hist">
        {({p, s}) => (<>
          <Region p={p} s={s} pts={KZ} color={BLUE} at={l(a + 1.0)} label="ҚАЗАҚ ХАНДЫҒЫ" labelAt={p(46.6, 72.5)} />
          <Region p={p} s={s} pts={BU} color="#7ED37E" at={l(a + 1.6)} label="БҰХАРА ХАНДЫҒЫ" labelAt={p(40.9, 68.0)} size={24} />
          <Region p={p} s={s} pts={DZ} color={RED} at={l(t1635 + 0.4)} label={"ЖОҢҒАР\nХАНДЫҒЫ"} labelAt={p(47.0, 82.4)} size={26} />
          <City p={p} s={s} lat={43.30} lon={68.27} name="Түркістан" at={l(a + 2.2)} />
          <City p={p} s={s} lat={39.65} lon={66.96} name="Самарқанд" at={l(a + 2.5)} />
                    <City p={p} s={s} lat={44.9} lon={78.6} name="ЖЕТІСУ" at={l(a + 3.1)} color={GOLD} size={30} anchor="end" />
          <Arrow p={p} s={s} pts={[[45.8, 86.5], [45.6, 82.5], [44.75, 79.3]]} color={RED} at={l(t1643 + 0.8)} dur={2.2} width={9} />
        </>)}
      </MapView>
      <TimelineBar l={l} items={[{label: 'XVII ҒАСЫР', at: a + 0.3, x: 0}, {label: '1635', sub: 'Жоңғар хандығы құрылды', at: t1635, x: 0.45}, {label: '1643', sub: 'Жоңғар жорығы', at: t1643, x: 0.9}]} />
      <NameCard at={l(tErd + 0.2)} until={l(t50 - 0.2)} name="ЕРДЕНЕ БАТЫР ҚОНТАЙШЫ" role="Жоңғар хандығының билеушісі (1635–1653)" />
      <BigStat at={l(t50)} until={l(b + 0.3)} top={560} sub="ЖАУЫНГЕР · ЖОҢҒАР ӘСКЕРІ" color="#fff" size={130}>
        <CountUp to={50000} at={l(t50)} dur={1.6} />
      </BigStat>
      <MapNote at={l(t50 + 0.6)} until={l(b + 0.3)} top={1070} text="Сан — тарихи еңбектерде келтірілетін мәлімет · Шекаралар шартты" />
      <MapNote at={l(a + 1)} until={l(tErd - 0.1)} top={1200} text="Шекаралар шартты түрде белгіленген" />
    </AbsoluteFill>
  );
};

const TimelineBar = ({l, items}) => {
  const t = useT();
  const o = fadeIn(t, l(items[0].at));
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 330, height: 120, opacity: o}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 46, height: 3, background: 'rgba(255,255,255,.35)'}} />
      {items.map((it, i) => {
        const k = fadeIn(t, l(it.at));
        return (
          <div key={i} style={{position: 'absolute', left: `${it.x * 100}%`, top: 0, transform: `translateX(${it.x === 0 ? 0 : it.x > 0.8 ? -100 : -50}%)`, opacity: k, textAlign: it.x === 0 ? 'left' : it.x > 0.8 ? 'right' : 'center'}}>
            <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 36, color: GOLD, textShadow: shadow}}>{it.label}</div>
            <div style={{width: 16, height: 16, borderRadius: 8, background: GOLD, margin: it.x === 0 ? '2px 0' : it.x > 0.8 ? '2px 0 2px auto' : '2px auto', boxShadow: `0 0 12px ${GOLD}`}} />
            {it.sub && <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 22, color: '#fff', textShadow: shadow, whiteSpace: 'nowrap'}}>{it.sub}</div>}
          </div>
        );
      })}
    </div>
  );
};

// ---------- 3. NUMBERS ----------
const Numbers = ({a, b}) => {
  const l = L(a);
  const t = useT();
  const tJ = wt(/Жәңгір/, a), t83 = wt(/^сексен$/, a);
  const cols = 25, rows = 20, cell = 26, gap = 4;
  const sweep = interpolate(t, [l(tJ + 2.4), l(tJ + 4.4)], [0, 500], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <Shot id="dawn" rate={0.85} style={{filter: 'blur(10px) brightness(.35) saturate(.7)', transform: 'scale(1.1)'}} />
      <div style={{position: 'absolute', top: 330, left: 90, right: 90, opacity: fadeIn(t, l(tJ))}}>
        <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 34, color: GOLD}}>ЖӘҢГІР ХАН — 600 САРБАЗ</div>
        <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 34, color: RED, opacity: fadeIn(t, l(tJ + 2.4))}}>БАТЫР ҚОНТАЙШЫ — 50 000 ЖАУЫНГЕР</div>
      </div>
      <div style={{position: 'absolute', top: 440, left: (1080 - cols * (cell + gap)) / 2, width: cols * (cell + gap), display: 'flex', flexWrap: 'wrap', gap}}>
        {Array.from({length: cols * rows}).map((_, i) => {
          const isK = i < 6;
          const on = isK ? fadeIn(t, l(tJ + 0.3 + i * 0.12), 0.3) : (i < sweep ? 1 : 0);
          return <div key={i} style={{width: cell, height: cell, borderRadius: 4, background: isK ? GOLD : RED, opacity: isK ? on : on * 0.85, boxShadow: isK ? `0 0 14px ${GOLD}` : 'none'}} />;
        })}
      </div>
      <div style={{position: 'absolute', top: 440 + rows * (cell + gap) + 14, left: 90, right: 90, fontFamily: SANS, fontWeight: 600, fontSize: 22, color: 'rgba(255,255,255,.8)', opacity: fadeIn(t, l(tJ + 0.5))}}>
        1 шаршы = 100 жауынгер · сандар — тарихи жазбалардағы мәліметтер
      </div>
      <div style={{position: 'absolute', top: 560, left: 0, right: 0, textAlign: 'center', opacity: fadeIn(t, l(t83), 0.4)}}>
        <div style={{display: 'inline-block', padding: '26px 50px', background: 'rgba(0,0,0,.72)', borderRadius: 24, border: `3px solid ${GOLD}`}}>
          <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 150, color: GOLD2, lineHeight: 1}}><CountUp to={83.3} dec={1} at={l(t83)} dur={1.3} /></div>
          <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 46, letterSpacing: 8, color: '#fff'}}>ЕСЕ АЙЫРМАШЫЛЫҚ</div>
        </div>
      </div>
      <NameCard at={l(tJ)} until={l(t83 - 0.2)} name="САЛҚАМ ЖӘҢГІР ХАН" role="Қазақ ханы (1643–1652)" />
    </AbsoluteFill>
  );
};

// ---------- 4. GEOGRAPHY ----------
const Geo = ({a, b}) => {
  const g1 = a + 2.3, g2 = g1 + 1.7, g3 = g2 + 1.8; // globe | KZ | Zhetysu | 3D
  const l = L(a);
  const t = useT();
  const tB = wt(/^биік$/, a), tT = wt(/^тар$/, a), tS = wt(/^терең$/, a), tQ = wt(/қойтастар/, a);
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(g1 - a + 0.8)} layout="none">
        <AbsoluteFill style={{opacity: fadeOut(t, l(g1), 0.6)}}><Shot id="globe" /></AbsoluteFill>
      </Sequence>
      <Sequence from={F(l(g1) - 0.2)} durationInFrames={F(g2 - g1 + 1.2)} layout="none">
        <AbsoluteFill style={{opacity: Math.min(fadeIn(t, l(g1) - 0.2, 0.5), fadeOut(t, l(g2) + 0.2, 0.6))}}>
          <MapView m={META.ca} from={{lat: 47.5, lon: 68, s: 0.52}} to={{lat: 45.5, lon: 75, s: 0.8}} dur={g2 - g1 + 1.2}>
            {({p, s}) => (<>
              <GeoOutline p={p} s={s} url="orb/geo/kaz.json" at={0} />
              <text x={p(48.3, 67)[0]} y={p(48.3, 67)[1]} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={60 / s} fill="#fff" stroke="rgba(0,0,0,.6)" strokeWidth={6 / s} paintOrder="stroke" letterSpacing={6 / s}>ҚАЗАҚСТАН</text>
            </>)}
          </MapView>
        </AbsoluteFill>
      </Sequence>
      <Sequence from={F(l(g2))} durationInFrames={F(g3 - g2 + 1.2)} layout="none">
        <AbsoluteFill style={{opacity: Math.min(fadeIn(t, l(g2), 0.5), fadeOut(t, l(g3) + 0.1, 0.7))}}>
          <MapView m={META.zh} from={{lat: 44.95, lon: 79.3, s: 0.55}} to={{lat: 44.64, lon: 79.04, s: 2.4}} dur={g3 - g2 + 1.2}>
            {({p, s}) => (<>
              <City p={p} s={s} lat={45.5} lon={79.9} name="ЖЕТІСУ АЛАТАУЫ" at={0.1} color="#fff" size={30} />
              <City p={p} s={s} lat={44.17} lon={80.0} name="Жаркент · Панфилов ауданы" at={0.3} size={26} anchor="end" />
              <City p={p} s={s} lat={44.64} lon={79.04} name="БЕЛЖАЙЛАУ" at={0.5} color={GOLD} size={32} pulse anchor="end" />
            </>)}
          </MapView>
          <Chip at={0.2} top={330} size={30}>ЖЕТІСУ ОБЛЫСЫ → ПАНФИЛОВ АУДАНЫ → БЕЛЖАЙЛАУ</Chip>
        </AbsoluteFill>
      </Sequence>
      <Sequence from={F(l(g3) - 0.4)} layout="none">
        <AbsoluteFill style={{opacity: fadeIn(t, l(g3) - 0.4, 0.8)}}>
          <Shot id="descend" />
          <Dust count={30} seed="geo" opacity={0.5} />
        </AbsoluteFill>
      </Sequence>
      <Badge at={l(g3 + 0.2)} text="НАҚТЫ ЖЕР БЕДЕРІ" sub="Белжайлау · SRTM биіктік деректері + Sentinel-2 спутник суреті" />
      <Chip at={l(tB)} top={470} left={90} size={32}>▲ БИІК ТАУЛАР</Chip>
      <Chip at={l(tT)} top={550} left={90} size={32}>⟋ ТАР ШАТҚАЛДАР</Chip>
      <Chip at={l(tS)} top={630} left={90} size={32}>▼ ТЕРЕҢ САЙЛАР</Chip>
      <Chip at={l(tQ)} top={710} left={90} size={32}>● ТАБИҒИ ҚОЙТАСТАР</Chip>
      <MapNote at={l(g1 + 0.2)} until={l(b + 0.3)} top={1200} text="⚠ Шайқастың нақты орны — ғылыми пікірталас тақырыбы" />
    </AbsoluteFill>
  );
};

// ---------- 5. DEFENCE ----------
const Defence = ({a, b}) => {
  const l = L(a);
  const t = useT();
  const tDoc = wt(/^Сол$/, a), tLater = wt(/^Кейінгі$/, a), tBut = wt(/^Алайда$/, a);
  const tTac = wt(/^Жәңгір$/, 67), tK = wt(/қолбасшылық/, 67), tJ = wt(/^жер$/, 67), tU = wt(/ұйымдасқан/, 67);
  const s2 = 57.32, s3 = 67.48;
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(s2 - a + 0.8)} layout="none"><Shot id="gorge" /></Sequence>
      <Sequence from={F(l(s2) - 0.4)} durationInFrames={F(s3 - s2 + 0.8)} layout="none">
        <AbsoluteFill style={{opacity: fadeIn(t, l(s2) - 0.4, 0.8)}}><Shot id="gorge2" /></AbsoluteFill>
      </Sequence>
      <Sequence from={F(l(s3) - 0.4)} layout="none">
        <AbsoluteFill style={{opacity: fadeIn(t, l(s3) - 0.4, 0.8)}}><Shot id="tactic" /></AbsoluteFill>
      </Sequence>
      <Dust count={45} seed="def" opacity={0.55} />
      <Badge text="ТАРИХИ РЕКОНСТРУКЦИЯ" sub="Нақты жер бедері · ор сызығы мен бағыттар шартты" at={l(a + 0.2)} />
      <Title at={l(a + 0.4)} until={l(tDoc - 0.1)} top={470} size={84} text="ҚОРҒАНЫС" />
      {/* 1644 document quote */}
      <div style={{position: 'absolute', top: 420, left: 80, right: 80, opacity: win(t, l(tDoc), l(tLater - 0.1))}}>
        <div style={{background: 'rgba(28,22,14,.78)', border: '2px solid rgba(242,193,78,.6)', borderRadius: 18, padding: '26px 30px'}}>
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: 4, color: GOLD}}>1644 Ж. ҚҰЖАТТАН</div>
          <div style={{fontFamily: '"PT Serif", serif', fontStyle: 'italic', fontSize: 31, color: '#f3e6c8', marginTop: 10, lineHeight: 1.3}}>«И Янгир де, покопав шанцы меж каменей, и в те шанцы посадил 300 человек с вогненым боем…»</div>
          <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 25, color: '#fff', marginTop: 12, lineHeight: 1.3}}>Жәңгір тастар арасынан ор қазып, оған отты қарулы 300 сарбазды орналастырған.</div>
        </div>
      </div>
      <BigStat at={l(tLater)} until={l(tBut + 2.2)} top={430} sub="ОР-БЕКІНІС ҰЗЫНДЫҒЫ?" color={GOLD2} size={130}>2,5–3 км</BigStat>
      <Chip at={l(tLater + 1.2)} until={l(s3)} top={720}>Кейінгі сипаттама · археологиялық тұрғыдан расталмаған</Chip>
      <Chip at={l(tBut)} until={l(s3)} top={810} border="rgba(224,83,63,.7)">Нақты өлшемдері қосымша ғылыми зерттеуді қажет етеді</Chip>
      <Chip at={l(tK)} top={430} left={90} size={34}>⚔ ҚОЛБАСШЫЛЫҚ ШЕБЕРЛІК</Chip>
      <Chip at={l(tJ)} top={515} left={90} size={34}>⛰ ТАБИҒИ ЖЕР БЕДЕРІ</Chip>
      <Chip at={l(tU)} top={600} left={90} size={34}>🛡 ҰЙЫМДАСҚАН ҚАРСЫЛЫҚ</Chip>
      <div style={{position: 'absolute', top: 1050, left: 90, right: 200, display: 'flex', gap: 22, flexWrap: 'wrap', opacity: win(t, l(tTac + 0.5), l(b + 0.3)), fontFamily: SANS, fontWeight: 700, fontSize: 22, color: '#fff', textShadow: shadow}}>
        <span><span style={{color: RED}}>━━</span> жоңғар шабуылы</span>
        <span><span style={{color: BLUE}}>━━</span> Жәңгір соққысы</span>
        <span><span style={{color: GOLD}}>━━</span> ор (шартты)</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- 6. SASYQTEKE ----------
const Smoke6 = ({a, b}) => {
  const l = L(a);
  const tS = wt(/сасықтеке/, a), tN = wt(/^Дегенмен$/, a);
  return (
    <AbsoluteFill>
      <Shot id="fog" />
      <Smoke opacity={0.7} />
      <Title at={l(tS - 0.2)} until={l(b + 0.3)} top={430} size={92} text="САСЫҚТЕКЕ ТҮТІНІ" />
      <Chip at={l(tS + 0.6)} until={l(b + 0.3)} top={560} size={32}>АУЫЗША ТАРИХИ ДЕРЕК</Chip>
      <Chip at={l(tN)} until={l(b + 0.3)} top={680} border="rgba(224,83,63,.8)" size={30}>✗ XVII ғасырдағы жазбаша құжаттармен расталмаған</Chip>
      <MapNote at={l(tS + 1)} until={l(b + 0.3)} top={1070} text="Өсімдіктің нақты түрі ғылыми тұрғыдан анықталмаған" />
    </AbsoluteFill>
  );
};

// ---------- 7. JALANGTOS ----------
const Ally = ({a, b}) => {
  const l = L(a);
  const t = useT();
  const t20 = wt(/^жиырма$/, a), tPhoto = PHOTO.sherdor ? t20 : 999;
  return (
    <AbsoluteFill>
      <MapView m={META.ca} from={{lat: 42.0, lon: 72.2, s: 1.55}} to={{lat: 41.8, lon: 72.8, s: 1.65}} dur={b - a + 0.7} grade="hist">
        {({p, s}) => (<>
          <Region p={p} s={s} pts={BU} color="#7ED37E" at={0} label="БҰХАРА ХАНДЫҒЫ" labelAt={p(40.3, 64.6)} size={24} />
          <City p={p} s={s} lat={39.65} lon={66.96} name="САМАРҚАНД" at={0.2} color={GOLD} size={32} pulse />
          <City p={p} s={s} lat={44.64} lon={79.04} name="ОРБҰЛАҚ" at={0.4} color={GOLD} size={30} anchor="end" />
          <Arrow p={p} s={s} pts={[[39.65, 66.96], [42.4, 71.5], [44.5, 78.7]]} color={GOLD} at={1.0} dur={2.6} width={10} />
        </>)}
      </MapView>
      {PHOTO.sherdor && (
        <AbsoluteFill style={{opacity: fadeIn(t, l(tPhoto), 0.7)}}>
          <Img src={staticFile(PHOTO.sherdor)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(28px) brightness(.45) saturate(.8)', transform: 'scale(1.2)'}} />
          <div style={{position: 'absolute', top: 820, left: 40, right: 40, height: 400, overflow: 'hidden', borderRadius: 18, border: '2px solid rgba(242,193,78,.6)', boxShadow: '0 20px 60px rgba(0,0,0,.6)'}}>
            <Img src={staticFile(PHOTO.sherdor)} style={{position: 'absolute', height: 400, left: interpolate(t, [l(tPhoto), l(tPhoto) + 6], [-0, -330], {extrapolateRight: 'clamp'}), top: 0}} />
          </div>
          <div style={{position: 'absolute', top: 1228, left: 46, right: 46, fontFamily: SANS, fontWeight: 600, fontSize: 17, color: 'rgba(255,255,255,.75)'}}>Фото: Գարվիք, 2018 · CC BY-SA 4.0 · Wikimedia Commons</div>
          <Badge text="ШЫНАЙЫ ФОТО" sub="Самарқанд, Регистан. Оң жақта — Жалаңтөс салдырған Шер-Дор медресесі (1619–1636)" at={l(tPhoto)} top={720} />
        </AbsoluteFill>
      )}
      <NameCard at={l(a + 0.5)} until={l(t20 - 0.2)} name="ЖАЛАҢТӨС БАҺАДҮР" role="Самарқанд билеушісі · Бұхара хандығы" />
      <BigStat at={l(t20)} until={l(b + 0.3)} top={380} sub="САРБАЗ · ОДАҚТАС ӘСКЕР" color={GOLD} size={150}>
        <CountUp to={20000} at={l(t20)} dur={1.4} />
      </BigStat>
    </AbsoluteFill>
  );
};

// ---------- 8. VICTORY ----------
const Victory = ({a, b}) => {
  const l = L(a);
  const t = useT();
  return (
    <AbsoluteFill>
      <Shot id="victory" />
      <Rays x={140} y={760} color="255,200,130" strength={0.42} />
      <Dust count={90} seed="vic" color="255,220,170" opacity={0.8} />
      <Title at={l(a + 1.2)} until={l(b + 0.3)} top={440} size={70} spacing={4} text={<>ЖОҢҒАР ЖОРЫҒЫНА<br />ТОЙТАРЫС БЕРІЛДІ</>} />
      <div style={{position: 'absolute', top: 1050, left: 90, right: 200, display: 'flex', gap: 22, opacity: fadeIn(t, l(a + 1)), fontFamily: SANS, fontWeight: 700, fontSize: 22, color: '#fff', textShadow: shadow}}>
        <span><span style={{color: GOLD}}>━━</span> Жалаңтөс әскері</span>
        <span><span style={{color: RED}}>━━</span> жоңғарлардың шегінуі</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- 9. ARCHIVE 1644 ----------
const Archive = ({a, b}) => {
  const l = L(a);
  const t = useT();
  const q = '«…а Кон де тайша пришол ис походу с великим уроном побит от Янгиря-царевича Казачьи орды…»';
  const n = Math.floor(interpolate(t, [l(a + 1.6), l(a + 5.2)], [0, q.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <AbsoluteFill style={{background: '#1b140c'}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #d9c39a 0%, #b8996a 45%, #6d5435 85%, #2a1f12 100%)', transform: `scale(${1.03 + t * 0.004})`}} />
      <svg width="1080" height="1920" style={{position: 'absolute', opacity: 0.35, mixBlendMode: 'multiply'}}>
        <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="4" seed="7" /><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .12  0 0 0 .9 0" /></filter>
        <rect width="1080" height="1920" filter="url(#paper)" />
      </svg>
      <div style={{position: 'absolute', top: 330, left: 90, right: 90, textAlign: 'center', color: '#2b1d0e'}}>
        <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 150, lineHeight: 1, opacity: fadeIn(t, l(a + 0.3))}}><CountUp to={1644} at={l(a + 0.3)} dur={1.0} /></div>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: 3, marginTop: 8, opacity: fadeIn(t, l(a + 0.9))}}>ЖАЗБАША ТАРИХИ ДЕРЕК</div>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 24, marginTop: 6, opacity: fadeIn(t, l(a + 1.1))}}>Тобыл воеводасы Г. Куракиннің Сібір приказына жолдаған хабарламалары</div>
        <div style={{fontFamily: '"PT Serif", serif', fontStyle: 'italic', fontSize: 38, lineHeight: 1.35, marginTop: 40, minHeight: 210, textAlign: 'left'}}>{q.slice(0, n)}</div>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 27, lineHeight: 1.35, marginTop: 18, textAlign: 'left', opacity: fadeIn(t, l(a + 5.4))}}>Қонтайшы жорықтан Қазақ ордасының Жәңгір сұлтанынан ауыр шығынмен жеңіліп оралды.</div>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 21, marginTop: 22, textAlign: 'left', opacity: fadeIn(t, l(a + 6))}}>Дерек: Г. Ильин мен К. Кучеевтің және жоңғар елшісі Бахтыйдың мәліметтері, 1644 ж.</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- 10. 1993 ----------
const Memory = ({a, b}) => {
  const l = L(a);
  const t = useT();
  const tM = wt(/^Белжайлау$/, 116);
  const k = interpolate(t, [l(a + 0.6), l(a + 2.4)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill>
      <Shot id="meadow" />
      <Dust count={30} seed="mem" opacity={0.5} />
      <div style={{position: 'absolute', top: 400, left: 110, right: 110, height: 200}}>
        <div style={{position: 'absolute', top: 60, left: 0, width: `${k * 100}%`, height: 5, background: `linear-gradient(90deg,${GOLD},${GOLD2})`, boxShadow: `0 0 16px ${GOLD}`}} />
        {[{x: 0, y: '1643', s: 'ОРБҰЛАҚ ШАЙҚАСЫ', at: a + 0.3}, {x: 1, y: '1993', s: 'ШАЙҚАСТЫҢ 350 ЖЫЛДЫҒЫ', at: a + 2.3}].map((it, i) => (
          <div key={i} style={{position: 'absolute', left: it.x ? undefined : 0, right: it.x ? 0 : undefined, top: 0, textAlign: it.x ? 'right' : 'left', opacity: fadeIn(t, l(it.at))}}>
            <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 54, color: GOLD2, textShadow: shadow, lineHeight: 1}}>{it.y}</div>
            <div style={{width: 22, height: 22, borderRadius: 11, background: GOLD, margin: it.x ? '6px 0 6px auto' : '6px 0'}} />
            <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 24, color: '#fff', textShadow: shadow}}>{it.s}</div>
          </div>
        ))}
      </div>
      <BigStat at={l(a + 2.6)} until={l(b + 0.3)} top={640} sub="ЖЫЛ" color="#fff" size={130}><CountUp to={350} at={l(a + 2.6)} dur={1.2} /></BigStat>
      <Chip at={l(tM)} until={l(b + 0.3)} top={900} size={30}>📍 Белжайлау · шайқасқа арналған ескерткіш · 1993</Chip>
    </AbsoluteFill>
  );
};

// ---------- 11. DEBATE ----------
const Debate = ({a, b}) => {
  const l = L(a);
  return (
    <AbsoluteFill>
      <MapView m={META.ca} from={{lat: 43.0, lon: 73.2, s: 1.55}} to={{lat: 43.0, lon: 73.8, s: 1.65}} dur={b - a + 0.7} grade="dark">
        {({p, s}) => (<>
          <City p={p} s={s} lat={44.64} lon={79.04} name="Жетісу · дәстүрлі нұсқа" at={l(a + 0.6)} color={GOLD} size={26} pulse anchor="end" />
          <City p={p} s={s} lat={43.1} lon={70.2} name="Түркістан / Жамбыл · Ж. Сабитов" at={l(a + 1.6)} color="#bbb" size={24} />
          <City p={p} s={s} lat={41.31} lon={69.24} name="Ташкент маңы · Н. Атыгаев" at={l(a + 2.6)} color="#bbb" size={24} />
        </>)}
      </MapView>
      <Title at={l(a + 0.2)} until={l(b + 0.3)} top={360} size={68} spacing={4} text="ҒЫЛЫМИ ПІКІРТАЛАС" />
      <MapNote at={l(a + 1)} until={l(b + 0.3)} top={1200} text="Шайқас орны туралы зерттеушілердің ұсынған нұсқалары" />
    </AbsoluteFill>
  );
};

// ---------- 12–13. FINALE + CTA ----------
const Finale = ({a}) => {
  const l = L(a);
  const t = useT();
  const tE = wt(/ерліктің/, a), tB = wt(/бірліктің/, a), tS = wt(/шеберліктің/, a);
  const tLike = wt(/лайк/, a), tSub = wt(/тіркеліп/, a), tShare = wt(/бөлісуді/, a);
  const cta = 134.64 + 0.4;
  const Icon = ({at, glyph, label}) => {
    const k = fadeIn(t, l(at), 0.4);
    const sc = interpolate(t, [l(at), l(at) + 0.25, l(at) + 0.45], [0.4, 1.15, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return (
      <div style={{textAlign: 'center', opacity: k, transform: `scale(${sc})`, width: 200}}>
        <div style={{width: 104, height: 104, borderRadius: 52, margin: '0 auto', background: 'rgba(0,0,0,.5)', border: `3px solid ${GOLD}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{glyph}</div>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 26, color: '#fff', marginTop: 12, textShadow: shadow}}>{label}</div>
      </div>
    );
  };
  const g = (d) => <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke={GOLD2} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
  return (
    <AbsoluteFill>
      <Shot id="finale" />
      <Rays x={120} y={790} color="255,170,110" strength={0.38} />
      <Dust count={60} seed="fin" color="255,210,160" opacity={0.6} />
      <AbsoluteFill style={{background: 'rgba(0,0,0,.25)', opacity: fadeIn(t, l(cta), 0.8)}} />
      <Title at={l(a + 0.2)} until={l(cta)} top={430} size={120} spacing={6} text="ОРБҰЛАҚ — 1643" />
      <div style={{position: 'absolute', top: 640, left: 40, right: 40, textAlign: 'center', fontFamily: SERIF, fontWeight: 700, fontSize: 62, letterSpacing: 5, color: '#fff', textShadow: '0 4px 24px rgba(0,0,0,.8)', opacity: fadeOut(t, l(cta) - 0.5, 0.5)}}>
        <div style={{opacity: fadeIn(t, l(tE))}}>ЕРЛІК.</div>
        <div style={{opacity: fadeIn(t, l(tB))}}>БІРЛІК.</div>
        <div style={{opacity: fadeIn(t, l(tS)), color: GOLD2}}>ӘСКЕРИ ШЕБЕРЛІК.</div>
      </div>
      <div style={{position: 'absolute', top: 640, left: 0, right: 0, textAlign: 'center', opacity: fadeIn(t, l(cta), 1.0), transform: `translateY(${interpolate(fadeIn(t, l(cta), 1.0), [0, 1], [16, 0])}px)`}}>
        <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 82, letterSpacing: 1, background: `linear-gradient(180deg,#fff 0%,${GOLD2} 60%,${GOLD} 100%)`, WebkitBackgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 4px 18px rgba(0,0,0,.8))'}}>{BRAND.handle}</div>
        <div style={{height: 3, width: 420, margin: '18px auto 0', background: `linear-gradient(90deg,transparent,${GOLD},transparent)`}} />
      </div>
      <div style={{position: 'absolute', top: 860, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 10}}>
        <Icon at={tLike} label="Лайк" glyph={g('M7 10v11H3V10h4zm0 0l4-8a3 3 0 013 3v4h5a2 2 0 012 2.3l-1.3 8A2 2 0 0117.7 21H7')} />
        <Icon at={tSub} label="Тіркелу" glyph={g('M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0')} />
        <Icon at={tShare} label="Бөлісу" glyph={g('M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13')} />
      </div>
      <AbsoluteFill style={{background: '#000', opacity: interpolate(t, [l(DURATION - 0.9), l(DURATION)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), zIndex: 70}} />
    </AbsoluteFill>
  );
};

// ---------- AUDIO ----------
const speech = (() => {
  const seg = []; let s = null;
  captions.forEach((w) => {
    if (!s) s = [w.start, w.end];
    else if (w.start - s[1] > 0.45) { seg.push(s); s = [w.start, w.end]; } else s[1] = w.end;
  });
  if (s) seg.push(s);
  return seg;
})();
const musicVol = (f) => {
  const t = f / FPS;
  const near = speech.some(([a, b]) => t > a - 0.35 && t < b + 0.35);
  let v = near ? 0.13 : 0.36;
  // smooth: blend toward neighbours
  const dist = Math.min(...speech.map(([a, b]) => (t < a ? a - t : t > b ? t - b : 0)));
  if (!near && dist < 0.9) v = 0.13 + (0.36 - 0.13) * ((dist - 0.35) / 0.55);
  const end = interpolate(t, [DURATION - 4.5, DURATION - 0.3], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const start = interpolate(t, [0, 0.8], [0.4, 1], {extrapolateRight: 'clamp'});
  return Math.max(0, v) * end * start;
};
const SFX = [
  ['wind', 0, 0.3], ['echo', 0.4, 0.32], ['horse', 3.2, 0.35],
  ['whoosh', 6.7, 0.45], ['whoosh', 26.2, 0.4], ['whoosh', 34.3, 0.45], ['whoosh', 39.4, 0.4],
  ['wind', 40, 0.18], ['armor', 48.3, 0.3], ['dig', 51.8, 0.42], ['musket', 55.6, 0.35],
  ['hooves', 67.6, 0.3], ['whoosh', 75.1, 0.4], ['wind', 75.3, 0.35], ['whoosh', 87.4, 0.4],
  ['whoosh', 97.3, 0.4], ['hooves', 97.6, 0.5], ['horse', 100.5, 0.28], ['echo', 101.5, 0.25],
  ['whoosh', 103.3, 0.35], ['whoosh', 111.7, 0.35], ['birds', 111.9, 0.32], ['whoosh', 120.7, 0.35],
  ['whoosh', 127.3, 0.35], ['wind', 127.6, 0.22],
];

export const Main = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Sequence durationInFrames={F(7.3)} layout="none"><Hook /></Sequence>
    <Scene a={6.96} b={26.44}><History a={6.96} b={26.44} /></Scene>
    <Scene a={26.44} b={34.52}><Numbers a={26.44} b={34.52} /></Scene>
    <Scene a={34.52} b={48.04}><Geo a={34.52} b={48.04} /></Scene>
    <Scene a={48.04} b={75.32}><Defence a={48.04} b={75.32} /></Scene>
    <Scene a={75.32} b={87.6}><Smoke6 a={75.32} b={87.6} /></Scene>
    <Scene a={87.6} b={97.48}><Ally a={87.6} b={97.48} /></Scene>
    <Scene a={97.48} b={103.48}><Victory a={97.48} b={103.48} /></Scene>
    <Scene a={103.48} b={111.86}><Archive a={103.48} b={111.86} /></Scene>
    <Scene a={111.86} b={120.88}><Memory a={111.86} b={120.88} /></Scene>
    <Scene a={120.88} b={127.44}><Debate a={120.88} b={127.44} /></Scene>
    <Scene a={127.44} b={DURATION} fadeOutToo={false}><Finale a={127.44} /></Scene>
    <FilmLook />
    <Logo />
    <Captions words={captions} />
    <Audio src={staticFile('orb/audio/voice.mp3')} volume={1} />
    <Audio src={staticFile('orb/audio/music.mp3')} volume={musicVol} />
    {SFX.map(([n, at, v], i) => (
      <Sequence key={i} from={F(at)} layout="none"><Audio src={staticFile(`orb/audio/sfx/${n}.mp3`)} volume={(f) => v * interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'})} /></Sequence>
    ))}
  </AbsoluteFill>
);
