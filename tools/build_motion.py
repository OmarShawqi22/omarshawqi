# Writes the motion portfolio in two languages from the lists below: motion/index.html (Arabic, the main one) and motion/en/index.html.
#
#   python tools/build_motion.py        (from the repo root, after any change to the words here, motion/motion.css or motion/motion.js)
#
# Do not edit the two pages by hand. Every text is a pair (Arabic, English). data-i marks an element whose words change with the
# language, data-a one whose attributes change; motion.js pairs them one by one, so both pages must keep the same structure.
import hashlib, html, re
AR, EN = 0, 1
FILMS = [
 dict(id='lavish', name=('لافيش للعطور', 'Lavish Perfumes'), c=('#1a120d','#f6ecdc','#dcb277'), dur=29.8, len=('30 ثانية','30 seconds'), lang=('إنجليزي، وله نسخة عربية مستقلة','English, with a separate Arabic cut'), where=('دار عطور', 'Perfume house'), place=('كوالالمبور، ماليزيا', 'Kuala Lumpur, Malaysia'),
  t=('إعلان عطر يحكي بلا كلام تقريبًا.','A perfume film with almost no words.'),
  d=('دخان ونار وماء تتحرّك حول صور المنتج الثابتة، فتبدو الزجاجة وكأنها صُوّرت للسينما. ويختم الإعلان بـ57 فرعًا والفرع الجديد في بوكيت بينتانغ.','Smoke, fire and water move around still product photos, so a flat bottle shot reads as a filmed scene. It ends on the 57 branches and the new one in Bukit Bintang.'), at=[0.6,2.5,5,7.7,12.4,17.4]),
 dict(id='topchef', name=('توب شيف','Top Chef'), c=('#a5140f','#fff1da','#ffc04a'), dur=42, len=('42 ثانية','42 seconds'), lang=('عربي','Arabic'), where=('مطعم', 'Restaurant'), place=('الستين الجنوبي، صنعاء، اليمن', 'South Sitteen Street, Sana’a, Yemen'),
  t=('اتبع الريحة.','Follow the smell.'),
  d=('خيط من الرائحة يخرج من المطبخ، ويلفّ صنعاء القديمة، ويجمع الحارة كلها على سفرة واحدة. المدينة والنار ودرّاجة التوصيل كلها رُسمت وحُرّكت لهذا الإعلان.','A ribbon of aroma leaves the kitchen, winds through old Sana’a and pulls the whole street to one table. The city, the fire and the delivery scooter were all illustrated and animated for this ad.'), at=[3.5,10.5,17.5,21.6,29.6,33]),
 dict(id='mehal', src='/media/mehal.mp4', name=('مِهال','Mehal'), c=('#f4ccd3','#4a0c1e','#8a1a38'), dur=39.5, len=('40 ثانية','40 seconds'), lang=('عربي','Arabic'), where=('متجر تجميل وعطور', 'Beauty and perfume store'), place=('متجر إلكتروني، اليمن', 'Online store, Yemen'),
  t=('من الخوف إلى الضمان.','From the fear to the guarantee.'),
  d=('يبدأ الإعلان بسؤال كل من يشتري أونلاين: هل سيصلني المنتج الأصلي؟ ثم يجيب عنه كل مشهد، بعلبة ثلاثية الأبعاد ومسحات طلاء وشعار يرسم نفسه.','The ad opens on the worry every online shopper has: will the real product arrive? Each scene then answers it, with a 3D box, brushed paint wipes and a logo that draws itself.'), at=[1,6.9,10,13.2,23,31]),
 dict(id='binbajash', name=('بن بجاش','Bin Bajash'), c=('#d8d0bf','#1c2220','#6f4a12'), dur=59.5, len=('60 ثانية','60 seconds'), lang=('عربي','Arabic'), where=('واجهات إسمنتية منقوشة', 'Patterned cement facades'), place=('سعوان، صنعاء، اليمن', 'Sa’wan, Sana’a, Yemen'),
  t=('شعار محفور في الجدار.','The logo is carved into the wall.'),
  d=('الشركة تشكّل الإسمنت ليبدو كالحجر، فصنعتُ الإعلان من المادة نفسها: جدار ثلاثي الأبعاد يُنحت، ويمتلئ بالذهب، ويهطل عليه المطر.','This company shapes cement to look like stone, so the film is made of the same material. The wall is a live 3D surface that gets carved, filled with gold and rained on.'), at=[9.9,14.9,19.8,24.8,34.7,44.6]),
 dict(id='honey', src='/media/honey.mp4', name=('زهور الطبيعة','Zuhoor Al-Tabiah'), c=('#fcc337','#4d0f1c','#7a1a2c'), dur=33.5, len=('34 ثانية','34 seconds'), lang=('عربي','Arabic'), where=('عسل يمني، جملة وتجزئة', 'Yemeni honey, wholesale and retail'), place=('اليمن', 'Yemen'),
  t=('مقاطع جوال صارت إعلانًا.','Phone clips, cut like a commercial.'),
  d=('أرسل صاحب المحل مقاطع صوّرها بنفسه، فبنيتُ حولها عالمًا من خلايا العسل: أطراف تقطر، ونحل صغير، وشعار يتجمّع خلية خلية.','The owner sent clips from his own shop. I built a honeycomb world around them, with dripping edges, small bees and a logo that assembles cell by cell.'), at=[1,8,11.6,14.4,19.5,31]),
 dict(id='himma', name=('أكاديمية همّة مؤمنة','Himmat Mu’mina Academy'), c=('#0d5560','#fdf0da','#f3cb7c'), dur=41.6, len=('42 ثانية، الأول في سلسلة','42 seconds, first in a series'), lang=('عربي','Arabic'), where=('تعليم القرآن للنساء', 'Quran teaching for women'), place=('أكاديمية أونلاين', 'Online academy'),
  t=('أهلًا رمضان.','Welcome, Ramadan.'),
  d=('سلسلة مرسومة للشهر الكريم. كل مشهد فيها رسم، بلا موسيقى، والنص العربي مشكول بالكامل ويظهر مع الصوت كلمة بكلمة.','An illustrated series for the holy month. Every scene is an illustration, there is no music, and the Arabic is fully vowelled and timed to the voice.'), at=[1,6.9,9,17.3,28,32.5]),
 dict(id='abubakr', src='/media/abubakr.mp4', name=('أبو بكر للنجارة والديكور','Abu Bakr'), c=('#38210f','#fdeedd','#f4b740'), dur=59.8, len=('60 ثانية','60 seconds'), lang=('عربي','Arabic'), where=('نجارة وديكور وموبيليا', 'Carpentry, interiors and furniture'), place=('عصر، صنعاء، اليمن', 'Asr, Sana’a, Yemen'),
  t=('ورشة تظهر كأنها معرض.','A workshop shown as a showroom.'),
  d=('صور غرف نوم وأبواب ومجالس جاهزة، جمعتها إضاءة دافئة واحدة، ورتّبتها كجولة بين الخدمات تنتهي عند رقم الهاتف.','Photos of finished bedrooms, doors and salons, graded to one warm light and ordered as a walk through the services, down to the phone number.'), at=[1,15,20,25,30,40]),
 dict(id='orafdev-3d', name=('ORAFDEV','ORAFDEV'), own=1, c=('#2438e8','#ffffff','#7ff0ff'), dur=16.7, len=('17 ثانية','17 seconds'), lang=('إنجليزي، بلا تعليق صوتي','English, no voice'), where=('استوديو الويب الخاص بي', 'My own web studio'), place=('استوديو يعمل أونلاين', 'Online studio'),
  t=('ثلاثي الأبعاد، وعلى الإيقاع.','Built in 3D, cut to the beat.'),
  d=('إعلان سريع للاستوديو الذي أسّسته. زجاج وكروم وكلمات تتحرّك مع كل ضربة، والنسخة الأصلية بـ60 إطارًا في الثانية.','A fast brand film for the studio I founded. Glass, chrome and type move on the beat at 60 frames a second in the original.'), at=[1.4,3,5.6,8.3,9.7,14]),
 dict(id='orafdev-process', name=('ORAFDEV','ORAFDEV'), own=1, c=('#e9ebf2','#12141c','#2438e8'), dur=17.8, len=('18 ثانية','18 seconds'), lang=('إنجليزي، بلا تعليق صوتي','English, no voice'), where=('استوديو الويب الخاص بي', 'My own web studio'), place=('استوديو يعمل أونلاين', 'Online studio'),
  t=('ست مراحل في دفتر واحد.','Six stages in one notebook.'),
  d=('الاستوديو نفسه بروح مختلفة: خط يد وكرات تقفز وقلم أحمر، تشرح كيف يمشي المشروع من أول مكالمة إلى الإطلاق.','The same studio in a different voice: handwriting, bouncing balls and red pen explain how a project runs, from first talk to launch.'), at=[1.5,4.4,7.4,8.9,10.4,15]),
]
INDEX = [('lavish',('لافيش للعطور','Lavish Perfumes'),('إعلان، عربي وإنجليزي','Film, Arabic and English'),'#1a120d','#dcb277'), ('topchef',('توب شيف','Top Chef'),('إعلان','Film'),'#a5140f','#ffd48a'), ('mehal',('مِهال','Mehal'),('إعلان','Film'),'#f4ccd3','#6d1530'), ('binbajash',('بن بجاش','Bin Bajash'),('إعلان','Film'),'#d8d0bf','#1c2220'), ('honey',('زهور الطبيعة','Zuhoor Al-Tabiah'),('إعلان','Film'),'#fcc337','#4d0f1c'), ('himma',('أكاديمية همّة مؤمنة','Himmat Mu’mina Academy'),('سلسلة إعلانات','Film series'),'#0d5560','#fdf0da'), ('abubakr',('أبو بكر للنجارة والديكور','Abu Bakr'),('إعلان','Film'),'#38210f','#f4b740'), ('layla',('Layla Moon','Layla Moon'),('بوسترات وقائمة طعام','Posters and menu'),'#f1e6d2','#7d1f1d'), ('ysu',('اتحاد الطلبة اليمنيين، AIU','Yemeni Students Union, AIU'),('هوية بصرية','Identity set'),'#8c1730','#ffffff'), ('java',('Next Stack و Momentum','Next Stack and Momentum'),('بوسترات فعاليات','Event posters'),'#0c0b1e','#8fa2ff')]
PLACES = {'lavish': ('كوالالمبور، ماليزيا', 'Kuala Lumpur, Malaysia'), 'topchef': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'mehal': ('متجر إلكتروني، اليمن', 'Online store, Yemen'), 'binbajash': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'honey': ('اليمن', 'Yemen'), 'himma': ('أكاديمية أونلاين', 'Online academy'), 'abubakr': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'layla': ('ماليزيا', 'Malaysia'), 'ysu': ('ألور ستار، ماليزيا', 'Alor Setar, Malaysia'), 'java': ('ألور ستار، ماليزيا', 'Alor Setar, Malaysia')}
SERVICES = [
 (('إعلانات فيديو','Advertising films'),('نص وتعليق صوتي وتصميم وحركة وصوت، لإعلانات من 15 إلى 60 ثانية تناسب الريلز والستوري والحملات المدفوعة.','Script, voice-over, design, motion and sound for ads of 15 to 60 seconds, made for reels, stories and paid campaigns.'),'topchef',('شاهد توب شيف','See Top Chef')),
 (('موشن جرافيك','Motion graphics'),('كلمات تتحرّك ومشاهد مرسومة وفيديوهات شرح، حتى لو لم يكن لديك أي تصوير.','Moving type, illustrated scenes and explainers when there is no footage to start from.'),'himma',('شاهد همّة مؤمنة','See Himmat Mu’mina')),
 (('ثلاثي الأبعاد ولقطات المنتج','3D and product shots'),('علب وزجاجات وجدران وشعارات ثلاثية الأبعاد، أو صورة منتج عادية تحيا بالضوء والدخان والعمق.','Boxes, bottles, walls and logos built in 3D, or a flat product photo brought to life with light, smoke and depth.'),'lavish',('شاهد لافيش','See Lavish Perfumes')),
 (('تحريك الشعارات','Logo animation'),('شعار يُنحت أو يرسم نفسه أو يتجمّع، بطريقة تقول ماذا تعمل شركتك.','A logo that carves, draws or assembles itself in a way that says what the company does.'),'binbajash',('شاهد بن بجاش','See Bin Bajash')),
 (('بوسترات وحملات','Posters and campaigns'),('هوية واحدة تغطّي الحملة كلها: بوسترات وقوائم ومنشورات وأغلفة ومقاسات ستوري.','One visual system stretched over a whole campaign: posters, menus, carousels, covers and story sizes.'),'layla',('شاهد Layla Moon','See Layla Moon')),
 (('نسخة عربية ونسخة إنجليزية','Arabic and English versions'),('نسختان حقيقيتان، لا مجرد ترجمة أسفل الشاشة. الخط والتصميم والصوت يُعاد بناؤها لكل لغة.','Two real versions, not subtitles. The type, layout and voice are designed again for each language.'),'lavish',('شاهد لافيش','See Lavish Perfumes')),
]
STEPS = [
 (('الفكرة','Brief'),('ترسل المنتج والشعار وما تريد أن يحقّقه الإعلان. صور الجوال تكفي.','You send the product, the logo and what the ad has to do. Phone photos are fine.')),
 (('النص والصوت','Script and voice'),('تقرأ النص وتسمع عينة من الصوت قبل أن يتحرّك أي شيء.','You read the script and hear a voice sample before anything is animated.')),
 (('الشكل','Look'),('لقطات ثابتة بألوانك، لنتّفق على الأسلوب من البداية.','Still frames in your colours, so we agree on the style early.')),
 (('الحركة والصوت','Motion and sound'),('الإعلان كاملًا بمؤثراته، وبموسيقى إن أردت، مع مساحة لتعديلاتك.','The full film, with effects, music if you want it, and room for your changes.')),
 (('التسليم','Delivery'),('نسخة أصلية عالية الجودة ونسخة خفيفة للواتساب والسوشال، بالطول أو بالعرض.','A master file and a light one for WhatsApp and social, vertical or wide.')),
]
LAYLA = [('kunafa',('كنافة، 6.50 رنجت','kunafa, RM 6.50')),('mandi',('مندي دجاج، 9 رنجت','chicken mandi, RM 9')),('shawarma',('شاورما عربية، 10 رنجت','Arabic shawarma, RM 10')),('edam',('إدام دجاج، 5.50 رنجت','chicken edam, RM 5.50')),('closed',('مغلق اليوم، نعود قريبًا','closed today, back soon'))]
LAYLA2 = [('kabsa',('كبسة دجاج، 9 رنجت','chicken kabsa, RM 9')),('bread',('خبز لبناني، 2.50 رنجت','Lebanese bread, RM 2.50'))]
YSU = [('general',('المجموعة العامة','General group')),('academic',('اللجنة الأكاديمية','Academic committee')),('media',('اللجنة الإعلامية','Media committee')),('religious',('اللجنة الدينية','Religious committee')),('sports',('اللجنة الرياضية والترفيهية','Sports and recreation committee')),('finance',('اللجنة المالية','Finance committee'))]
BIG = '<button class="big" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg><span></span></button>'

kivo = open('tools/kivo-wordmark.svg', encoding='utf8').read()
kivo = re.sub(r'(\d+\.\d)\d{4,}', r'\1', kivo).replace('<title>Kivo</title>', '').replace('<svg ', '<svg class="kv" data-a role="img" aria-label="KIVOLABEL" ')
kivo = re.sub(r'(<circle cx="61".*?/>\s*<circle cx="67".*?/>)', r'<g class="pupil">\1</g>', kivo)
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
        made = _('صُنع لاستوديو <strong>ORAFDEV</strong> الخاص بي', 'Made for my own studio, <strong>ORAFDEV</strong>') if f.get('own') else _('صُنع لصالح ', 'Made for ') + f'<strong>{p(f["name"])}</strong>'
        other = '' if f.get('own') else f'<span class="alt" data-i data-a lang="{_("en", "ar")}" dir="{_("ltr", "rtl")}">{e(f["name"][1 - L])}</span>'
        dots = ''.join(f'<button type="button" data-a data-t="{t}" style="--i:{i}" aria-label="{_("انتقل إلى", "Go to")} {int(t // 60)}:{int(t % 60):02d}"><i></i></button>' for i, t in enumerate(f['at']))
        return f'''
<section class="film{' flip' if k % 2 else ''}" id="{f['id']}" data-a data-name="{q(f['name'])}" style="--bg:{bg};--ink:{ink};--acc:{acc}" aria-labelledby="{f['id']}-h">
  <figure class="screen" data-dur="{f['dur']}">
    <div class="holder"><video data-a src="{f.get('src', '/motion/films/' + f['id'] + '.mp4')}" poster="/motion/films/{f['id']}.webp" width="720" height="1280" muted playsinline preload="none" aria-label="{_('إعلان ' + f['name'][0], f['name'][1] + ' advertising film')}"></video>{BIG}{full}</div>
    <figcaption><span data-i>{made}</span>{other}<span class="place" data-i>{p(f['place'])}</span></figcaption>
  </figure>
  <div class="tell">
    <h3 data-i id="{f['id']}-h">{p(f['t'])}</h3>
    <p class="why" data-i>{p(f['d'])}</p>
    <dl data-i><div><dt>{_('النشاط', 'Business')}</dt><dd>{p(f['where'])}</dd></div><div><dt>{_('المكان', 'Where')}</dt><dd>{p(f['place'])}</dd></div><div><dt>{_('المدة', 'Length')}</dt><dd>{p(f['len'])}</dd></div><div><dt>{_('اللغة', 'Language')}</dt><dd>{p(f['lang'])}</dd></div></dl>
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
<link rel="preload" as="image" href="/motion/drum.webp" fetchpriority="high">
<link rel="stylesheet" href="/motion/motion.css?v={mark('motion.css')}">
</head>
<body data-a data-play="{_('تشغيل', 'Play')}" data-pause="{_('إيقاف', 'Pause')}" data-sound="{_('شغّل بالصوت', 'Play with sound')}">
<a class="skip" data-i href="#films">{_('انتقل إلى الأعمال', 'Skip to the films')}</a>
<header class="hero" id="top">
  <nav data-a aria-label="{_('الصفحة', 'Page')}">
    <a class="me" data-i href="#top">{_('عمر شوقي', 'Omar Shawqi')}</a>
    <ul><li><a data-i href="#films">{_('الأعمال', 'Films')}</a></li><li class="wide-only"><a data-i href="#design">{_('التصاميم', 'Design')}</a></li><li class="wide-only"><a data-i href="#services">{_('الخدمات', 'Services')}</a></li><li class="wide-only"><a data-i href="#about">{_('من أنا', 'About')}</a></li><li><a data-i href="#contact">{_('تواصل', 'Contact')}</a></li><li><a class="lang" data-i data-a data-lang href="{_('/motion/en/', '/motion/')}" lang="{_('en', 'ar')}" hreflang="{_('en', 'ar')}">{_('English', 'عربي')}</a></li></ul>
  </nav>
  <h1 data-i data-a aria-label="{_('أجعل علامتك تتحرّك', 'I make brands move')}">{head}</h1>
  <div class="drum" data-drum>
    <canvas aria-hidden="true"></canvas>
    <p class="now" aria-hidden="true"><b></b><span data-i>{_('اضغط على إعلان لتشاهده، أو اسحب للتدوير.', 'Pick a film to watch it, or drag to spin.')}</span></p>
  </div>
  <div class="intro">
    <p data-i>{_('أنا عمر شوقي، مصمم موشن جرافيك وإعلانات. أكتب الإعلان وأصمّمه وأحرّكه وأضبط صوته، بالعربية والإنجليزية، ليوقف الناس عن التمرير ويعرّفهم بما تبيعه.', 'I’m Omar Shawqi, a motion and graphic designer. I write, design, animate and sound ads in Arabic and English, made to stop the scroll and show people what you sell.')}</p>
    <div class="acts"><a class="cta" data-i href="#films">{_('شاهد الأعمال', 'Watch the films')}</a><a class="cta line" data-i data-a href="{wa}" target="_blank" rel="noopener">{_('اطلب إعلانك', 'Order your ad')}</a></div>
  </div>
</header>
<main>
<section class="index" aria-labelledby="who">
  <h2 id="who" data-i>{_('علامات صنعتُ لها', 'Who I’ve made work for')}</h2>
  <ul>{''.join(f'<li><a href="#{i}" style="--bg:{b};--ink:{c}"><span class="n" data-i>{p(n)}</span><span class="w" data-i><b>{p(PLACES[i])}</b> {p(w)}</span></a></li>' for i, n, w, b, c in INDEX)}</ul>
</section>
<section class="about" id="about" aria-labelledby="about-h">
  <img class="face" data-a src="/images/omar-photo.webp" width="1254" height="1254" loading="lazy" decoding="async" alt="{_('صورة عمر شوقي', 'Portrait of Omar Shawqi')}">
  <div class="bio">
    <h2 id="about-h" data-i>{_('بعتُ بنفسي قبل أن أصنع الإعلانات.', 'I sold things before I made ads.')}</h2>
    <p data-i>{_('أسّست متجر الساعات OZO وأدرته وحدي: بعت أكثر من 230 ساعة، ووصل محتواه على إنستغرام إلى أكثر من 506 آلاف مشاهدة. لذلك أبدأ كل إعلان بسؤال صاحب المتجر: ما الذي سيجعل الزبون يشتري؟', 'I founded the watch store OZO and ran it alone: 230+ watches sold, and 506K+ views on its Instagram content. So every ad I make starts with a shop owner’s question: what will make someone buy?')}</p>
    <p data-i>{_('اليوم أنا مؤسس استوديو ORAFDEV، وأدرس علوم الحاسوب في ماليزيا. أكتب الكود الذي يحرّك إعلاناتي، فأبني المشهد الذي تحتاجه الفكرة بدل أن أبحث عن قالب جاهز.', 'Today I’m the founder of ORAFDEV and a Computer Science student in Malaysia. I write the code that animates my films, so I build the scene an idea needs instead of hunting for a template.')}</p>
    <dl data-i><div><dt>{_('شخص واحد', 'One person')}</dt><dd>{_('النص والتصميم والحركة والصوت عندي، وتتكلّم معي مباشرة.', 'Script, design, motion and sound are all with me, and you talk to me directly.')}</dd></div><div><dt>{_('لغتان', 'Two languages')}</dt><dd>{_('العربية لغتي الأم، وأعمل بالإنجليزية كل يوم.', 'Arabic is my first language, and I work in English every day.')}</dd></div><div><dt>{_('عن بُعد', 'Remote')}</dt><dd>{_('أعمل من ماليزيا، وعملائي في اليمن وماليزيا.', 'I work from Malaysia, for clients in Yemen and Malaysia.')}</dd></div></dl>
  </div>
</section>
<div id="films" class="films">
<h2 class="sr" data-i>{_('الأعمال', 'Films')}</h2>{''.join(film(n, f) for n, f in enumerate(FILMS))}
</div>
<section class="concept" id="aiu-one" aria-labelledby="aiu-h">
  <div class="tell">
    <h3 id="aiu-h" data-i>{_('قصة لمنتج لم يولد بعد.', 'A story for a product that doesn’t exist yet.')}</h3>
    <p class="why" data-i>{_('AIU One فيلم تصوّري لمنصة جامعية في جامعة البخاري الدولية. صمّمتُ شعار المنتج وشاشات التطبيق وحرمًا جامعيًا ثلاثي الأبعاد، وركّبتها على تعليق صوتي إنجليزي. هو مقترح، وليس منتجًا أُطلق.', 'AIU One is a concept film for a campus platform at Albukhary International University. I designed the product mark, the app screens and a 3D campus, then cut it all to an English voice-over. It is a proposal, not a launched product.')}</p>
  </div>
  <figure class="screen wide" data-dur="176.8">
    <div class="holder"><video data-a src="/motion/films/aiu-one.mp4" poster="/motion/films/aiu-one.webp" width="1280" height="720" muted playsinline preload="none" aria-label="{_('فيلم AIU One التصوّري', 'AIU One concept film')}"></video>{BIG}{full}</div>
    <figcaption><span data-i>{_('فيلم تصوّري لـ <strong>AIU One</strong>، دقيقتان و57 ثانية', 'Concept film for <strong>AIU One</strong>, 2 min 57')}</span></figcaption>
  </figure>
</section>
<section class="design" id="design" aria-labelledby="design-h">
  <h2 id="design-h" data-i>{_('بوسترات وهويات', 'Posters and identity')}</h2>
  <article class="piece layla" id="layla">
    <header><h3>Layla Moon</h3><p data-i>{_('صُنع لصالح <strong>Layla Moon، ماليزيا</strong>، مطبخ يمني وعربي. نظام واحد لكل الأطباق: قوس من زجاج نوافذ صنعاء الملوّن، وختم للسعر، والعربية والإنجليزية بالحجم نفسه. وكبر حتى صار 18 قطعة، من البوسترات إلى قائمة الطعام كاملة.', 'Made for <strong>Layla Moon, Malaysia</strong>, a Yemeni and Arab kitchen. One system for every dish: a stained-glass arch from Sana’a windows, a price seal, and both languages at equal size. It grew to 18 pieces, from posters to the full menu.')}</p></header>
    <div class="wall">{layla(LAYLA)}</div>
    <div class="extra"><img class="round" data-a src="/motion/work/layla-sanaa.webp" width="900" height="900" loading="lazy" decoding="async" alt="{_('صورة حساب Layla Moon الدائرية: هلال ذهبي فوق بيوت صنعاء القديمة', 'Round Layla Moon profile picture with a gold crescent over old Sana’a houses')}">{layla(LAYLA2)}</div>
  </article>
  <article class="piece ysu" id="ysu">
    <header><h3 data-i>{_('اتحاد الطلبة اليمنيين', 'Yemeni Students Union')}</h3><p data-i>{_('صُنع لصالح <strong>اتحاد الطلبة اليمنيين، جامعة البخاري الدولية، ألور ستار، ماليزيا</strong>. تسعة شعارات لمجموعات اللجان، ليعرف كل عضو مجموعته من نظرة. هنا ستة منها.', 'Made for the <strong>Yemeni Students Union, Albukhary International University, Alor Setar, Malaysia</strong>. Nine badges for the committee groups, so members spot the right one at a glance. Six of them are here.')}</p></header>
    <div class="badges">{''.join(f'<img data-a src="/motion/work/ysu-{s}.webp" width="480" height="480" loading="lazy" decoding="async" alt="{_("شعار " + a[0], a[1] + " badge")}">' for s, a in YSU)}</div>
  </article>
  <article class="piece java" id="java">
    <header><h3>Java Sessions</h3><p data-i>{_('صُنع لصالح <strong>Next Stack و Momentum، جامعة البخاري الدولية، ألور ستار، ماليزيا</strong>. بوستران لدرس أسبوعي واحد: الأول يبدأ بالكود، والثاني بالطلاب.', 'Made for <strong>Next Stack and Momentum, Albukhary International University, Alor Setar, Malaysia</strong>. Two posters for one weekly class: one leads with the code, one with the students.')}</p></header>
    <div class="pair">{sheet('java', _('بوستر جلسات جافا مع نافذة كود وفنجان جافا', 'Peer-led Java Sessions poster with a code window and the Java cup'), 1000, 1250)}{sheet('java-students', _('بوستر جلسات جافا مع صورة طلاب', 'Peer-led Java Sessions poster with a photo of students'), 1000, 1250)}</div>
  </article>
  <article class="piece kivo" id="kivo">
    <header><h3>Kivo</h3><p data-i>{_('قناتي على يوتيوب عن أشياء لا ينتبه لها أحد، لذلك الشعار هو الذي ينظر إليك. حرّك إصبعك أو الماوس حوله.', 'My own YouTube channel about things people never noticed, so the logo is the one doing the looking. Move your finger or pointer around it.')}</p></header>
    {kivo.replace('KIVOLABEL', _('شعار Kivo، وحرف o فيه عين', 'Kivo logo, the o is an eye'))}
  </article>
</section>
<section class="services" id="services" aria-labelledby="serv-h">
  <h2 id="serv-h" data-i>{_('ماذا أصنع لك؟', 'What I can make for you')}</h2>
  <ul>{''.join(f"""
    <li><h3 data-i>{p(t)}</h3><p data-i>{p(d)}</p><a data-i href="#{to}">{p(a)}</a></li>""" for t, d, to, a in SERVICES)}
  </ul>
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
  <p data-i>{_('أرسل لي المنتج وأين سيُنشر الإعلان، وأرد عليك بفكرة.', 'Send me the product and where the ad will run, and I’ll reply with an idea.')}</p>
  <div class="ways"><a class="cta" data-i data-a href="{wa}" target="_blank" rel="noopener">{_('راسلني على واتساب', 'Message me on WhatsApp')}</a><a class="cta line" data-i href="mailto:7omarshawqi7@gmail.com?subject=Motion%20design%20project">{_('أرسل بريدًا', 'Email me')}</a><a class="cta line" data-i href="https://www.linkedin.com/in/omarshawqi/" target="_blank" rel="noopener">{_('لينكدإن', 'LinkedIn')}</a></div>
  <div class="small"><p>{_('', '')}<a class="lang" data-i data-a data-lang href="{_('/motion/en/', '/motion/')}" lang="{_('en', 'ar')}" hreflang="{_('en', 'ar')}">{_('View in English', 'اعرضها بالعربية')}</a></p><p><span data-i>{_('أبني أيضًا مواقع الويب.', 'I also build websites.')}</span> <a data-i data-a href="{_('/ar/', '/')}">{_('زُر موقعي omarshawqi.dev', 'See omarshawqi.dev')}</a></p></div>
</footer>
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
