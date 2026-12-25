# Writes icons.css: the site's own small icon set, used through the same class names as before (<i class="fas fa-code">).
#   python tools/build_icons.py     (from the repo root, after adding an icon here)
# Every icon is a 24x24 drawing: L(...) = lines, F(...) = filled shape. It stops when a page uses an icon that is not here.
import glob, io, re, sys

L = lambda d, w=2: f'<g fill="none" stroke="#000" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round">{d}</g>'
P = lambda *ds: ''.join(f'<path d="{d}"/>' for d in ds)
F = lambda *ds: P(*ds)

ICONS = {
    # brands
    'whatsapp': F('M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z'),
    'github': F('M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3'),
    'linkedin-in': F('M5.4 7.2a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4ZM3.5 9h3.8v12H3.5zM9.6 9h3.6v1.7c.6-1 1.9-2 3.8-2 3.9 0 4.6 2.5 4.6 5.8V21h-3.8v-5.8c0-1.4 0-3.2-1.9-3.2s-2.5 1.5-2.5 3.1V21H9.6z'),
    'facebook-f': F('M9.1 23.3v-8H6.4v-3.7h2.7V10c0-4 1.9-6 5.8-6 .8 0 2 .2 2.6.3v3.3h-1.4c-1.9 0-2.7.8-2.7 2.7v1.3h3.9l-.7 3.7h-3.2v8z'),
    'instagram': L('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><path d="M17.3 6.7h.01"/>'),
    # arrows and signs
    'arrow-right': L(P('M4 12h16', 'M13.5 5.5 20 12l-6.5 6.5'), 2.3),
    'arrow-up-right-from-square': L(P('M14 4h6v6', 'M20 4l-9 9', 'M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4'), 2.2),
    'chevron-left': L(P('M15 5l-7 7 7 7'), 2.6), 'chevron-right': L(P('M9 5l7 7-7 7'), 2.6),
    'xmark': L(P('M5.5 5.5l13 13', 'M18.5 5.5l-13 13'), 2.4), 'check': L(P('M4.5 12.8l5 5L19.5 7'), 2.8),
    'play': F('M7.5 4.6c0-1 1.1-1.6 2-1.1l10.6 7.2c.8.6.8 1.8 0 2.4L9.500 20.500c-.9.5-2-.1-2-1.100z'),
    # things
    'code': L(P('M8 6.500 2.500 12 8 17.500', 'M16 6.500 21.500 12 16 17.500', 'M13.800 4.500l-3.600 15'), 2.2),
    'laptop-code': L('<rect x="4.500" y="4" width="15" height="11" rx="2"/>' + P('M2 19.500h20', 'M10.500 7.500 8.500 9.500l2 2', 'M13.500 7.500l2 2-2 2')),
    'graduation-cap': L(P('M12 4 1.800 9 12 14l10.200-5z', 'M6 11.500V17c1.800 1.600 3.800 2.300 6 2.300s4.200-.7 6-2.300v-5.500', 'M22 9.200V15')),
    'crown': L(P('M3 7.500l4.500 4L12 5l4.500 6.500 4.500-4L19.300 18H4.700z', 'M5 21h14')),
    'file-arrow-down': L(P('M13.500 2.500H7a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M13.500 2.500V8H19', 'M12 11v6.500', 'M9 14.800l3 3 3-3')),
    'envelope': L('<rect x="2.500" y="4.500" width="19" height="15" rx="2.500"/>' + P('M3.500 7l8.500 6 8.500-6')),
    'bullhorn': L(P('M3 10v4a1.500 1.500 0 0 0 1.500 1.500H8L19 20V4L8 8.500H4.500A1.500 1.500 0 0 0 3 10z', 'M8 8.500v7', 'M8.500 15.700l1 4.300h2.700', 'M22 10.500v3')),
    'book-open': L(P('M12 6.500C10 4.800 6.800 4.300 2.500 4.500v14c4.300-.2 7.500.3 9.500 2 2-1.700 5.200-2.200 9.500-2v-14c-4.300-.2-7.500.3-9.500 2z', 'M12 6.500v14')),
    'store': L(P('M4 10.500V20h16v-9.500', 'M3 9.500 5 4h14l2 5.500a2.600 2.600 0 0 1-4.500 1 3 3 0 0 1-4.500 0 3 3 0 0 1-4.500 0A2.600 2.600 0 0 1 3 9.500z', 'M9.500 20v-5h5v5')),
    'shield-halved': L(P('M12 2.500 4 5.500V11c0 5 3.300 8.700 8 10.500 4.700-1.800 8-5.500 8-10.500V5.500z', 'M8.500 11.800l2.500 2.500 4.500-4.800')),
    'seedling': L(P('M12 21v-9', 'M12 13.500C12 9 9 6.500 3 6.500c0 5 3.500 7.500 9 7z', 'M12 11c0-4.500 3-7.500 9-7.500 0 5.500-3.500 8.200-9 8z')),
    'rocket': L(P('M9 15l-3-3c1.500-5.500 6-9.300 14.500-9 .3 8.500-3.500 13-9 14.500z', 'M7.500 9.500 3.500 10 2.500 13.500 6 12', 'M14.500 16.500l-.5 4-3.500 1L12 18', 'M4 20c.2-1.800.8-3 2.300-3.700') + '<circle cx="14.500" cy="9.500" r="1.700"/>'),
    'pen-ruler': L(P('M14.500 4.500l5 5L8 21H3v-5z', 'M12 7l5 5', 'M4 3.500l4.500 4.500', 'M16 16l4.500 4.500')),
    'pen-nib': L(P('M14.500 3.500l6 6-3 1.500-3 7.500L3.500 20.500 5.500 9.500 13 6.500z', 'M3.500 20.500l6.300-6.300') + '<circle cx="11.200" cy="12.800" r="1.700"/>'),
    'paper-plane': L(P('M21.500 2.500 2.500 10l7.500 4 4 7.500z', 'M21.500 2.500 10 14')),
    'location-dot': L(P('M12 21.500c4.700-4.700 7-8.300 7-11.500a7 7 0 0 0-14 0c0 3.200 2.300 6.800 7 11.500z') + '<circle cx="12" cy="10" r="2.500"/>'),
    'language': L(P('M2.500 5.500h10', 'M7.500 3v2.500', 'M10.500 5.500c-1 4-3.500 7-7.500 9', 'M5 9c1.200 2.300 3 4 5.500 5', 'M12.500 20.500l4.500-10 4.500 10', 'M14.200 17h5.600')),
    'handshake': L(P('M2 6.500h3.500l3-1.500L12 6.500 15.500 5l3 1.500H22', 'M2 15.500h2.500l5 4.300a1.800 1.800 0 0 0 2.600-.2l7.400-4.100H22', 'M12 6.500 8.500 10a1.700 1.700 0 0 0 2.500 2.300l2-1.800 5.500 5', 'M12.500 19.500l-2-2', 'M15 17.800l-2.200-2.200')),
    'hand-holding-heart': L(P('M12.500 11.500 8.800 7.800a2.400 2.400 0 0 1 3.700-3 2.400 2.400 0 0 1 3.700 3z', 'M2.500 15.500h3l2.500-1.500h4.500a1.600 1.600 0 0 1 0 3.200H9.500', 'M14 16.800l5-2.600a1.600 1.600 0 0 1 1.700 2.700L14.500 21h-9l-3-.5')),
    'diagram-project': L('<rect x="2.500" y="3.500" width="6" height="6" rx="1.500"/><rect x="15.500" y="3.500" width="6" height="6" rx="1.500"/><rect x="11" y="14.500" width="6" height="6" rx="1.500"/>' + P('M8.500 6.500h7', 'M7 9.500l5 5')),
    'building-columns': L(P('M3 9 12 3.500 21 9z', 'M5.500 9v8.500', 'M10 9v8.500', 'M14 9v8.500', 'M18.500 9v8.500', 'M2.500 20.500h19')),
    'microchip': L('<rect x="6" y="6" width="12" height="12" rx="2"/>' + P('M9.500 2.500V6', 'M14.500 2.500V6', 'M9.500 18v3.500', 'M14.500 18v3.500', 'M2.500 9.500H6', 'M2.500 14.500H6', 'M18 9.500h3.500', 'M18 14.500h3.500')),
    'chart-column': L(P('M3 3v18h18', 'M8 17v-5', 'M13 17V7', 'M18 17v-8')),
    'briefcase': L('<rect x="2.500" y="7" width="19" height="13" rx="2.500"/>' + P('M8.500 7V5.500a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7', 'M2.500 12.500h19')),
}
ICONS['up-right-from-square'] = ICONS['arrow-up-right-from-square']

used = set()
for f in glob.glob('*.html') + ['script.js']:
    used |= set(re.findall(r'\bfa-([a-z0-9-]+)', io.open(f, encoding='utf-8').read()))
lost = used - set(ICONS)
if lost:
    sys.exit('No drawing for: ' + ', '.join(sorted(lost)))

out = ['/* Written by tools/build_icons.py. Do not edit by hand. */',
       '.fas, .fab { display: inline-block; font-style: normal; line-height: 1; text-rendering: auto; }',
       '.fas::before, .fab::before { content: ""; display: block; width: 1.1em; height: 1em; background: currentColor; -webkit-mask: var(--i) center / contain no-repeat; mask: var(--i) center / contain no-repeat; }']
for n in sorted(used):
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + re.sub(r'(\.\d*?)0+(?=\D)', lambda m: m[1] if m[1] != '.' else '', ICONS[n]) + '</svg>'
    out.append(f'.fa-{n} {{ --i: url("data:image/svg+xml,' + svg.replace('"', "'").replace('#', '%23').replace('<', '%3C').replace('>', '%3E') + '"); }')
io.open('icons.css', 'w', encoding='utf-8', newline='\n').write('\n'.join(out) + '\n')
print('icons.css:', len(used), 'icons')
