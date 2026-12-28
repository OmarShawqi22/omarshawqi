# Builds the Arabic pages (ar/*.html) from the English ones, plus ar/text.js (the Arabic strings script.js needs)
# and sitemap.xml. The Arabic wording lives in tools/ar_text.py.
#
#   python tools/build_ar.py        (from the repo root, after ANY change to a page, a style, a script or ar_text.py; run it last, just before publishing)
#
# Do not edit the files in ar/ by hand. The script stops with a list when an English text has no Arabic version.
import hashlib, html, io, json, os, re, sys
from urllib.parse import quote, unquote

sys.path.insert(0, os.path.dirname(__file__))
from ar_text import AR, KEEP

SITE = 'https://omarshawqi.dev'
PAGES = ['index.html', 'about.html', 'projects.html', 'contact.html']
CV_EN, CV_AR = '1i85Rg5xMcmeoHHpS-Fsw4YusQt8aVeJi/view?usp=drive_link', '1hweKn7cTZ2HvL1-ZVxnx6rxiwaG3Mkc5/view?usp=sharing'
missing = {}


def read(f):
    t = io.open(f, encoding='utf-8').read().replace('\r\n', '\n')
    return re.sub(r'(\.(?:css|js))\?v=[0-9a-f]{8}', r'\1', t) if f.endswith('.html') else t


def stamp(f):
    """Every page asks for its styles and scripts by a short mark of their content (theme.css?v=1a2b3c4d),
    so a published change shows at once instead of waiting for the browser to forget the old file."""
    def mark(m):
        name = m[2].lstrip('/') if m[2].startswith('/') else os.path.normpath(os.path.join(os.path.dirname(f), m[2])).replace('\\', '/')
        return f'{m[1]}{m[2]}?v={hashlib.sha1(read(name).encode()).hexdigest()[:8]}"'
    write(f, re.sub(r'((?:href|src)=")((?!https?:)[^"?]+\.(?:css|js))"', mark, read(f)))


def write(f, t):
    io.open(f, 'w', encoding='utf-8', newline='\n').write(t)


def url(page, ar=False):
    return SITE + '/' + ('ar/' if ar else '') + ('' if page == 'index.html' else page)


def tr(text, where):
    key = re.sub(r'\s+', ' ', html.unescape(text)).strip()
    if not key:
        return text
    if key in AR:
        lead, tail = re.match(r'\s*', text).group(), re.search(r'\s*$', text).group()
        return lead + html.escape(AR[key], quote=False) + tail
    if key == ',':
        return text.replace(',', '،')
    if key not in KEEP and re.search(r'[A-Za-z]{2}', key) and '@' not in key:
        missing[key] = where
    return text


def address(v):
    """Pages lead to their Arabic versions; files are shared with the English site, one folder up."""
    if v.startswith('https://orafdev.tech'):           # the studio's site has Arabic pages too
        return v.replace('https://orafdev.tech', 'https://orafdev.tech/ar', 1) + ('/' if v == 'https://orafdev.tech' else '')
    if v == '/motion/en/':                             # the motion portfolio: Arabic is its main page
        return '/motion/'
    if v.startswith('https://wa.me/') and '?text=' in v:  # the ready-made WhatsApp message, in Arabic
        base, msg = v.split('?text=')
        return base + '?text=' + quote(tr(unquote(msg), 'WhatsApp message'), safe='')
    if re.match(r'(https?:|mailto:|tel:|data:|#)', v):
        return v
    if re.match(r'/?(index|about|projects|contact)\.html', v):
        return v.lstrip('/')
    return v if v.startswith('/') else '../' + v


def tag(raw, page):
    if raw.startswith('<html'):
        return '<html lang="ar" dir="rtl">'
    if 'data-lang-link' in raw:
        return f'<a class="lang-switch" href="../{page}" hreflang="en" lang="en" aria-label="EN: English version" data-lang-link>'
    if raw.startswith('<meta'):
        if re.search(r'name="description"|property="og:(title|description|site_name)"', raw):
            return re.sub(r'(content=")([^"]*)', lambda m: m[1] + tr(m[2], page), raw)
        return re.sub(r'content="[^"]*"', f'content="{url(page, True)}"', raw) if 'og:url' in raw else raw
    if 'rel="canonical"' in raw:
        return re.sub(r'href="[^"]*"', f'href="{url(page, True)}"', raw)
    if 'rel="alternate"' in raw:
        return raw
    if 'fonts.googleapis.com/css2' in raw:
        return raw.replace('family=Inter', 'family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter')
    raw = re.sub(r'(\s(?:alt|aria-label|title|placeholder)=")([^"]*)', lambda m: m[1] + tr(m[2], page).replace('"', '&quot;'), raw)
    return re.sub(r'(\s(?:href|src|data-src|data-url|poster)=")([^"]*)', lambda m: m[1] + address(m[2]), raw)


def build(page):
    s = read(page)
    out, in_lang = [], False
    for p in re.findall(r'<!--[\s\S]*?-->|<script\b[\s\S]*?</script>|<svg\b[\s\S]*?</svg>|<[^>]+>|[^<]+', s):
        if p.startswith('<!'):
            out.append(p)
        elif p.startswith('<script'):
            p = re.sub(r'^(<script[^>]*\ssrc=")([^"]*)', lambda m: m[1] + address(m[2]), p)
            out.append(p.replace('href="theme-light.gen.css"', 'href="../theme-light.gen.css"'))
        elif p.startswith('<svg'):
            out.append(p)
        elif p[0] == '<':
            in_lang = in_lang or 'data-lang-link' in p
            out.append(tag(p, page))
        elif in_lang:
            out.append('EN'); in_lang = False
        else:
            out.append(tr(p, page))
    t = ''.join(out)
    t = t.replace('<link rel="stylesheet" href="../theme.css">', '<link rel="stylesheet" href="../theme.css">\n    <link rel="stylesheet" href="../rtl.css">', 1)
    t = t.replace('<script src="../script.js" defer>', '<script src="text.js" defer></script>\n<script src="../script.js" defer>', 1)
    t = re.sub(r'(>[^<]*C\+\+)', lambda m: m[1] + '\u200e', t)     # keep the plus signs after the C in a right-to-left line
    t = t.replace('<dt>الشهادات</dt>', '<dt>شهادة</dt>')             # after a number ("20") the word is singular
    t = t.replace('israf-cover.webp', 'israf-cover-ar.webp')          # the cover has words on it
    t = t.replace(CV_EN, CV_AR, 1)                                 # "Open my CV" opens the Arabic one
    return t.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- Written by tools/build_ar.py from the English page. Do not edit by hand. -->\n', 1)


# English pages: tell search engines about the two languages
for f in PAGES:
    s = re.sub(r'\n[ \t]*<link rel="alternate" hreflang="[^"]*" href="[^"]*">', '', read(f))
    alt = ''.join(f'\n    <link rel="alternate" hreflang="{l}" href="{u}">' for l, u in (('en', url(f)), ('ar', url(f, True)), ('x-default', url(f))))
    s = re.sub(r'(<link rel="canonical" href="[^"]*">)', lambda m: m[1] + alt, s, count=1)
    write(f, s)

built = {f: build(f) for f in PAGES}

# strings the scripts show: everything inside tx("...") plus the certificate list
code = read('script.js') + read('theme.js') + read('motion.js') + read('hero3d.js')
words = {}
certs = code[code.index('const certsData = ['):code.index('const LOGOS = {')]
labels = code[code.index('const LABELS = {'):code.index('const ICONS')]
strings = re.findall(r'\btx\("((?:[^"\\]|\\.)*)"', code)
strings += re.findall(r'\b(?:skill|name|org|year|desc|label): "((?:[^"\\]|\\.)*)"', certs) + re.findall(r': "([^"]*)"', labels)
strings += re.findall(r'"([^"]*)"', re.search(r'const phrases = \[(.*?)\]', code)[1])
for w in strings:
    if w in AR:
        words[w] = AR[w]
    elif w not in KEEP and re.search(r'[A-Za-z]{2}', w):
        missing[w] = 'script'

# certificate names shown as printed on the certificate
for w in re.findall(r'\bname: "((?:[^"\\]|\\.)*)"', certs):
    missing.pop(w, None)

if missing:
    print('No Arabic for:')
    for k, w in missing.items():
        print(f'  [{w}] {k}')
    sys.exit(1)

os.makedirs('ar', exist_ok=True)
for f, t in built.items():
    write('ar/' + f, t)
write('ar/text.js', '/* Written by tools/build_ar.py: the Arabic strings the scripts use. Do not edit by hand. */\nwindow.AR_TEXT = ' + json.dumps(words, ensure_ascii=False, indent=1) + ';\n')
for f in PAGES + ['404.html'] + ['ar/' + f for f in PAGES]:
    stamp(f)
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + ''.join(f'  <url><loc>{url(f, a)}</loc></url>\n' for a in (False, True) for f in PAGES)
      + ''.join(f'  <url><loc>{SITE}/motion/{p}</loc></url>\n' for p in ('', 'en/')) + '</urlset>\n')
print('ar/:', len(built), 'pages,', len(words), 'script strings')
