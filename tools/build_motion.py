# Writes the motion portfolio in two languages from the lists below: motion/index.html (Arabic, the main one) and motion/en/index.html.
#
#   python tools/build_motion.py        (from the repo root, after any change to the words here, motion/motion.css or motion/motion.js)
#
# Do not edit the two pages by hand. Every text is a pair (Arabic, English). data-i marks an element whose words change with the
# language, data-a one whose attributes change; motion.js pairs them one by one, so both pages must keep the same structure.
import hashlib, html, re
AR, EN = 0, 1
FILMS = [
 dict(id='lavish', name=('لافيش للعطور', 'Lavish Perfumes'), c=('#1a120d','#f6ecdc','#dcb277'), dur=29.8, place=('عطور، كوالالمبور، ماليزيا', 'Perfumes, Kuala Lumpur, Malaysia'),
  t=('عطر يحكي بلا كلام.','A scent told in very few words.'),
  d=('صور منتج ثابتة صارت مشهدًا من دخان ونار وماء.', 'Still product photos turned into smoke, fire and water.'), at=[0.6,2.5,5,7.7,12.4,17.4]),
 dict(id='rowad', name=('رواد الأفضل','Roaad Alafdal'), c=('#f2c80f','#14161a','#14161a'), dur=42, place=('نقل الركاب، بين السعودية واليمن', 'Coach travel, Saudi Arabia to Yemen'),
  t=('الإعلان على لوحات الطريق.','The road signs do the talking.'),
  d=('رحلة بباص ثلاثي الأبعاد، من السعودية إلى اليمن.', 'One trip in a 3D coach, from Saudi Arabia to Yemen.'), at=[1,7.2,14,21,29,35]),
 dict(id='topchef', name=('توب شيف','Top Chef'), c=('#a5140f','#fff1da','#ffc04a'), dur=42, place=('مطعم، صنعاء، اليمن', 'Restaurant, Sana’a, Yemen'),
  t=('اتبع الريحة.','Follow the smell.'),
  d=('خيط رائحة يلفّ صنعاء القديمة ويجمع الحارة على سفرة واحدة.', 'A ribbon of aroma winds through old Sana’a and brings the street to one table.'), at=[3.5,10.5,17.5,21.6,29.6,33]),
 dict(id='alttor', src='/motion/films/alttor.mp4?v=3', name=('الطور للهندسة والإنشاءات','Attoor'), c=('#232a36','#fbf3df','#e5ae2c'), dur=50, place=('هندسة وإنشاءات، مأرب، اليمن', 'Engineering and construction, Marib, Yemen'),
  t=('خط ذهبي يصير مبنى.','One gold line becomes a building.'),
  d=('مبنى يرتفع دورًا فوق دور حتى يصير الشعار.', 'It rises floor by floor until it turns into the logo.'), at=[3,7.4,12.5,24,29,43.6]),
 dict(id='mehal', src='/media/mehal.mp4', name=('مِهال','Mehal'), c=('#f4ccd3','#4a0c1e','#8a1a38'), dur=39.5, place=('متجر تجميل، صنعاء، اليمن', 'Beauty store, Sana’a, Yemen'),
  t=('من الخوف إلى الضمان.','From the fear to the guarantee.'),
  d=('يبدأ بخوف المشتري من المنتج المقلّد، وينتهي بالضمان.', 'It opens on the fear of a fake product and ends on the guarantee.'), at=[1,6.9,10,13.2,23,31]),
 dict(id='binbajash', name=('بن بجاش','Bin Bajash'), c=('#d8d0bf','#1c2220','#6f4a12'), dur=59.5, place=('واجهات إسمنتية، صنعاء، اليمن', 'Cement facades, Sana’a, Yemen'),
  t=('شعار محفور في الجدار.','The logo is carved into the wall.'),
  d=('جدار ثلاثي الأبعاد يُنحت ويمتلئ بالذهب.', 'A 3D wall that gets carved and filled with gold.'), at=[9.9,14.9,19.8,24.8,34.7,44.6]),
 dict(id='honey', src='/media/honey.mp4', name=('زهور الطبيعة','Zuhoor Al-Tabiah'), c=('#fcc337','#4d0f1c','#7a1a2c'), dur=33.5, place=('عسل يمني، صنعاء، اليمن', 'Yemeni honey, Sana’a, Yemen'),
  t=('مقاطع جوال صارت إعلانًا.','Phone clips, cut like a commercial.'),
  d=('مقاطع صوّرها صاحب المحل، داخل عالم من خلايا العسل.', 'Clips the owner shot himself, inside a honeycomb world.'), at=[1,8,11.6,14.4,19.5,31]),
 dict(id='himma', name=('أكاديمية همّة مؤمنة','Himmat Mu’mina Academy'), c=('#0d5560','#fdf0da','#f3cb7c'), dur=41.6, place=('تعليم القرآن أونلاين، الجزائر', 'Online Quran teaching, Algeria'),
  t=('أهلًا رمضان.','Welcome, Ramadan.'),
  d=('سلسلة مرسومة بالكامل، بلا موسيقى.', 'A fully illustrated series, with no music.'), at=[1,6.9,9,17.3,28,32.5]),
 dict(id='abubakr', src='/media/abubakr.mp4', name=('أبو بكر للنجارة والديكور','Abu Bakr'), c=('#38210f','#fdeedd','#f4b740'), dur=59.8, place=('نجارة وديكور، صنعاء، اليمن', 'Carpentry and interiors, Sana’a, Yemen'),
  t=('ورشة تظهر كأنها معرض.','A workshop shown as a showroom.'),
  d=('صور الأعمال الجاهزة في جولة واحدة بإضاءة دافئة.', 'Photos of finished work, as one walk in warm light.'), at=[1,15,20,25,30,40]),
 dict(id='orafdev-motion', src='/media/orafdev-motion.mp4', name=('ORAFDEV','ORAFDEV'), own=1, c=('#2438e8','#ffffff','#7ff0ff'), dur=20, place=('تطوير ويب، أونلاين', 'Web development, online'),
  t=('كل كلمة على الإيقاع.','Every word on the beat.'),
  d=('مكعبات وجسيمات وكلمات تتحرّك مع كل ضربة.', 'Cubes, particles and type that move on every beat.'), at=[3,4.5,9.9,11.6,14.2,17.6]),
 dict(id='orafdev-explainer', name=('ORAFDEV','ORAFDEV'), own=1, c=('#0a1030','#eaf0ff','#4cc3ff'), dur=29.3, place=('تطوير ويب، أونلاين', 'Web development, online'),
  t=('كل الخدمات في نصف دقيقة.','Every service in half a minute.'),
  d=('فيديو شرح بصوت عربي، من الفكرة إلى الإطلاق.', 'An explainer with an Arabic voice, from idea to launch.'), at=[1.4,8.5,11.4,17.4,23.9,28.4]),
 dict(id='orafdev-process', name=('ORAFDEV','ORAFDEV'), own=1, c=('#e9ebf2','#12141c','#2438e8'), dur=17.8, place=('تطوير ويب، أونلاين', 'Web development, online'),
  t=('ست مراحل في دفتر واحد.','Six stages in one notebook.'),
  d=('خط يد وقلم أحمر يشرحان مراحل المشروع.', 'Handwriting and a red pen explain how a project runs.'), at=[1.5,4.4,7.4,8.9,10.4,15]),
]
INDEX = [('lavish',('لافيش للعطور','Lavish Perfumes'),('إعلان، عربي وإنجليزي','Film, Arabic and English'),'#1a120d','#dcb277'), ('rowad',('رواد الأفضل','Roaad Alafdal'),('إعلان','Film'),'#f2c80f','#14161a'), ('topchef',('توب شيف','Top Chef'),('إعلان','Film'),'#a5140f','#ffd48a'), ('alttor',('الطور للهندسة والإنشاءات','Attoor'),('إعلان','Film'),'#e5ae2c','#232a36'), ('mehal',('مِهال','Mehal'),('إعلان','Film'),'#f4ccd3','#6d1530'), ('binbajash',('بن بجاش','Bin Bajash'),('إعلان','Film'),'#d8d0bf','#1c2220'), ('honey',('زهور الطبيعة','Zuhoor Al-Tabiah'),('إعلان','Film'),'#fcc337','#4d0f1c'), ('himma',('أكاديمية همّة مؤمنة','Himmat Mu’mina Academy'),('سلسلة إعلانات','Film series'),'#0d5560','#fdf0da'), ('abubakr',('أبو بكر للنجارة والديكور','Abu Bakr'),('إعلان','Film'),'#38210f','#f4b740'), ('layla',('Layla Moon','Layla Moon'),('بوسترات وقائمة طعام','Posters and menu'),'#f1e6d2','#7d1f1d'), ('ysu',('اتحاد الطلبة اليمنيين، AIU','Yemeni Students Union, AIU'),('هوية بصرية','Identity set'),'#8c1730','#ffffff'), ('java',('Next Stack و Momentum','Next Stack and Momentum'),('بوسترات فعاليات','Event posters'),'#0c0b1e','#8fa2ff')]
PLACES = {'rowad': ('السعودية واليمن', 'Saudi Arabia and Yemen'), 'alttor': ('مأرب، اليمن', 'Marib, Yemen'), 'lavish': ('كوالالمبور، ماليزيا', 'Kuala Lumpur, Malaysia'), 'topchef': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'mehal': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'binbajash': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'honey': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'himma': ('الجزائر', 'Algeria'), 'abubakr': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'layla': ('ماليزيا', 'Malaysia'), 'ysu': ('ألور ستار، ماليزيا', 'Alor Setar, Malaysia'), 'java': ('ألور ستار، ماليزيا', 'Alor Setar, Malaysia')}
SERVICES = [
 (('إعلانات فيديو','Advertising films'),('ريلز وستوري وحملات مدفوعة.','Reels, stories and paid campaigns.'),'topchef'),
 (('موشن جرافيك','Motion graphics'),('كلمات متحركة ومشاهد مرسومة.','Moving type and illustrated scenes.'),'himma'),
 (('ثلاثي الأبعاد','3D and product shots'),('منتجك في مشهد حي.','Your product in a living scene.'),'lavish'),
 (('تحريك الشعارات','Logo animation'),('شعار يرسم نفسه أو يُنحت.','A logo that draws or carves itself.'),'binbajash'),
 (('بوسترات وحملات','Posters and campaigns'),('هوية واحدة لكل المقاسات.','One look in every size.'),'layla'),
 (('عربي وإنجليزي','Arabic and English'),('نسخة مستقلة لكل لغة.','A separate version for each language.'),'lavish'),
]
STEPS = [
 (('الفكرة','Brief'),('ترسل المنتج والشعار. صور الجوال تكفي.','You send the product and logo. Phone photos are fine.')),
 (('النص والصوت','Script and voice'),('تسمع عينة قبل أن أبدأ الحركة.','You hear a sample before I animate.')),
 (('الشكل','Look'),('لقطات ثابتة بألوانك لتوافق عليها.','Still frames in your colours, for you to approve.')),
 (('الحركة والصوت','Motion and sound'),('الإعلان كاملًا، مع تعديلاتك.','The full film, with your changes.')),
 (('التسليم','Delivery'),('نسخة عالية الجودة ونسخة للواتساب.','A master file and one for WhatsApp.')),
]
LAYLA = [('kunafa',('كنافة، 6.50 رنجت','kunafa, RM 6.50')),('mandi',('مندي دجاج، 9 رنجت','chicken mandi, RM 9')),('shawarma',('شاورما عربية، 10 رنجت','Arabic shawarma, RM 10')),('edam',('إدام دجاج، 5.50 رنجت','chicken edam, RM 5.50')),('closed',('مغلق اليوم، نعود قريبًا','closed today, back soon'))]
LAYLA2 = [('kabsa',('كبسة دجاج، 9 رنجت','chicken kabsa, RM 9')),('bread',('خبز لبناني، 2.50 رنجت','Lebanese bread, RM 2.50'))]
YSU = [('general',('المجموعة العامة','General group')),('academic',('اللجنة الأكاديمية','Academic committee')),('media',('اللجنة الإعلامية','Media committee')),('religious',('اللجنة الدينية','Religious committee')),('sports',('اللجنة الرياضية والترفيهية','Sports and recreation committee')),('finance',('اللجنة المالية','Finance committee'))]
BIG = '<button class="big" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg><span></span></button>'

mark = lambda f: hashlib.sha1(open('motion/' + f, 'rb').read().replace(b'\r\n', b'\n')).hexdigest()[:8]
SITE = 'https://omarshawqi.dev'


def build(L):
    e = html.escape
    _ = lambda ar, en: (ar, en)[L]
    p = lambda pair: e(pair[L], quote=False)
    q = lambda pair: e(pair[L])
    wa = 'https://wa.me/967772291980?text=' + _('%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%20%D8%B9%D9%85%D8%B1%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%A5%D8%B9%D9%84%D8%A7%D9%86%D9%8B%D8%A7%20%D9%84%D8%B4%D8%B1%D9%83%D8%AA%D9%8A.', 'Hi%20Omar%2C%20I%27d%20like%20an%20ad%20for%20my%20business.')
    title, desc = _('عمر شوقي | مصمم موشن جرافيك وإعلانات', 'Omar Shawqi | Motion and graphic designer'), _('إعلانات فيديو وموشن جرافيك وتصميم حملات بالعربية والإنجليزية من عمر شوقي. شاهد الأعمال واعرف لمن صُنع كل عمل.', 'Advertising films, motion graphics and campaign design in Arabic and English by Omar Shawqi. Watch the films and see who each one was made for.')

    full = f'<button class="full" type="button" data-a aria-label="{_("اعرض بملء الشاشة", "Watch full screen")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>'

    def film(k, f):
        bg, ink, acc = f['c']
        made = _('صُنع لشركة <strong>ORAFDEV</strong>', 'Made for <strong>ORAFDEV</strong>') if f.get('own') else _('صُنع لصالح ', 'Made for ') + f'<strong>{p(f["name"])}</strong>'
        dots = ''.join(f'<button type="button" data-a data-t="{t}" style="--i:{i}" aria-label="{_("انتقل إلى", "Go to")} {int(t // 60)}:{int(t % 60):02d}"><i></i></button>' for i, t in enumerate(f['at']))
        return f'''
<section class="film" id="{f['id']}" data-a data-name="{q(f['name'])}" style="--bg:{bg};--ink:{ink};--acc:{acc}" aria-labelledby="{f['id']}-h">
  <figure class="screen" data-dur="{f['dur']}">
    <div class="holder"><video data-a src="{f.get('src', '/motion/films/' + f['id'] + '.mp4')}" poster="/motion/films/{f['id']}.webp" width="720" height="1280" muted playsinline preload="none" aria-label="{_('إعلان ' + f['name'][0], f['name'][1] + ' advertising film')}"></video>{BIG}{full}</div>
    <figcaption><span data-i>{made}</span><span class="place" data-i>{p(f['place'])}</span></figcaption>
  </figure>
  <div class="tell">
    <h3 data-i id="{f['id']}-h">{p(f['t'])}</h3>
    <p class="why" data-i>{p(f['d'])}</p>
    <div class="strip" data-a style="--img:url(/motion/strip/{f['id']}.webp)" role="group" aria-label="{_('انتقل إلى مشهد', 'Jump to a scene')}">{dots}</div>
  </div>
</section>'''
    sheet = lambda s, a, w=900, h=1125: f'<button type="button" class="sheet" data-full="/motion/work/{s}.webp"><img data-a src="/motion/work/{s}.webp" width="{w}" height="{h}" loading="lazy" decoding="async" alt="{e(a)}"></button>'
    layla = lambda S: ''.join(sheet('layla-' + s, _('بوستر Layla Moon: ', 'Layla Moon poster: ') + a[L]) for s, a in S)
    # the Arabic headline moves the way Arabic does: the joins between letters stretch (kashida); the English one breathes in width
    k = '<i class="k">ـ<s>ـ</s><s>ـ</s></i>'
    head = _(f'<span aria-hidden="true"><b>أجـ</b>{k}<b>ـعل علامتـ</b>{k}<b>ـك</b></span><span aria-hidden="true"><b>تتـ</b>{k}<b>ـحـ</b>{k}<b>ـرّك</b></span>', '<span aria-hidden="true">I make</span><span aria-hidden="true">brands move</span>')
    return f'''<!DOCTYPE html>
<!-- Written by tools/build_motion.py. Do not edit by hand. -->
<html lang="{_('ar', 'en')}" dir="{_('rtl', 'ltr')}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="color-scheme" content="only light">
<meta name="theme-color" media="(pointer: coarse), (max-width: 760px)" content="#cdd2e4">
<meta name="theme-color" content="#c9bdff">
<link rel="canonical" href="{SITE}/motion/{_('', 'en/')}">
<link rel="alternate" hreflang="ar" href="{SITE}/motion/">
<link rel="alternate" hreflang="en" href="{SITE}/motion/en/">
<link rel="alternate" hreflang="x-default" href="{SITE}/motion/">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{_('إعلانات فيديو وموشن جرافيك وتصميم حملات بالعربية والإنجليزية.', 'Advertising films, motion graphics and campaign design in Arabic and English.')}">
<meta property="og:url" content="{SITE}/motion/{_('', 'en/')}">
<meta property="og:image" content="{SITE}/motion/{_('og-ar.jpg', 'og.jpg')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alexandria:wght@300..900&family=Anybody:wdth,wght@50..150,400..900&display=swap">
<link rel="preload" as="image" href="/motion/drum-small.webp" media="(max-width: 860px)" fetchpriority="high">
<link rel="preload" as="image" href="/motion/drum-wide.webp" media="(min-width: 861px)" fetchpriority="high">
<link rel="stylesheet" href="/motion/motion.css?v={mark('motion.css')}">
</head>
<body data-a data-play="{_('تشغيل', 'Play')}" data-pause="{_('إيقاف', 'Pause')}" data-sound="{_('شغّل بالصوت', 'Play with sound')}">
<a class="skip" data-i href="#films">{_('انتقل إلى الأعمال', 'Skip to the films')}</a>
<header class="hero" id="top">
  <nav data-a aria-label="{_('الصفحة', 'Page')}">
    <a class="home" data-a href="{_('/ar/', '/')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.2 12 4l8.500 7.200M6 9.500V20h12V9.500M10 20v-5.500h4V20"/></svg><span data-i>{_('موقع عمر شوقي', 'Omar Shawqi’s site')}</span></a>
    <ul><li class="roomy"><a data-i href="#films">{_('الأعمال', 'Films')}</a></li><li class="wide-only"><a data-i href="#design">{_('التصاميم', 'Design')}</a></li><li class="wide-only"><a data-i href="#services">{_('الخدمات', 'Services')}</a></li><li><a data-i href="#contact">{_('تواصل', 'Contact')}</a></li><li><a class="lang" data-i data-a data-lang href="{_('/motion/en/', '/motion/')}" lang="{_('en', 'ar')}" hreflang="{_('en', 'ar')}">{_('English', 'عربي')}</a></li></ul>
  </nav>
  <h1 data-i data-a aria-label="{_('أجعل علامتك تتحرّك', 'I make brands move')}">{head}</h1>
  <div class="drum">
    <div class="stage" data-drum><canvas aria-hidden="true"></canvas></div>
    <p class="now" aria-hidden="true"><b></b><span data-i>{_('اضغط لتشاهد، أو اسحب للتدوير', 'Press to watch, or drag to spin')}</span></p>
  </div>
  <div class="intro">
    <p data-i>{_('أنا عمر شوقي، مصمم موشن جرافيك. أصنع إعلانك كاملًا، من النص إلى الصوت، بالعربية والإنجليزية.', 'I’m Omar Shawqi, a motion and graphic designer. I make the whole ad, from script to sound, in Arabic and English.')}</p>
    <div class="acts"><a class="cta" data-i href="#films">{_('شاهد الأعمال', 'Watch the films')}</a><a class="cta line" data-i data-a href="{wa}" target="_blank" rel="noopener">{_('اطلب إعلانك', 'Order your ad')}</a></div>
  </div>
</header>
<main>
<section class="index" aria-labelledby="who">
  <h2 id="who" data-i>{_('علامات صنعتُ لها', 'Who I’ve made work for')}</h2>
  <ul>{''.join(f'<li><a href="#{i}" style="--bg:{b};--ink:{c}"><span class="n" data-i>{p(n)}</span><span class="w" data-i>{p(PLACES[i])}</span></a></li>' for i, n, w, b, c in INDEX)}</ul>
</section>
<section class="services" id="services" aria-labelledby="serv-h">
  <h2 id="serv-h" data-i>{_('ماذا أقدّم؟', 'What I offer')}</h2>
  <ul>{''.join(f"""
    <li><a href="#{to}"><h3 data-i>{p(t)}</h3><p data-i>{p(d)}</p></a></li>""" for t, d, to in SERVICES)}
  </ul>
</section>
<div id="films" class="films">
<h2 class="sr" data-i>{_('الأعمال', 'Films')}</h2>{''.join(film(n, f) for n, f in enumerate(FILMS))}
</div>
<section class="concept" id="aiu-one" aria-labelledby="aiu-h">
  <div class="tell">
    <h3 id="aiu-h" data-i>{_('قصة لمنتج لم يولد بعد.', 'A story for a product that doesn’t exist yet.')}</h3>
    <p class="why" data-i>{_('مقترح لمنصة جامعية، وليس منتجًا أُطلق.', 'A proposal for a campus platform, not a launched product.')}</p>
  </div>
  <figure class="screen wide" data-dur="176.8">
    <div class="holder"><video data-a src="/motion/films/aiu-one.mp4" poster="/motion/films/aiu-one.webp" width="1280" height="720" muted playsinline preload="none" aria-label="{_('فيلم AIU One التصوّري', 'AIU One concept film')}"></video>{BIG}{full}</div>
    <figcaption><span data-i>{_('فيلم تصوّري لـ <strong>AIU One</strong>', 'Concept film for <strong>AIU One</strong>')}</span><span class="place" data-i>{_('جامعة البخاري الدولية، ألور ستار، ماليزيا', 'Albukhary International University, Alor Setar, Malaysia')}</span></figcaption>
  </figure>
</section>
<section class="design" id="design" aria-labelledby="design-h">
  <h2 id="design-h" data-i>{_('بوسترات وهويات', 'Posters and identity')}</h2>
  <article class="piece layla" id="layla">
    <header><h3>Layla Moon</h3><p class="place" data-i>{_('صُنع لصالح ' + '<strong>Layla Moon</strong>، مطعم، ماليزيا', 'Made for ' + '<strong>Layla Moon</strong>, restaurant, Malaysia')}</p><p class="why" data-i>{_('قوس من نوافذ صنعاء يجمع 18 قطعة في هوية واحدة.', 'An arch from Sana’a windows ties 18 pieces into one look.')}</p></header>
    <div class="wall">{layla(LAYLA)}</div>
    <div class="extra"><img class="round" data-a src="/motion/work/layla-sanaa.webp" width="900" height="900" loading="lazy" decoding="async" alt="{_('صورة حساب Layla Moon الدائرية: هلال ذهبي فوق بيوت صنعاء القديمة', 'Round Layla Moon profile picture with a gold crescent over old Sana’a houses')}">{layla(LAYLA2)}</div>
  </article>
  <article class="piece ysu" id="ysu">
    <header><h3 data-i>{_('اتحاد الطلبة اليمنيين', 'Yemeni Students Union')}</h3><p class="place" data-i>{_('صُنع لصالح ' + '<strong>الاتحاد في جامعة البخاري الدولية</strong>، ألور ستار، ماليزيا', 'Made for ' + '<strong>the union at Albukhary International University</strong>, Alor Setar, Malaysia')}</p><p class="why" data-i>{_('شعار لكل لجنة، تعرفه من نظرة.', 'A badge for every committee, known at a glance.')}</p></header>
    <div class="badges">{''.join(f'<img data-a src="/motion/work/ysu-{s}.webp" width="480" height="480" loading="lazy" decoding="async" alt="{_("شعار " + a[0], a[1] + " badge")}">' for s, a in YSU)}</div>
  </article>
  <article class="piece java" id="java">
    <header><h3>Java Sessions</h3><p class="place" data-i>{_('صُنع لصالح ' + '<strong>Next Stack و Momentum</strong>، ألور ستار، ماليزيا', 'Made for ' + '<strong>Next Stack and Momentum</strong>, Alor Setar, Malaysia')}</p><p class="why" data-i>{_('بوستران لدرس واحد: الكود، ثم الطلاب.', 'Two posters for one class: the code, then the students.')}</p></header>
    <div class="pair">{sheet('java', _('بوستر جلسات جافا مع نافذة كود وفنجان جافا', 'Peer-led Java Sessions poster with a code window and the Java cup'), 1000, 1250)}{sheet('java-students', _('بوستر جلسات جافا مع صورة طلاب', 'Peer-led Java Sessions poster with a photo of students'), 1000, 1250)}</div>
  </article>
</section>
<section class="steps" aria-labelledby="steps-h">
  <h2 id="steps-h" data-i>{_('كيف يُصنع إعلانك؟', 'How your ad gets made')}</h2>
  <ol>{''.join(f"""
    <li><h3 data-i>{p(t)}</h3><p data-i>{p(d)}</p></li>""" for t, d in STEPS)}
  </ol>
</section>
</main>
<footer id="contact">
  <h2 data-i>{_('عندك منتج يستحق أن يتحرّك؟', 'Got something that should move?')}</h2>
  <p data-i>{_('أرسل لي المنتج، وأرد عليك بفكرة.', 'Send me the product, and I’ll reply with an idea.')}</p>
  <div class="ways"><a class="cta" data-i data-a href="{wa}" target="_blank" rel="noopener">{_('راسلني على واتساب', 'Message me on WhatsApp')}</a><a class="cta line" data-i href="mailto:7omarshawqi7@gmail.com?subject=Motion%20design%20project">{_('أرسل بريدًا', 'Email me')}</a><a class="cta line" data-i href="https://www.linkedin.com/in/omarshawqi/" target="_blank" rel="noopener">{_('لينكدإن', 'LinkedIn')}</a></div>
  <div class="small"><p>{_('', '')}<a class="lang" data-i data-a data-lang href="{_('/motion/en/', '/motion/')}" lang="{_('en', 'ar')}" hreflang="{_('en', 'ar')}">{_('View in English', 'اعرضها بالعربية')}</a></p><p><a class="home" data-a href="{_('/ar/', '/')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.2 12 4l8.500 7.200M6 9.500V20h12V9.500M10 20v-5.500h4V20"/></svg><span data-i>{_('ارجع إلى موقعي الرئيسي', 'Back to my main site')}</span></a></p></div>
</footer>
<a class="home float" data-a href="{_('/ar/', '/')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.2 12 4l8.500 7.200M6 9.500V20h12V9.500M10 20v-5.500h4V20"/></svg><span data-i>{_('موقعي الرئيسي', 'My main site')}</span></a>
<dialog class="zoom" data-a aria-label="{_('التصميم مكبّرًا', 'Enlarged design')}"><button type="button" class="shut" data-i>{_('إغلاق', 'Close')}</button><img alt=""></dialog>
<script src="/motion/motion.js?v={mark('motion.js')}" defer></script>
</body>
</html>
'''


if __name__ == '__main__':
    import os
    os.makedirs('motion/en', exist_ok=True)
    out = [build(AR), build(EN)]
    for m in (' data-i', ' data-a', ' data-lang', '<section', 'id="'):
        assert out[0].count(m) == out[1].count(m), m
    for f, t in zip(('motion/index.html', 'motion/en/index.html'), out):
        open(f, 'w', encoding='utf8', newline='\n').write(t)
    print('motion/:', len(out[0]), 'and', len(out[1]), 'characters,', out[0].count(' data-i'), 'texts in two languages')
