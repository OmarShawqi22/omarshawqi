# Generates theme-light.css for omarshawqi.dev from style.css + refresh.css.
# Every rule that sets a colour gets a light-theme twin scoped to html[data-theme="light"],
# with the colour remapped: dark navy surfaces -> soft blue-white, light text -> deep navy,
# brand blues kept (slightly deeper), dark shadows -> soft navy shadows. Keyframes that carry
# colours get a "-lt" twin and the animations that use them are pointed at it.
# usage: python tools/gen_light.py .   (from the repo root; writes theme-light.gen.css)
# Re-run it after any colour change in style.css or refresh.css. Hand-tuned fixes live in theme.css.
import colorsys, re, sys

SITE = sys.argv[1]
FILES = ['style.css', 'refresh.css']
SCOPE = 'html[data-theme="light"]'
ROOT_CLASSES = ('.motion-ready',)  # classes that live on <html>

NAMED = {'white': (255, 255, 255, 1.0), 'black': (0, 0, 0, 1.0)}
COLOR_RE = re.compile(r'#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{4}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)|\b(?:white|black)\b')
TEXT_PROPS = {'color', 'fill', 'stroke', 'caret-color', '-webkit-text-fill-color', '-webkit-text-stroke', '-webkit-text-stroke-color', 'text-decoration-color', 'outline-color'}
SHADOW_PROPS = {'box-shadow', 'text-shadow'}
COLOR_PROPS = TEXT_PROPS | SHADOW_PROPS | {'background', 'background-color', 'background-image', 'border', 'border-color', 'border-top', 'border-right',
    'border-bottom', 'border-left', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'border-image',
    'outline', 'filter', 'accent-color', 'column-rule', 'scrollbar-color', 'mask', 'mask-image', '-webkit-mask', '-webkit-mask-image', 'stop-color'}


def parse_color(tok):
    t = tok.lower()
    if t in NAMED:
        return NAMED[t]
    if t.startswith('#'):
        h = t[1:]
        if len(h) in (3, 4):
            h = ''.join(c * 2 for c in h)
        r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
        return r, g, b, a
    nums = re.findall(r'[-\d.]+%?', t)
    vals = []
    for n in nums[:3]:
        vals.append(float(n[:-1]) * 2.55 if n.endswith('%') else float(n))
    a = 1.0
    if len(nums) > 3:
        n = nums[3]
        a = float(n[:-1]) / 100 if n.endswith('%') else float(n)
    return vals[0], vals[1], vals[2], a


def fmt(r, g, b, a):
    r, g, b = (max(0, min(255, round(x))) for x in (r, g, b))
    if a >= 0.999:
        return '#%02x%02x%02x' % (r, g, b)
    return 'rgba(%d, %d, %d, %s)' % (r, g, b, ('%.3f' % a).rstrip('0').rstrip('.'))


def remap(tok, role):
    r, g, b, a = parse_color(tok)
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if role == 'shadow':
        if l < 0.3:                       # dark drop shadows -> soft navy shadows
            return fmt(15, 23, 42, a * 0.22)
        if l > 0.85 and s < 0.3:          # white inner highlights stay subtle
            return fmt(255, 255, 255, min(1, a * 3))
        h2, l2, s2 = h, min(l, 0.55), s  # coloured glows: keep hue, calmer
        r2, g2, b2 = colorsys.hls_to_rgb(h2, l2, s2)
        return fmt(r2 * 255, g2 * 255, b2 * 255, a * 0.45)
    if l >= 0.72:
        # light text / white overlays -> deep navy (same alpha)
        l2 = 0.10 + (1 - l) * 0.9
        s2 = max(s, 0.45) if s > 0.15 else 0.35
        h2 = h if s > 0.15 else 0.61
        if role == 'surface' and a >= 0.999 and s < 0.15:
            # an opaque white surface (logo tiles, chips) stays white
            return fmt(r, g, b, a)
    elif l <= 0.3:
        # dark navy surfaces -> soft blue-white; glassy ones become frosted white
        # keep the depth order: the page (darkest) becomes a soft blue-white,
        # raised panels (lighter navy) become white
        l2 = min(0.995, 0.955 + l * 0.32)
        s2 = min(s, 0.75) * 0.7
        h2 = h
        a = a if a >= 0.999 else max(a, min(0.92, a + 0.3))  # frosted, never thinner than the original
    else:
        if s < 0.25:                      # mid greys (muted text, rules)
            l2 = 0.95 - 0.85 * l
            s2, h2 = max(s, 0.18), h if s > 0.05 else 0.61
        elif role == 'text':              # brand blues used as text: deep enough to read on white
            l2, s2, h2 = min(l, 0.37), s, h
        else:                             # brand blues as fills, borders, gradients: a touch deeper
            l2, s2, h2 = l * 0.86, s, h
    r2, g2, b2 = colorsys.hls_to_rgb(h2, max(0, min(1, l2)), max(0, min(1, s2)))
    return fmt(r2 * 255, g2 * 255, b2 * 255, a)


def role_for(prop):
    if prop in SHADOW_PROPS or prop == 'filter':
        return 'shadow'
    if prop in TEXT_PROPS:
        return 'text'
    if prop.startswith('--'):
        return 'text' if re.search(r'ink|text|fg|mute|dim|white', prop) else 'surface'
    return 'surface'


URL_RE = re.compile(r"""url\((?:[^()"']|"[^"]*"|'[^']*')*\)""")
# self-contained components that already read well on a light page: left exactly as designed
SKIP_SEL = re.compile(r'\.wbtn')


def remap_value(prop, val, role=None):
    role = role or role_for(prop)
    # never touch colours inside url(...) (inline SVG masks/backgrounds)
    parts, last = [], 0
    for m in URL_RE.finditer(val):
        parts.append(COLOR_RE.sub(lambda c: remap(c.group(0), role), val[last:m.start()]))
        parts.append(m.group(0))
        last = m.end()
    parts.append(COLOR_RE.sub(lambda c: remap(c.group(0), role), val[last:]))
    return ''.join(parts)


def has_color(val):
    return bool(COLOR_RE.search(URL_RE.sub('', val)))


# ---------- a small CSS tokenizer: rules, nested at-rules, comments ----------
def strip_comments(s):
    return re.sub(r'/\*.*?\*/', '', s, flags=re.S)


def parse_block(s, i=0):
    nodes = []
    n = len(s)
    while i < n:
        while i < n and s[i] in ' \t\r\n':
            i += 1
        if i >= n or s[i] == '}':
            return nodes, i + 1
        j = i
        depth = 0
        while j < n and not (s[j] in '{;' and depth == 0):
            if s[j] == '(':
                depth += 1
            elif s[j] == ')':
                depth -= 1
            j += 1
        if j >= n:
            break
        head = s[i:j].strip()
        if s[j] == ';':                  # @import / @charset
            i = j + 1
            continue
        if head.startswith('@'):
            name = head.split()[0]
            if name in ('@media', '@supports', '@layer', '@container'):
                children, i = parse_block(s, j + 1)
                nodes.append(('at', head, children))
            else:                         # @keyframes, @font-face: keep raw body
                k = j + 1
                d = 1
                while d:
                    d += {'{': 1, '}': -1}.get(s[k], 0)
                    k += 1
                nodes.append(('raw', head, s[j + 1:k - 1]))
                i = k
        else:
            k = s.index('}', j)
            nodes.append(('rule', head, s[j + 1:k]))
            i = k + 1
    return nodes, i


def split_decls(body):
    out, cur, depth = [], '', 0
    for ch in body:
        if ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
        if ch == ';' and depth == 0:
            out.append(cur)
            cur = ''
        else:
            cur += ch
    out.append(cur)
    res = []
    for d in out:
        if ':' not in d:
            continue
        p, v = d.split(':', 1)
        p, v = p.strip().lower() if not p.strip().startswith('--') else p.strip(), v.strip()
        if p and v:
            res.append((p, v))
    return res


def scope_sel(sel):
    parts, cur, depth = [], '', 0
    for ch in sel:
        if ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        if ch == ',' and depth == 0:
            parts.append(cur)
            cur = ''
        else:
            cur += ch
    parts.append(cur)
    out = []
    for p in parts:
        p = p.strip()
        if not p:
            continue
        if p.startswith(':root'):
            out.append(SCOPE + p[5:])
        elif re.match(r'html\b', p):
            out.append(SCOPE + p[4:])
        elif p.startswith(ROOT_CLASSES):
            out.append(SCOPE + p)
        else:
            out.append(SCOPE + ' ' + p)
    return ', '.join(out)


coloured_kf = {}


def emit(nodes, indent=''):
    out = []
    for node in nodes:
        if node[0] == 'rule':
            _, sel, body = node
            if SKIP_SEL.search(sel):
                continue
            decls = []
            allds = split_decls(body)
            bg_family = lambda p: p.startswith('background') or p == '-webkit-background-clip'
            # gradient text: the background IS the letters, so its colours are text colours
            clip_text = any(p in ('background-clip', '-webkit-background-clip') and 'text' in v for p, v in allds)
            bg_role = 'text' if clip_text else None

            def is_fill(v):
                cs = COLOR_RE.findall(v)
                if not cs or 'url(' in v:
                    return False
                for c in cs:
                    r, g, b, a = parse_color(c)
                    h, l, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
                    if a < 0.6 or sat < 0.45 or not (0.3 < l < 0.75):
                        return False
                return True
            on_fill = not clip_text and any(p in ('background', 'background-color', 'background-image') and is_fill(v) for p, v in allds)
            for p, v in allds:
                imp = ' !important' if '!important' in v else ''
                vv = v.replace('!important', '').strip()
                if p == 'color' and on_fill and has_color(vv):
                    decls.append(f'{p}: {vv}{imp}')  # text on a brand-coloured fill keeps its colour
                elif (p in COLOR_PROPS or p.startswith('--')) and has_color(vv):
                    decls.append(f'{p}: {remap_value(p, vv, bg_role if bg_family(p) else None)}{imp}')
                elif p in COLOR_PROPS and not p.startswith('--'):
                    # no literal colour (transparent, none, var(), inherit...): replay it anyway so the
                    # light rules keep the same cascade order between themselves
                    decls.append(f'{p}: {vv}{imp}')
                elif p in ('animation', 'animation-name'):
                    names = [k for k in coloured_kf if re.search(r'(?<![\w-])' + re.escape(k) + r'(?![\w-])', vv)]
                    if names:
                        for k in names:
                            vv = re.sub(r'(?<![\w-])' + re.escape(k) + r'(?![\w-])', k + '-lt', vv)
                        decls.append(f'{p}: {vv}{imp}')
            # a background shorthand resets clip/size/position: replay the rule's whole
            # background family in its original order (gradient text, sliding pills)
            if any(d.split(':', 1)[0] == 'background' for d in decls):
                fam = []
                for p, v in allds:
                    if bg_family(p):
                        imp = ' !important' if '!important' in v else ''
                        vv = v.replace('!important', '').strip()
                        fam.append(f'{p}: {remap_value(p, vv, bg_role) if has_color(vv) else vv}{imp}')
                decls = [d for d in decls if not bg_family(d.split(':', 1)[0])] + fam
            if decls and not sel.startswith(('from', 'to')):
                out.append(f'{indent}{scope_sel(sel)} {{ ' + '; '.join(decls) + '; }')
        elif node[0] == 'at':
            inner = emit(node[2], indent + '  ')
            if inner:
                out.append(f'{indent}{node[1]} {{\n' + '\n'.join(inner) + f'\n{indent}}}')
    return out


all_nodes = []
for f in FILES:
    css = strip_comments(open(f'{SITE}/{f}', encoding='utf-8').read())
    nodes, _ = parse_block(css)
    all_nodes.append((f, nodes))

# keyframes with colours -> "-lt" twins
kf_out = []
def find_kf(nodes):
    for node in nodes:
        if node[0] == 'raw' and node[1].startswith('@keyframes') and COLOR_RE.search(node[2]):
            name = node[1].split()[1]
            frames, _ = parse_block(node[2])
            body = []
            for fr in frames:
                if fr[0] != 'rule':
                    continue
                decls = []
                for p, v in split_decls(fr[2]):
                    if (p in COLOR_PROPS or p.startswith('--')) and COLOR_RE.search(v):
                        v = remap_value(p, v)
                    decls.append(f'{p}: {v}')
                body.append(f'  {fr[1]} {{ ' + '; '.join(decls) + '; }')
            coloured_kf[name] = True
            kf_out.append(f'@keyframes {name}-lt {{\n' + '\n'.join(body) + '\n}')
        elif node[0] == 'at':
            find_kf(node[2])
for _, nodes in all_nodes:
    find_kf(nodes)

lines = ['/* GENERATED by gen_light.py from style.css + refresh.css - do not hand-edit; run python tools/gen_light.py . to rebuild; hand fixes go in theme.css */']
for f, nodes in all_nodes:
    lines.append(f'\n/* ---- from {f} ---- */')
    lines += emit(nodes)
lines.append('\n/* ---- keyframes ---- */')
lines += kf_out
open(f'{SITE}/theme-light.gen.css', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('rules:', sum(1 for l in lines if l.startswith(SCOPE) or l.startswith('  ' + SCOPE)), 'keyframes:', len(kf_out))
