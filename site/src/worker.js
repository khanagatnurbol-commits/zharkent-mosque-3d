// «Claude-қа тапсыр» курс сайты: логин-пароль, 3 айлық қолжетімділік, админ панель.
// KV: u:<login> — оқушы; cfg — баптаулар; admin — админ пароль хэші; key — қолтаңба кілті; rl:<ip> — қате кіру саны.
import { landingPage, loginPage, adminPage, accountBar } from './pages.js';

const enc = new TextEncoder();
const DAY = 86400000;
const DEF = { price: '4 990', days: 90, kaspi: '', kaspiName: '', kaspiLink: '', wa: '77071011871', maxDev: 2 };
// Логинсіз ашылатын файлдар (сату бетіндегі тегін үзінді)
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', mp4: 'video/mp4', mp3: 'audio/mpeg', jpg: 'image/jpeg', png: 'image/png', zip: 'application/zip' };
// Файлдар KV-да сақталады: f:<жол> → мазмұн, metadata {sha, size}
async function serveFile(env, req, path, cache) {
  const r = await env.KV.getWithMetadata('f:' + path, { type: 'arrayBuffer', cacheTtl: 3600 });
  if (!r.value) return new Response('Not found', { status: 404 });
  const ext = path.split('.').pop().toLowerCase();
  const etag = '"' + (r.metadata?.sha || '').slice(0, 20) + '"';
  const h = { 'content-type': TYPES[ext] || 'application/octet-stream', 'etag': etag, 'accept-ranges': 'bytes', 'cache-control': cache };
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: h });
  const buf = r.value, size = buf.byteLength;
  const m = (req.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] || m[2])) {
    let a = m[1] ? +m[1] : size - +m[2], b = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (a < 0) a = 0;
    if (a >= size || a > b) return new Response(null, { status: 416, headers: { ...h, 'content-range': `bytes */${size}` } });
    return new Response(buf.slice(a, b + 1), { status: 206, headers: { ...h, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': String(b - a + 1) } });
  }
  return new Response(req.method === 'HEAD' ? null : buf, { headers: { ...h, 'content-length': String(size) } });
}
const PUBLIC = new Set(['/video/s1.mp4', '/video/s1.jpg', '/video/demo-reels.jpg', '/video/demo-reels.mp4', '/video/ru/s1.mp4', '/video/ru/s1.jpg']);

const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const rstr = (n, al) => { let s = ''; while (s.length < n) for (const x of rnd(n * 2)) { if (x < 256 - (256 % al.length) && s.length < n) s += al[x % al.length]; } return s; };
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const eq = (a, b) => { a = String(a); b = String(b); if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };

let keyCache = null;
async function hkey(env) {
  if (keyCache) return keyCache;
  let k = await env.KV.get('key');
  if (!k) { k = b64u(rnd(32)); await env.KV.put('key', k); }
  return (keyCache = await crypto.subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']));
}
const sign = async (env, s) => b64u(await crypto.subtle.sign('HMAC', await hkey(env), enc.encode(s)));

const cookies = req => Object.fromEntries((req.headers.get('cookie') || '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
const setC = (n, v, age) => `${n}=${encodeURIComponent(v)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
const html = (b, s = 200, h = {}) => new Response(b, { status: s, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', ...h } });
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
const redirect = (to, h = {}) => new Response(null, { status: 302, headers: { location: to, 'cache-control': 'no-store', ...h } });

const cfg = async env => ({ ...DEF, ...((await env.KV.get('cfg', 'json')) || {}) });
const getUser = (env, login) => env.KV.get('u:' + login, 'json');
async function putUser(env, u) {
  const meta = { name: u.name.slice(0, 80), phone: u.phone, exp: u.exp, dev: u.devices.length, logins: u.logins || 0, last: u.last || 0, created: u.created };
  await env.KV.put('u:' + u.login, JSON.stringify(u), { metadata: meta });
}
const ip = req => req.headers.get('cf-connecting-ip') || 'local';
async function limited(env, req, kind) { return +((await env.KV.get(`rl:${kind}:${ip(req)}`)) || 0) >= 10; }
async function fail(env, req, kind) { const k = `rl:${kind}:${ip(req)}`; const n = +((await env.KV.get(k)) || 0) + 1; await env.KV.put(k, String(n), { expirationTtl: 900 }); }

// Оқушы сессиясы: cookie s = login.sid.t.sig
async function session(req, env) {
  const c = cookies(req).s; if (!c) return null;
  const [login, sid, t, sig] = c.split('.'); if (!sig) return null;
  if (!eq(sig, await sign(env, `s|${login}|${sid}|${t}`))) return null;
  const u = await getUser(env, login);
  if (!u || u.exp < Date.now()) return null;
  // KV жаңарту бірнеше секундта таралады: жаңа ғана кірген құрылғыны 2 минут сенімге аламыз
  if (!u.devices.some(d => d.sid === sid) && Date.now() - +t > 120000) return null;
  return u;
}

// Админ сессиясы: cookie a = exp.sig (пароль ауысса — бәрі жарамсыз)
async function isAdmin(req, env) {
  const c = cookies(req).a; if (!c) return false;
  const [exp, sig] = c.split('.'); if (!sig || +exp < Date.now()) return false;
  const ah = await env.KV.get('admin'); if (!ah) return false;
  return eq(sig, await sign(env, `a|${exp}|${ah}`));
}
async function adminCookie(env) { const exp = Date.now() + 30 * DAY; const ah = await env.KV.get('admin'); return setC('a', `${exp}.${await sign(env, `a|${exp}|${ah}`)}`, 30 * 86400); }
async function checkPass(stored, pass) { const [salt, h] = String(stored).split('$'); return eq(await sha(salt + pass), h); }
async function hashPass(pass) { const salt = b64u(rnd(12)); return `${salt}$${await sha(salt + pass)}`; }

const newPass = () => rstr(8, 'abcdefghjkmnpqrstuvwxyz23456789');

async function adminApi(req, env, path) {
  const m = req.method;
  const body = m === 'POST' ? await req.json().catch(() => ({})) : {};
  if (path === 'state') return json({ setup: !(await env.KV.get('admin')), authed: await isAdmin(req, env) });
  if (path === 'setup' && m === 'POST') {
    if (await env.KV.get('admin')) return json({ error: 'exists' }, 409);
    if (await limited(env, req, 'adm')) return json({ error: 'many' }, 429);
    if (!env.SETUP_CODE || !eq(String(body.code || '').replace(/\s/g, '').toLowerCase(), String(env.SETUP_CODE).trim().toLowerCase())) { await fail(env, req, 'adm'); return json({ error: 'code' }, 403); }
    if (String(body.password || '').length < 8) return json({ error: 'short' }, 400);
    await env.KV.put('admin', await hashPass(String(body.password)));
    return json({ ok: true }, 200, { 'set-cookie': await adminCookie(env) });
  }
  if (path === 'login' && m === 'POST') {
    if (await limited(env, req, 'adm')) return json({ error: 'many' }, 429);
    const ah = await env.KV.get('admin');
    if (!ah || !(await checkPass(ah, String(body.password || '')))) { await fail(env, req, 'adm'); return json({ error: 'bad' }, 403); }
    return json({ ok: true }, 200, { 'set-cookie': await adminCookie(env) });
  }
  if (!(await isAdmin(req, env))) return json({ error: 'auth' }, 401);
  // CSRF: тек осы сайттан келген сұрау
  if (m === 'POST' && req.headers.get('x-admin') !== '1') return json({ error: 'csrf' }, 403);

  if (path === 'logout') return json({ ok: true }, 200, { 'set-cookie': setC('a', '', 0) });
  if (path === 'password' && m === 'POST') {
    const ah = await env.KV.get('admin');
    if (!(await checkPass(ah, String(body.old || '')))) return json({ error: 'bad' }, 403);
    if (String(body.password || '').length < 8) return json({ error: 'short' }, 400);
    await env.KV.put('admin', await hashPass(String(body.password)));
    return json({ ok: true }, 200, { 'set-cookie': await adminCookie(env) });
  }
  if (path === 'cfg') {
    if (m === 'POST') {
      const c = await cfg(env);
      for (const k of Object.keys(DEF)) if (k in body) c[k] = typeof DEF[k] === 'number' ? Math.max(1, Math.min(k === 'maxDev' ? 10 : 3650, parseInt(body[k]) || DEF[k])) : String(body[k]).slice(0, 300);
      await env.KV.put('cfg', JSON.stringify(c));
      return json(c);
    }
    return json(await cfg(env));
  }
  if (path === 'users' && m === 'GET') {
    const out = []; let cursor;
    do { const r = await env.KV.list({ prefix: 'u:', cursor }); for (const k of r.keys) out.push({ login: k.name.slice(2), ...(k.metadata || {}) }); cursor = r.list_complete ? null : r.cursor; } while (cursor);
    out.sort((a, b) => (b.created || 0) - (a.created || 0));
    return json(out);
  }
  if (path === 'users' && m === 'POST') {
    const c = await cfg(env);
    const name = String(body.name || '').trim().slice(0, 80) || '—';
    const phone = String(body.phone || '').replace(/[^\d+]/g, '').slice(0, 16);
    const days = Math.max(1, Math.min(3650, parseInt(body.days) || c.days));
    let login; do { login = 'k' + rstr(6, '0123456789'); } while (await getUser(env, login));
    const pass = newPass(); const salt = b64u(rnd(12));
    const u = { login, name, phone, salt, hash: await sha(salt + pass), exp: Date.now() + days * DAY, devices: [], logins: 0, created: Date.now(), lang: body.lang === 'ru' ? 'ru' : 'kk' };
    await putUser(env, u);
    return json({ login, pass, name, phone, exp: u.exp, lang: u.lang });
  }
  const um = path.match(/^users\/([a-z0-9]{3,32})$/);
  if (um && m === 'POST') {
    const u = await getUser(env, um[1]); if (!u) return json({ error: 'nouser' }, 404);
    const a = body.action; let pass;
    if (a === 'delete') { await env.KV.delete('u:' + u.login); return json({ ok: true }); }
    if (a === 'extend') { const d = parseInt(body.days) || (await cfg(env)).days; u.exp = Math.max(u.exp, Date.now()) + d * DAY; }
    else if (a === 'reset') u.devices = [];
    else if (a === 'newpass') { pass = newPass(); u.salt = b64u(rnd(12)); u.hash = await sha(u.salt + pass); u.devices = []; }
    else if (a === 'edit') { if (body.name) u.name = String(body.name).slice(0, 80); if ('phone' in body) u.phone = String(body.phone).replace(/[^\d+]/g, '').slice(0, 16); if (body.lang) u.lang = body.lang === 'ru' ? 'ru' : 'kk'; }
    else return json({ error: 'action' }, 400);
    await putUser(env, u);
    return json({ ok: true, login: u.login, name: u.name, phone: u.phone, exp: u.exp, lang: u.lang, ...(pass ? { pass } : {}) });
  }
  return json({ error: 'notfound' }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url); const p = url.pathname;

    if (p === '/admin') return html(adminPage());
    if (p.startsWith('/admin/api/')) return adminApi(req, env, p.slice(11));

    if (p === '/login' && req.method === 'POST') {
      if (await limited(env, req, 'lg')) return redirect('/login?e=many');
      const f = await req.formData();
      const login = String(f.get('login') || '').trim().toLowerCase();
      const pass = String(f.get('password') || '').trim().toLowerCase();
      const u = /^[a-z0-9]{3,32}$/.test(login) ? await getUser(env, login) : null;
      if (!u || !eq(await sha(u.salt + pass), u.hash)) { await fail(env, req, 'lg'); return redirect('/login?e=bad'); }
      if (u.exp < Date.now()) return redirect('/login?e=expired');
      const c = await cfg(env);
      const sid = b64u(rnd(12)), t = Date.now();
      u.devices.push({ sid, t, ua: (req.headers.get('user-agent') || '').slice(0, 120) });
      while (u.devices.length > c.maxDev) u.devices.shift(); // ең ескі құрылғы шығып қалады
      u.logins = (u.logins || 0) + 1; u.last = t;
      await putUser(env, u);
      const sig = await sign(env, `s|${login}|${sid}|${t}`);
      return redirect('/#home', { 'set-cookie': setC('s', `${login}.${sid}.${t}.${sig}`, Math.ceil((u.exp - t) / 1000)) });
    }
    if (p === '/login') return html(loginPage(await cfg(env), url.searchParams.get('e')));
    if (p === '/logout') {
      const u = await session(req, env);
      if (u) { const sid = cookies(req).s.split('.')[1]; u.devices = u.devices.filter(d => d.sid !== sid); await putUser(env, u); }
      return redirect('/', { 'set-cookie': setC('s', '', 0) });
    }

    if (PUBLIC.has(p)) return serveFile(env, req, p, 'public, max-age=86400');

    const u = await session(req, env);
    if (!u) {
      if (p === '/' || p === '/index.html') return html(landingPage(await cfg(env), url.origin));
      if ((req.headers.get('accept') || '').includes('text/html')) return redirect('/');
      return new Response('Unauthorized', { status: 401, headers: { 'cache-control': 'no-store' } });
    }

    if (p === '/' || p === '/index.html') {
      const r = await serveFile(env, new Request(req.url), '/index.html', 'no-store');
      const res = new HTMLRewriter().on('body', { element: e => e.append(accountBar(u), { html: true }) }).transform(r);
      const out = new Response(res.body, res);
      out.headers.set('cache-control', 'no-store');
      out.headers.delete('content-length');
      return out;
    }
    return serveFile(env, req, decodeURIComponent(p), 'private, max-age=86400');
  },
};
