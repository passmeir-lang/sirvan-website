#!/usr/bin/env python3
"""Crawl the static export (out/) and report SEO/link problems. Exit 1 on errors.
Usage: python3 scripts/crawl-out.py [out_dir] [--json report.json]"""
import sys, os, re, json
from bs4 import BeautifulSoup
from urllib.parse import urlparse, unquote
OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'out'
SITE = 'https://sirvankhodrobar.ir'
pages = {}
for root, _, files in os.walk(OUT):
    for f in files:
        if f == 'index.html' or (f.endswith('.html') and root == OUT):
            p = os.path.join(root, f)
            rel = '/' + os.path.relpath(p, OUT).replace('\\', '/')
            route = rel[:-len('index.html')] if rel.endswith('index.html') else rel
            pages[route] = p
def exists(path):
    path = unquote(path.split('#')[0].split('?')[0])
    if path in pages: return True
    fp = os.path.join(OUT, path.lstrip('/'))
    return os.path.isfile(fp) or os.path.isfile(os.path.join(fp, 'index.html'))
redirects = {}
rp = os.path.join(OUT, '_redirects')
if os.path.exists(rp):
    for line in open(rp, encoding='utf8'):
        parts = line.split()
        if len(parts) >= 2 and not line.startswith('#'): redirects[parts[0]] = parts[1]
errors, warns, rows = [], [], []
inbound = {r: 0 for r in pages}
titles, descs = {}, {}
for route, fp in sorted(pages.items()):
    s = BeautifulSoup(open(fp, encoding='utf8').read(), 'lxml')
    html = s.find('html')
    t = (s.title.string or '').strip() if s.title else ''
    d = s.find('meta', attrs={'name': 'description'}); d = d['content'].strip() if d else ''
    c = s.find('link', rel='canonical'); c = c['href'] if c else ''
    rb = s.find('meta', attrs={'name': 'robots'}); rb = rb['content'] if rb else ''
    h1 = [h.get_text(' ', strip=True) for h in s.find_all('h1')]
    noindex = 'noindex' in rb
    row = dict(route=route, title=t, tlen=len(t), desc_len=len(d), canonical=c, robots=rb, h1=len(h1))
    if route in ('/404.html', '/_not-found/', '/404/'):
        rows.append(row); continue
    if html is None or html.get('lang') != 'fa' or html.get('dir') != 'rtl': errors.append((route, 'lang/dir missing'))
    if not t: errors.append((route, 'no title'))
    if not d: errors.append((route, 'no meta description'))
    if not noindex:
        exp = SITE + route
        if c != exp: errors.append((route, f'canonical mismatch: {c} != {exp}'))
        titles.setdefault(t, []).append(route); descs.setdefault(d, []).append(route)
        if len(t) > 65: warns.append((route, f'title long ({len(t)})'))
        if len(d) > 170: warns.append((route, f'description long ({len(d)})'))
        if len(d) < 70: warns.append((route, f'description short ({len(d)})'))
    if not noindex and len(h1) != 1: errors.append((route, f'h1 count {len(h1)}'))
    if not s.find('meta', property='og:title'): warns.append((route, 'no og:title'))
    _rb = s.find('meta', attrs={'name': 'robots'})
    if not (_rb and 'noindex' in (_rb.get('content') or '')):
        for _prop in ('og:url', 'og:image'):
            if not s.find('meta', property=_prop): errors.append((route, f'no {_prop}'))
        if not s.find('meta', attrs={'name': 'twitter:image'}): warns.append((route, 'no twitter:image'))
    for sc in s.find_all('script', type='application/ld+json'):
        try:
            data = json.loads(sc.string or '')
            txt = json.dumps(data, ensure_ascii=False)
            if 'aggregateRating' in txt or '"Review"' in txt: warns.append((route, 'review/rating schema present'))
        except Exception as e: errors.append((route, f'invalid JSON-LD: {e}'))
    for img in s.find_all('img'):
        if img.get('alt') is None: errors.append((route, f'img without alt {img.get("src")}'))
    for a in s.find_all('a', href=True):
        h = a['href']
        if h.startswith(('tel:', 'mailto:', 'sms:', '#', 'javascript:')):
            if h.startswith('tel:') and not re.fullmatch(r'tel:\+98\d{10}', h): errors.append((route, f'bad tel {h}'))
            continue
        u = urlparse(h)
        if u.scheme in ('http', 'https'):
            if u.netloc in ('sirvankhodrobar.ir',): h = u.path or '/'
            else:
                if 'wa.me' in u.netloc and not re.match(r'^/98\d{10}$', u.path): errors.append((route, f'bad whatsapp {h}'))
                continue
        if not h.startswith('/'): warns.append((route, f'relative link {h}')); continue
        path = h.split('#')[0].split('?')[0]
        if path in redirects: warns.append((route, f'link to redirect {path} -> {redirects[path]}')); continue
        if not path.endswith('/') and '.' not in path.rsplit('/', 1)[-1]: warns.append((route, f'link without trailing slash {path}'))
        if not exists(path): errors.append((route, f'broken link {path}'))
        p2 = path if path.endswith('/') else path + '/'
        if p2 in inbound and p2 != route: inbound[p2] += 1
    rows.append(row)
for t, rs in titles.items():
    if len(rs) > 1: errors.append((','.join(rs), f'duplicate title: {t}'))
for d, rs in descs.items():
    if len(rs) > 1: errors.append((','.join(rs), 'duplicate description'))
# sitemap
sm = open(os.path.join(OUT, 'sitemap.xml'), encoding='utf8').read()
locs = re.findall(r'<loc>(.*?)</loc>', sm)
smpaths = set(urlparse(l).path for l in locs)
for l in locs:
    p = urlparse(l).path
    if not exists(p): errors.append((p, 'sitemap URL not built'))
for route, fp in pages.items():
    if route.startswith(('/admin', '/404', '/_not-found')): continue
    s = open(fp, encoding='utf8').read()
    if 'noindex' in s[:20000] and route in smpaths: errors.append((route, 'noindex URL in sitemap'))
    if route not in smpaths and 'noindex' not in s[:20000]: warns.append((route, 'indexable page missing from sitemap'))
orphans = [r for r, n in inbound.items() if n == 0 and not r.startswith(('/admin', '/404', '/_not-found')) and r != '/']
for o in orphans: warns.append((o, 'orphan: no internal inbound links'))
print(f'pages={len(pages)} sitemap={len(locs)} errors={len(errors)} warnings={len(warns)}')
from collections import Counter
for (r, m) in errors[:200]: print('ERROR', r, '|', m)
wc = Counter(re.sub(r'\(.*', '', m).split(' /')[0] for _, m in warns)
print('warning kinds:', dict(wc))
if '--verbose' in sys.argv:
    for (r, m) in warns: print('WARN', r, '|', m)
if '--json' in sys.argv:
    json.dump(dict(rows=rows, errors=errors, warnings=warns), open(sys.argv[sys.argv.index('--json')+1], 'w'), ensure_ascii=False, indent=1)
sys.exit(1 if errors else 0)
