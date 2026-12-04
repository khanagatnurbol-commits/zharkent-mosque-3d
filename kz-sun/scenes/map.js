// Қазақстанның 3D рельеф картасы: нақты DEM, Natural Earth шекаралары, әр пиксельде есептелген Күн биіктігі.
// window.renderAt(t) — t: роликтің жалпы уақыты (секунд). Шығыс — 1080×1920 кадр (3D + 2D жазулар).
import * as THREE from 'three';

const W = 1080, H = 1920;
const DATA = await (await fetch('/data/kz.json')).json();
const PTS = await (await fetch('/data/points.json')).json();
const [L0, L1, B0, B1] = DATA.bbox;               // 44..90, 38..57
const K = Math.cos(THREE.MathUtils.degToRad(48));  // бойлықты сығу
const LONC = (L0 + L1) / 2, LATC = (B0 + B1) / 2;
const wx = lon => (lon - LONC) * K, wz = lat => -(lat - LATC);
const EXAG = 0.00028;                              // м → бірлік (биіктік ≈ 25× асырылған)

await document.fonts.load('700 40px Montserrat'); await document.fonts.load('600 40px Montserrat'); await document.fonts.load('800 40px Montserrat');

// ---------- рендерер ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); 
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 800);

const loader = new THREE.TextureLoader();
const load = u => new Promise(r => loader.load(u, r));
const [tex, hgt, mask] = await Promise.all([load('/data/map_tex.jpg'), load('/data/height.png'), load('/data/kzmask.png')]);
tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; hgt.colorSpace = THREE.NoColorSpace; mask.colorSpace = THREE.NoColorSpace;
hgt.minFilter = hgt.magFilter = THREE.NearestFilter; hgt.generateMipmaps = false;

// ---------- карта бетіне жабылатын қабат (карта координатында) ----------
const OW = 4096, OH = Math.round(4096 * 19 / 46);
const ovC = document.createElement('canvas'); ovC.width = OW; ovC.height = OH; const ov = ovC.getContext('2d');
const ovT = new THREE.CanvasTexture(ovC); ovT.colorSpace = THREE.SRGBColorSpace; ovT.anisotropy = 8;
const ox = lon => (lon - L0) / (L1 - L0) * OW, oy = lat => (B1 - lat) / (B1 - B0) * OH;

const mat = new THREE.ShaderMaterial({
  uniforms: {
    tex: { value: tex }, hgt: { value: hgt }, msk: { value: mask }, ovl: { value: ovT },
    utc: { value: 10 }, dayOn: { value: 0 }, outDim: { value: 0.45 }, exag: { value: EXAG }, bright: { value: 1 },
    noonOn: { value: 0 },
  },
  vertexShader: `
    uniform sampler2D hgt; uniform float exag; varying vec2 vUv; varying float vH;
    void main(){ vUv=uv; vec4 h=texture2D(hgt,uv); float m=(h.r*65280.+h.g*255.)/65535.*7050.-50.;
      vH=m; vec3 p=position; p.z+=max(m,0.)*exag; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  transparent: true,
  fragmentShader: `
    uniform sampler2D tex,msk,ovl; uniform float utc,dayOn,outDim,bright,noonOn; varying vec2 vUv; varying float vH;
    void main(){
      vec3 c=texture2D(tex,vUv).rgb; float kz=texture2D(msk,vUv).r;
      float lon=${L0.toFixed(1)}+vUv.x*${(L1 - L0).toFixed(1)}, lat=${B0.toFixed(1)}+vUv.y*${(B1 - B0).toFixed(1)};
      // Күн биіктігі (22 желтоқсан: δ=-23.43°, уақыт теңдеуі ≈ +1.7 мин)
      float st=utc+lon/15.+1.7/60.; float Hh=radians((st-12.)*15.); float d=radians(-23.43), f=radians(lat);
      float el=degrees(asin(sin(f)*sin(d)+cos(f)*cos(d)*cos(Hh)));
      float day=smoothstep(-7.,1.5,el);
      vec3 night=c*vec3(0.10,0.13,0.22);
      vec3 tw=c*vec3(1.15,0.62,0.42);
      vec3 lit=mix(night, mix(tw,c,smoothstep(0.,7.,el)), day);
      c=mix(c,lit,dayOn);
      // талтүс сызығы
      float nd=abs(st-12.)*15.; c+=noonOn*vec3(1.,0.8,0.35)*exp(-nd*nd*1.6)*0.55;
      c*=mix(outDim,1.,kz)*bright;
      vec4 o=texture2D(ovl,vUv); c=mix(c,o.rgb,o.a);
      float e=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y)); gl_FragColor=vec4(c,smoothstep(0.,0.07,e));
      #include <colorspace_fragment>
    }`,
});
// жоғары ажыратымдылықты жазық (рельеф вершиналарда)
const plane = new THREE.Mesh(new THREE.PlaneGeometry((L1 - L0) * K, B1 - B0, 1150, 475), mat);
plane.rotation.x = -Math.PI / 2; scene.add(plane);

// ---------- 2D қабат (экран) ----------
const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d');
window.__out = out;

// ---------- көмекші ----------
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
// жер үстіндегі нүкте биіктігі (DEM-ді CPU-да оқу)
const hc = document.createElement('canvas'); hc.width = hgt.image.width; hc.height = hgt.image.height;
const hx = hc.getContext('2d'); hx.drawImage(hgt.image, 0, 0); const HD = hx.getImageData(0, 0, hc.width, hc.height).data;
function elevAt(lon, lat) {
  const x = Math.round((lon - L0) / (L1 - L0) * (hc.width - 1)), y = Math.round((B1 - lat) / (B1 - B0) * (hc.height - 1));
  const o = (y * hc.width + x) * 4; return Math.max(0, (HD[o] * 256 + HD[o + 1]) / 65535 * 7050 - 50);
}
const v3 = new THREE.Vector3();
function proj(lon, lat, lift = 0) {
  v3.set(wx(lon), elevAt(lon, lat) * EXAG + lift, wz(lat)).project(camera);
  return [(v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H];
}
// камера: нысана (lon,lat), қашықтық, еңкею (тіктен, градус)
function setCam(lon, lat, dist, tilt) {
  const t = THREE.MathUtils.degToRad(tilt);
  camera.position.set(wx(lon), dist * Math.cos(t), wz(lat) + dist * Math.sin(t));
  camera.lookAt(wx(lon), 0, wz(lat)); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
}
const camKeys = (keys, t) => { // [t, lon, lat, dist, tilt]
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) { const k = ease((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); } }
  return keys.at(-1).slice(1);
};

// ---- мәтін ----
function txt(s, x, y, { size = 40, w = 700, col = '#fff', al = 'center', a = 1, shadow = true, bl = 'middle' } = {}) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `${w} ${size}px Montserrat`; g.textAlign = al; g.textBaseline = bl;
  if (shadow) { g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = size * 0.35; g.shadowOffsetY = 2; }
  g.fillStyle = col; g.fillText(s, Math.round(x), Math.round(y)); g.restore();
}
function pill(lines, x, y, { a = 1, al = 'center', pad = 22, bg = 'rgba(8,12,20,0.72)', border = null } = {}) {
  if (a <= 0) return; g.save(); g.globalAlpha = a;
  let wmax = 0, hsum = 0; for (const l of lines) { g.font = `${l.w || 700} ${l.size || 40}px Montserrat`; wmax = Math.max(wmax, g.measureText(l.s).width); hsum += (l.size || 40) * 1.28; }
  const bw = wmax + pad * 2, bh = hsum + pad * 1.4; let bx = al === 'center' ? x - bw / 2 : al === 'left' ? x : x - bw;
  bx = cl(bx, 40, W - 40 - bw);
  g.fillStyle = bg; g.beginPath(); g.roundRect(Math.round(bx), Math.round(y), Math.round(bw), Math.round(bh), 18); g.fill();
  if (border) { g.strokeStyle = border; g.lineWidth = 3; g.stroke(); }
  let yy = y + pad * 0.7; for (const l of lines) { const sz = l.size || 40; g.font = `${l.w || 700} ${sz}px Montserrat`; g.fillStyle = l.col || '#fff'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(l.s, Math.round(bx + bw / 2), Math.round(yy + sz * 0.1)); yy += sz * 1.28; }
  g.restore(); return [bx, y, bw, bh];
}
function dot(x, y, r, col, a = 1, ring = true) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  if (ring) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); } g.restore();
}
function line(x1, y1, x2, y2, col, wdt, a = 1, dash = null) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = wdt; if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore();
}

// ---- карта бетіндегі қабатты салу ----
function polyPath(c2, geom, extOnly = false) {
  const polys = geom.type === 'MultiPolygon' ? geom.coordinates : geom.type === 'Polygon' ? [geom.coordinates] : [];
  c2.beginPath();
  for (const p of polys) for (const ring of (extOnly ? [p[0]] : p)) { ring.forEach(([x, y], i) => i ? c2.lineTo(ox(x), oy(y)) : c2.moveTo(ox(x), oy(y))); c2.closePath(); }
}
const WEST5 = ['Mangghystau', 'Atyrau', 'West Kazakhstan', 'Aqtöbe', 'Qyzylorda'];
function drawOverlay(st) {
  ov.clearRect(0, 0, OW, OH);
  // UTC белдеулері
  if (st.zones > 0) {
    for (const r of DATA.regions) {
      const w5 = WEST5.includes(r.name);
      const col = w5 ? [255, 176, 64] : [56, 189, 248];
      const merge = st.merge || 0; // 1: бәрі UTC+5
      const c2 = w5 ? col : col.map((v, i) => lerp(v, [255, 176, 64][i], merge));
      ov.fillStyle = `rgba(${c2.map(Math.round).join(',')},${0.42 * st.zones})`; polyPath(ov, r.geom); ov.fill('evenodd');
      ov.strokeStyle = `rgba(255,255,255,${0.55 * st.zones * (1 - merge * 0.6)})`; ov.lineWidth = 3; polyPath(ov, r.geom); ov.stroke();
    }
  }
  // мемлекеттік шекара
  ov.strokeStyle = `rgba(255,255,255,${0.95 * st.border})`; ov.lineWidth = 6; ov.lineJoin = 'round'; polyPath(ov, DATA.kz, true); ov.stroke();
  // меридиандар
  if (st.meridians > 0) {
    for (let lon = 45; lon <= 90; lon += 5) { ov.strokeStyle = `rgba(255,255,255,${0.35 * st.meridians})`; ov.lineWidth = 3; ov.setLineDash([14, 12]);
      ov.beginPath(); ov.moveTo(ox(lon), 0); ov.lineTo(ox(lon), OH); ov.stroke(); }
    ov.setLineDash([]);
    for (const lon of [PTS.border.W[0], PTS.border.E[0]]) { ov.strokeStyle = `rgba(255,214,102,${st.meridians})`; ov.lineWidth = 6;
      ov.beginPath(); ov.moveTo(ox(lon), oy(56.2)); ov.lineTo(ox(lon), oy(39.2)); ov.stroke(); }
  }
  // ендік сызықтары
  if (st.parallels > 0) for (const [lat, col] of [[PTS.border.N[1], '125,211,252'], [PTS.border.S[1], '251,146,60']]) {
    ov.strokeStyle = `rgba(${col},${st.parallels})`; ov.lineWidth = 6; ov.beginPath(); ov.moveTo(ox(44), oy(lat)); ov.lineTo(ox(90), oy(lat)); ov.stroke(); }
  // 75° тірек меридианы
  if (st.m75 > 0) { const y1 = oy(57) + (oy(38) - oy(57)) * st.m75;
    ov.strokeStyle = 'rgba(244,114,182,0.95)'; ov.lineWidth = 7; ov.setLineDash([26, 16]); ov.beginPath(); ov.moveTo(ox(75), oy(57)); ov.lineTo(ox(75), y1); ov.stroke(); ov.setLineDash([]); }
  // шеткі нүктеден ауылға сызықтар
  if (st.links > 0) for (const k of ['N', 'S', 'E', 'W']) {
    const b = PTS.border[k], v = PTS.villages[{ N: 'vino', S: 'zhenis', E: 'arshaty', W: 'saykyn' }[k]];
    const p = cl(st.links * 1.2 - 'NSEW'.indexOf(k) * 0.07);
    ov.strokeStyle = 'rgba(255,255,255,0.95)'; ov.lineWidth = 4; ov.beginPath(); ov.moveTo(ox(b[0]), oy(b[1])); ov.lineTo(lerp(ox(b[0]), ox(v[0]), p), lerp(oy(b[1]), oy(v[1]), p)); ov.stroke();
  }
  ovT.needsUpdate = true;
}

// ======================= ХРОНОЛОГИЯ =======================
// бөлімдердің уақыттары (озвучкамен синхрон)
const TL = { introA: 7.6, introB: 11.4, cmpA: 24.2, cmpB: 28.0, lonA: 28.0, latA: 34.9, ctrA: 38.2, m75A: 40.6, tzA: 45.2, tzB: 55.0, duskA: 59.1, duskB: 63.6 };
const UTC5 = h => h - 5; // UTC+5 сағатын UTC-ге
const fmt = h => { const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

function state(t) {
  const s = { border: 1, zones: 0, merge: 0, meridians: 0, parallels: 0, m75: 0, links: 0, day: 0, utc: UTC5(15.3), noon: 0, outDim: 0.42, bright: 1 };
  if (t < TL.introB + 0.01) { // кіріспе: биіктен түсу, төрт шеткі нүкте
    s.links = ss(10.2, 11.2, t); s.day = 1; s.utc = UTC5(15.28);
  } else if (t < TL.cmpB) { s.day = 1; s.utc = UTC5(13.0); }
  else if (t < TL.tzA) { // бойлық/ендік/орталық/75°
    s.meridians = ss(28.1, 29.0, t) * (1 - 0.6 * ss(34.9, 35.6, t));
    s.day = 1; s.noon = ss(31.6, 32.2, t) * (1 - ss(34.6, 35.2, t));
    // талтүс сызығы шығыстан батысқа: Аршаты шетінде 11:09 → батыс шетте 13:52 (UTC+5)
    s.utc = UTC5(lerp(11.0, 14.0, ss(32.0, 34.6, t)));
    if (t > 35) s.utc = UTC5(13.0), s.noon = 0;
    s.parallels = ss(35.0, 35.7, t) * (1 - ss(38.0, 38.6, t));
    s.m75 = ss(40.7, 42.0, t);
  } else if (t < TL.tzB) { // 2024 жылғы ауысу
    s.zones = ss(45.3, 46.2, t); s.merge = ss(53.6, 54.8, t); s.m75 = 1 - ss(45.2, 45.8, t); s.bright = 0.8;
  } else { // күн бату ымырты батысқа жылжиды
    s.day = 1; s.utc = UTC5(lerp(15.15, 18.15, ss(TL.duskA, TL.duskB + 0.1, t)));
  }
  return s;
}

const CAM = [
  [7.6, 67.5, 46.6, 150, 6], [9.6, 67.0, 47.2, 70, 40], [11.4, 67.0, 47.4, 68, 42],
  [24.2, 68.0, 47.6, 60, 40], [28.0, 67.0, 47.4, 70, 34],
  [34.6, 67.0, 47.4, 70, 32], [37.8, 67.0, 47.4, 70, 36], [39.2, 66.8, 47.6, 30, 40], [40.4, 68.5, 47.6, 42, 36], [42.2, 67.4, 47.4, 68, 32],
  [45.2, 66.0, 47.4, 54, 34], [55.0, 66.0, 47.4, 52, 38],
  [59.1, 67.0, 47.4, 56, 42], [63.6, 65.0, 46.6, 50, 46],
];

let lastOv = '';
function render(t) {
  const st = state(t);
  const [clon, clat, dist, tilt] = camKeys(CAM, t); setCam(clon, clat, dist, tilt);
  const key = JSON.stringify(st, (k, v) => typeof v === 'number' ? Math.round(v * 200) / 200 : v);
  if (key !== lastOv) { drawOverlay(st); lastOv = key; }
  const u = mat.uniforms; u.utc.value = st.utc; u.dayOn.value = st.day; u.noonOn.value = st.noon; u.outDim.value = st.outDim; u.bright.value = st.bright;
  renderer.render(scene, camera);
  const bgG = g.createLinearGradient(0, 0, 0, H); bgG.addColorStop(0, '#0b1424'); bgG.addColorStop(0.45, '#1a2433'); bgG.addColorStop(1, '#06080d');
  g.fillStyle = bgG; g.fillRect(0, 0, W, H); g.drawImage(renderer.domElement, 0, 0);
  // жұмсақ виньетка
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  labels(t, st);
}

// ---------- экрандағы жазулар ----------
function labels(t, st) {
  const P = PTS;
  if (t < TL.introB + 0.01) {
    const dirs = { N: 'Солтүстік', S: 'Оңтүстік', E: 'Шығыс', W: 'Батыс' };
    ['N', 'E', 'S', 'W'].forEach((k, i) => {
      const a = ss(9.3 + i * 0.25, 9.7 + i * 0.25, t); const b = P.border[k]; const [x, y] = proj(b[0], b[1]);
      dot(x, y, 10, '#facc15', a);
      const off = { N: [0, -70], S: [0, 64], E: [-10, -70], W: [10, -70] }[k];
      pill([{ s: dirs[k], size: 30, w: 800, col: '#facc15' }, { s: b[2], size: 26, w: 600 }], x + off[0], y + off[1] - (k === 'S' ? 0 : 40), { a, pad: 14 });
      const v = P.villages[{ N: 'vino', S: 'zhenis', E: 'arshaty', W: 'saykyn' }[k]]; const [vx, vy] = proj(v[0], v[1]);
      dot(vx, vy, 8, '#fff', ss(10.4, 10.9, t));
    });
    txt('Мемлекеттік шекарадағы төрт шеткі нүкте', W / 2, 330, { size: 38, w: 700, a: ss(9.3, 9.9, t) });
  }
  if (t >= TL.cmpA && t < TL.cmpB) { // күн ұзақтығы
    const a = ss(24.3, 24.9, t);
    for (const [k, c] of [['vino', '#7dd3fc'], ['zhenis', '#fb923c']]) { const v = P.villages[k]; const [x, y] = proj(v[0], v[1]); dot(x, y, 11, c, a); txt(v[2], x + 22, y, { size: 34, al: 'left', a }); }
    const bars = [['Жеңіс', 7 + 46 / 60, 17 + 2 / 60, '#fb923c', '9 сағ 16 мин'], ['Виноградовка', 8 + 48 / 60, 15 + 56 / 60, '#7dd3fc', '7 сағ 08 мин']];
    const x0 = 120, x1 = W - 200, hh = h => x0 + (h - 6) / (19 - 6) * (x1 - x0);
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,12,20,0.78)'; g.beginPath(); g.roundRect(80, 1270, W - 200, 300, 22); g.fill(); g.restore();
    txt('Күн жарығының ұзақтығы · 22 желтоқсан', W / 2 - 20, 1310, { size: 32, w: 700, a });
    bars.forEach(([n, r, s, c, d], i) => {
      const y = 1365 + i * 82, p = ss(24.6 + i * 0.3, 25.6 + i * 0.3, t);
      txt(n, x0, y, { size: 30, w: 700, al: 'left', a }); txt(d, x1, y, { size: 30, w: 800, al: 'right', col: c, a: a * p });
      g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0, y + 26, x1 - x0, 22); g.fillStyle = c; g.fillRect(hh(r), y + 26, (hh(s) - hh(r)) * p, 22); g.restore();
    });
    txt('Айырма ≈ 2 сағ 08 мин', W / 2 - 20, 1535, { size: 34, w: 800, col: '#facc15', a: ss(26.0, 26.5, t) });
  }
  if (t >= TL.lonA && t < TL.tzA) {
    // ≈41° бойлық айырмасы
    const a1 = ss(29.8, 30.4, t) * (1 - ss(34.8, 35.3, t));
    const [wx1, wy1] = proj(P.border.W[0], 56.0), [ex1, ey1] = proj(P.border.E[0], 56.0);
    if (a1 > 0) { line(wx1, wy1, ex1, ey1, '#facc15', 4, a1); txt('≈41° бойлық айырмасы', (wx1 + ex1) / 2, Math.min(wy1, ey1) - 44, { size: 44, w: 800, col: '#facc15', a: a1 }); }
    const a2 = ss(31.6, 32.1, t) * (1 - ss(34.8, 35.3, t));
    pill([{ s: '1° ≈ 4 минут', size: 46, w: 800, col: '#fde68a' }], W / 2, 1300, { a: a2 });
    // талтүс уақыттары шеттерде
    const [xe, ye] = proj(P.border.E[0], P.border.E[1]), [xw, yw] = proj(P.border.W[0], P.border.W[1]);
    const ae = ss(32.3, 32.7, t) * (1 - ss(34.8, 35.3, t)), aw = ss(34.1, 34.5, t) * (1 - ss(34.8, 35.3, t));
    pill([{ s: 'Талтүс', size: 26, w: 600 }, { s: '11:09', size: 40, w: 800, col: '#fde68a' }], xe - 60, ye + 30, { a: ae, pad: 14 });
    pill([{ s: 'Талтүс', size: 26, w: 600 }, { s: '13:52', size: 40, w: 800, col: '#fde68a' }], xw + 60, yw + 30, { a: aw, pad: 14 });
    pill([{ s: 'Күн талтүсі ≈2 сағ 43 мин айырма', size: 40, w: 800 }], W / 2, 1420, { a: ss(34.0, 34.4, t) * (1 - ss(34.8, 35.2, t)), border: '#facc15' });
    // ендік: доғалар панелі
    const ap = ss(35.2, 35.8, t) * (1 - ss(38.0, 38.5, t));
    if (ap > 0) {
      const [nx, ny] = proj(64, P.border.N[1]), [sx, sy] = proj(53, P.border.S[1]);
      txt('55°26′ с.е.', nx, ny - 32, { size: 30, w: 700, col: '#7dd3fc', a: ap }); txt('40°34′ с.е.', sx, sy + 34, { size: 30, w: 700, col: '#fb923c', a: ap });
      arcs(ap, ss(35.6, 37.4, t));
    }
    // ел ортасы
    const ac = ss(38.4, 38.9, t) * (1 - ss(44.6, 45.2, t));
    if (ac > 0) {
      const [cx, cy] = proj(P.center[0], P.center[1]); dot(cx, cy, 12, '#f43f5e', ac);
      g.save(); g.globalAlpha = ac; g.strokeStyle = '#f43f5e'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 26 + 8 * Math.sin(t * 3), 0, 7); g.stroke(); g.restore();
      pill([{ s: 'Ұлытау маңы · географиялық орталық', size: 28, w: 700 }, { s: '≈48°11′ с.е. · 66°22′ ш.б.', size: 34, w: 800, col: '#fda4af' }], cx, cy - 170, { a: ac });
      const z = P.cities.zhezkazgan, [zx, zy] = proj(z[0], z[1]); const az = ss(39.4, 39.9, t) * (1 - ss(44.6, 45.2, t));
      g.save(); g.globalAlpha = az; g.fillStyle = '#e2e8f0'; g.fillRect(zx - 9, zy - 9, 18, 18); g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.strokeRect(zx - 9, zy - 9, 18, 18); g.restore();
      txt('Жезқазған', zx + 22, zy + 4, { size: 30, w: 700, al: 'left', a: az });
    }
    // 75° меридиан
    const am = ss(41.4, 42.0, t);
    if (am > 0) { const [mx, my] = proj(75, 52.6);
      pill([{ s: '75° ш.б. — UTC+5', size: 34, w: 800, col: '#f9a8d4' }, { s: 'тірек меридианы', size: 28, w: 600 }], mx + 10, my - 220, { a: am });
      txt('(белдеу шекарасы емес)', mx + 10, my - 20, { size: 24, w: 600, col: '#e2e8f0', a: am * 0.9 }); }
  }
  if (t >= TL.tzA && t < TL.tzB) {
    const a = ss(45.4, 46.1, t);
    const leg = (y, c, s, aa) => { g.save(); g.globalAlpha = aa; g.fillStyle = c; g.fillRect(150, y - 16, 34, 34); g.restore(); txt(s, 200, y, { size: 34, w: 700, al: 'left', a: aa }); };
    txt('2024 жылғы 1 наурызға дейін', W / 2, 330, { size: 40, w: 800, a: a * (1 - ss(53.6, 54.2, t)) });
    txt('1 наурыз 2024 жылдан бастап', W / 2, 330, { size: 40, w: 800, a: ss(53.8, 54.4, t) });
    leg(1330, '#ffb040', 'UTC+5 — батыстағы 5 облыс', a * (1 - ss(53.6, 54.2, t)));
    leg(1390, '#38bdf8', 'UTC+6 — қалған өңірлер', a * (1 - ss(53.6, 54.2, t)));
    leg(1360, '#ffb040', 'Бүкіл ел — UTC+5', ss(53.8, 54.4, t));
    pill([{ s: '29 ақпаннан 1 наурызға қараған түн', size: 34, w: 700 }], W / 2, 380, { a: ss(46.6, 47.2, t) * (1 - ss(53.6, 54.2, t)) });
    // сағаттар
    const ast = P.cities.astana, akt = P.cities.aktau; const [ax1, ay1] = proj(ast[0], ast[1]), [kx, ky] = proj(akt[0], akt[1]);
    const ca = ss(50.6, 51.1, t);
    dot(ax1, ay1, 9, '#fff', ca); dot(kx, ky, 9, '#fff', ss(53.1, 53.5, t));
    const flip = ss(51.9, 52.4, t);
    clockCard('Астана', flip < 0.5 ? '00:00' : '23:00', ax1, ay1 - 150, ca, flip, flip > 0.5 ? '#fde68a' : '#fff');
    clockCard('Ақтау', '23:00', kx + 60, ky - 150, ss(53.1, 53.5, t), 0, '#fff');
  }
  if (t >= TL.duskA) {
    // күн бату уақыттары ымырт жеткенде шығады
    const cur = state(t).utc + 5;
    const C4 = [['oskemen', 15.5, '15:30'], ['astana', 16 + 9 / 60, '16:09'], ['almaty', 16 + 20 / 60, '16:20'], ['aktau', 18 + 1 / 60, '18:01']];
    txt('22 желтоқсан · күн бату (UTC+5)', W / 2, 330, { size: 36, w: 700, a: ss(59.2, 59.8, t) });
    const z = P.cities.zhezkazgan, [zx, zy] = proj(z[0], z[1]);
    g.save(); g.globalAlpha = ss(59.2, 59.8, t); g.fillStyle = '#e2e8f0'; g.fillRect(zx - 8, zy - 8, 16, 16); g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.strokeRect(zx - 8, zy - 8, 16, 16); g.restore();
    txt('Жезқазған', zx + 20, zy + 3, { size: 26, w: 600, al: 'left', a: ss(59.2, 59.8, t) * 0.9 });
    for (const [k, h, s] of C4) { const c = P.cities[k], [x, y] = proj(c[0], c[1]); const a = ss(h - 0.05, h + 0.05, cur) * Math.max(ss(59.5, 60, t), 0);
      dot(x, y, 9, '#fb923c', a); pill([{ s: c[2], size: 28, w: 700 }, { s, size: 40, w: 800, col: '#fdba74' }], x, y - 130, { a, pad: 12 }); }
    // ымырт таралған уақыт сағаты
    pill([{ s: fmt(cur), size: 54, w: 800, col: '#fde68a' }], W / 2, 1330, { a: ss(59.3, 59.8, t) });
  }
}
function clockCard(name, time, x, y, a, flip, col) {
  if (a <= 0) return; x = cl(x, 175, W - 175); const sq = Math.abs(Math.cos(flip * Math.PI));
  g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(1, Math.max(0.05, sq));
  g.fillStyle = 'rgba(8,12,20,0.82)'; g.beginPath(); g.roundRect(-130, -60, 260, 120, 18); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.stroke();
  g.font = '800 56px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(time, 0, 10); g.restore();
  txt(name, x, y - 86, { size: 32, w: 700, a });
}
// Қысқы Күннің көкжиек үстіндегі жолы (22 желтоқсан), екі ендікке
function arcs(a, p) {
  const x0 = 110, x1 = W - 190, yH = 1530, top = 1290; // панель
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,12,20,0.78)'; g.beginPath(); g.roundRect(80, top - 36, W - 200, 300, 22); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, yH); g.lineTo(x1, yH); g.stroke(); g.restore();
  txt('Қысқы Күннің жолы · 22 желтоқсан', (x0 + x1) / 2, top - 6, { size: 30, w: 700, a });
  // азимут 90..270 → x, биіктік → y (1° = 9 px)
  const d = -23.43 * Math.PI / 180;
  const path = (lat, col, name, lbl) => {
    const f = lat * Math.PI / 180; const pts = [];
    for (let h = -90; h <= 90; h += 1) { const H = h * Math.PI / 180;
      const el = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H));
      const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(d) * Math.cos(f)) * 180 / Math.PI + 180;
      if (el > -0.01) pts.push([x0 + (az - 105) / 150 * (x1 - x0), yH - el * 180 / Math.PI * 6.6]); }
    const n = Math.floor(pts.length * p); g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 6; g.beginPath();
    pts.slice(0, Math.max(2, n)).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore();
    const m = pts[Math.floor(pts.length * (lat > 50 ? 0.5 : 0.5))]; txt(`${name} · ${lbl}`, lat > 50 ? m[0] : m[0], lat > 50 ? m[1] + 30 : m[1] - 24, { size: 26, w: 700, col, a: a * ss(0.6, 1, p) });
  };
  path(40.58, '#fb923c', 'Жеңіс', 'ең биігі ≈26°'); path(55.43, '#7dd3fc', 'Виноградовка', 'ең биігі ≈12°');
  txt('ОҢТҮСТІК-ШЫҒЫС', x0 + 10, yH + 22, { size: 22, w: 600, al: 'left', a: a * 0.8 }); txt('ОҢТҮСТІК-БАТЫС', x1 - 10, yH + 22, { size: 22, w: 600, al: 'right', a: a * 0.8 });
}

window.__ready = true;
window.renderAt = (t) => { render(t); return true; };
