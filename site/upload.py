#!/usr/bin/env python3
"""public/ ішіндегі сабақ файлдарын Cloudflare KV-ге жүктейді (тек өзгергендерін).
Кілтті желі проксиі қосады; токен ортада: CLOUDFLARE_API_TOKEN болса соны, болмаса "proxy-injected" жібереді."""
import base64, hashlib, json, os, sys, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public')
NS = json.loads(''.join(l for l in open(os.path.join(os.path.dirname(ROOT), 'wrangler.jsonc')) if not l.strip().startswith('//')))['kv_namespaces'][0]['id']
TOK = os.environ.get('CLOUDFLARE_API_TOKEN', 'proxy-injected')
API = 'https://api.cloudflare.com/client/v4'

def call(method, path, data=None):
    body = json.dumps(data).encode() if data is not None else None
    r = urllib.request.Request(API + path, data=body, method=method, headers={'Authorization': 'Bearer ' + TOK, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(r, timeout=300) as f:
        d = json.loads(f.read())
    if not d.get('success'):
        sys.exit(f'API error {path}: {d.get("errors")}')
    return d

acc = os.environ.get('CLOUDFLARE_ACCOUNT_ID') or call('GET', '/accounts')['result'][0]['id']
base = f'/accounts/{acc}/storage/kv/namespaces/{NS}'

have, cursor = {}, ''
while True:
    d = call('GET', f'{base}/keys?prefix=f:&limit=1000' + (f'&cursor={cursor}' if cursor else ''))
    for k in d['result']:
        have[k['name']] = (k.get('metadata') or {}).get('sha')
    cursor = d.get('result_info', {}).get('cursor')
    if not cursor:
        break

local = {}
for dp, _, fs in os.walk(ROOT):
    for f in fs:
        full = os.path.join(dp, f)
        local['f:/' + os.path.relpath(full, ROOT).replace(os.sep, '/')] = full

batch, size, sent = [], 0, 0
def flush():
    global batch, size, sent
    if batch:
        call('PUT', f'{base}/bulk', batch)
        sent += len(batch)
        print(f'  ↑ {len(batch)} файл ({size // 1024} КБ)')
    batch, size = [], 0

for key, full in sorted(local.items()):
    raw = open(full, 'rb').read()
    sha = hashlib.sha256(raw).hexdigest()
    if have.get(key) == sha:
        continue
    if len(raw) > 25 * 1024 * 1024:
        sys.exit(f'{key}: 25 МБ-тан үлкен')
    b64 = base64.b64encode(raw).decode()
    if size + len(b64) > 40 * 1024 * 1024:
        flush()
    batch.append({'key': key, 'value': b64, 'base64': True, 'metadata': {'sha': sha, 'size': len(raw)}})
    size += len(b64)
flush()

gone = [k for k in have if k not in local]
if gone:
    call('POST', f'{base}/bulk/delete', gone)
print(f'Жүктелді: {sent}, өзгермеген: {len(local) - sent}, өшірілді: {len(gone)}')
