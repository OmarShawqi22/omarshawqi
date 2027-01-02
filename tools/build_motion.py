# Framain Motion, the studio page at /motion/. Writes it in two languages from the lists below: motion/index.html (Arabic, the main one) and motion/en/index.html.
#
#   python tools/build_motion.py        (from the repo root, after any change to the words here, motion/motion.css or motion/motion.js)
#
# Do not edit the two pages by hand. Every text is a pair (Arabic, English). data-i marks an element whose words change with the
# language, data-a one whose attributes change; motion.js pairs them one by one, so both pages must keep the same structure.
import hashlib, html, re
AR, EN = 0, 1
FILMS = [
 dict(id='corewell', name=('مركز كورويل للعلاج الطبيعي','Corewell Physical Therapy'), c=('#2c3113','#f7f0dc','#f0ae35'), dur=41.9, place=('علاج طبيعي، صنعاء، اليمن','Physiotherapy, Sana’a, Yemen'),
  t=('نقطة واحدة تحكي القصة.','One dot tells the whole story.'),
  d=('تبدأ وجعًا في الرقبة، وتنتهي رأسًا لشعار المركز.','It starts as a pain in the neck and ends as the head of the centre’s logo.'), at=[1,6.6,16.2,19.4,31,34.6]),
 dict(id='khutwa', name=('مكتب خطوة للتوظيف','Khutwa Employment Office'), c=('#f6dfae','#2e1508','#8a3f12'), dur=41, place=('توظيف وخدمات عامة، صنعاء، اليمن','Recruitment and services, Sana’a, Yemen'),
  t=('كل خدمة درجة.','Every service is a step.'),
  d=('رجل الشعار ينتظر في الظلام، ثم يصعد درجة مع كل خدمة.','The man from the logo waits in the dark, then climbs one step for each service.'), at=[1,7,10.5,15,22.5,37]),
 dict(id='hamami', name=('الحمامي للشحن والمراسلات','Al-Hamami Shipping'), c=('#17324d','#fbf8f2','#e6a33a'), dur=40, place=('شحن ومراسلات، صنعاء، اليمن','Parcels and mail, Sana’a, Yemen'),
  t=('الحمام يعرف طريقه.','The dove knows the way.'),
  d=('هوية كاملة وإعلان: حمامة جناحها دبوس خريطة، توصل الطرد لبابك.','A full identity and a film: a dove with a map pin for a wing brings the parcel to your door.'), at=[2.6,9.5,13.2,17.4,21.8,29.2]),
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
INDEX = [('corewell',('مركز كورويل للعلاج الطبيعي','Corewell Physical Therapy'),0,'#2c3113','#f0ae35'), ('khutwa',('مكتب خطوة للتوظيف','Khutwa Employment Office'),0,'#f6dfae','#2e1508'), ('hamami',('الحمامي للشحن والمراسلات','Al-Hamami Shipping'),0,'#17324d','#fbf8f2'), ('lavish',('لافيش للعطور','Lavish Perfumes'),('إعلان، عربي وإنجليزي','Film, Arabic and English'),'#1a120d','#dcb277'), ('rowad',('رواد الأفضل','Roaad Alafdal'),('إعلان','Film'),'#f2c80f','#14161a'), ('topchef',('توب شيف','Top Chef'),('إعلان','Film'),'#a5140f','#ffd48a'), ('alttor',('الطور للهندسة والإنشاءات','Attoor'),('إعلان','Film'),'#e5ae2c','#232a36'), ('mehal',('مِهال','Mehal'),('إعلان','Film'),'#f4ccd3','#6d1530'), ('binbajash',('بن بجاش','Bin Bajash'),('إعلان','Film'),'#d8d0bf','#1c2220'), ('honey',('زهور الطبيعة','Zuhoor Al-Tabiah'),('إعلان','Film'),'#fcc337','#4d0f1c'), ('himma',('أكاديمية همّة مؤمنة','Himmat Mu’mina Academy'),('سلسلة إعلانات','Film series'),'#0d5560','#fdf0da'), ('abubakr',('أبو بكر للنجارة والديكور','Abu Bakr'),('إعلان','Film'),'#38210f','#f4b740')]
PLACES = {'corewell': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'khutwa': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'hamami': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'rowad': ('السعودية واليمن', 'Saudi Arabia and Yemen'), 'alttor': ('مأرب، اليمن', 'Marib, Yemen'), 'lavish': ('كوالالمبور، ماليزيا', 'Kuala Lumpur, Malaysia'), 'topchef': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'mehal': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'binbajash': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'honey': ('صنعاء، اليمن', 'Sana’a, Yemen'), 'himma': ('الجزائر', 'Algeria'), 'abubakr': ('صنعاء، اليمن', 'Sana’a, Yemen')}
SERVICES = [
 (('إعلانات فيديو','Advertising films'),('ريلز وستوري وحملات مدفوعة.','Reels, stories and paid campaigns.'),'corewell'),
 (('موشن جرافيك','Motion graphics'),('كلمات متحركة ومشاهد مرسومة.','Moving type and illustrated scenes.'),'himma'),
 (('ثلاثي الأبعاد','3D and product shots'),('منتجك في مشهد حي.','Your product in a living scene.'),'lavish'),
 (('تحريك الشعارات','Logo animation'),('شعار يرسم نفسه أو يُنحت.','A logo that draws or carves itself.'),'binbajash'),
 (('الصوت والمؤثرات','Voice and sound'),('تعليق عربي، وصوت على كل حركة.','An Arabic voice, and a sound for every move.'),'khutwa'),
 (('عربي وإنجليزي','Arabic and English'),('نسخة مستقلة لكل لغة.','A separate version for each language.'),'lavish'),
]
STEPS = [
 (('الفكرة','Brief'),('ترسل المنتج والشعار. صور الجوال تكفي.','You send the product and logo. Phone photos are fine.')),
 (('النص والصوت','Script and voice'),('تسمع عينة قبل أن نبدأ الحركة.','You hear a sample before we animate.')),
 (('الشكل','Look'),('لقطات ثابتة بألوانك لتوافق عليها.','Still frames in your colours, for you to approve.')),
 (('الحركة والصوت','Motion and sound'),('الإعلان كاملًا، مع تعديلاتك.','The full film, with your changes.')),
 (('التسليم','Delivery'),('نسخة عالية الجودة ونسخة للواتساب.','A master file and one for WhatsApp.')),
]
BIG = '<button class="big" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg><span></span></button>'

# the approved logo, drawn in parts: the F (post and beam), its keyframe, the word, the dots and the small Latin name
LOGO = ('<svg class="lg" viewBox="36 36 749 283" aria-hidden="true"><g transform="translate(40 40)"><g transform="translate(-3.346 157.625) scale(.17612)"><g class="w"><path d="M331 256Q243 256 183 232.5Q123 209 87 169.5Q51 130 35 81.5Q19 33 19 -18Q19 -58 31.5 -110.5Q44 -163 66 -222L199 -180Q186 -139 179.5 -105.5Q173 -72 173 -46Q173 -10 185.5 17.5Q198 45 221.5 63Q245 81 279 90Q313 99 355 99Q383 99 413 91.5Q443 84 468.5 68Q494 52 510 27.5Q526 3 526 -31Q526 -52 523.5 -78Q521 -104 501 -141L606 -209Q616 -198 631 -174Q646 -150 658 -120.5Q670 -91 670 -63Q670 36 629 107.5Q588 179 512.5 217.5Q437 256 331 256ZM749 0Q703 0 663.5 -14Q624 -28 592.5 -49Q561 -70 539 -93.5Q517 -117 506 -135L448 -229L574 -381L640 -234Q654 -203 664 -186.5Q674 -170 691 -163.5Q708 -157 739 -157H759V0ZM759 0V-157H898Q902 -174 905 -203Q908 -232 910 -261.5Q912 -291 911 -311L1099 -377Q1081 -304 1063.5 -240.5Q1046 -177 1022.5 -118.5Q999 -60 962 0ZM1169 0Q1100 0 1052.5 -13.5Q1005 -27 973 -45.5Q941 -64 918 -80L1003 -179Q1017 -172 1036 -167Q1055 -162 1078 -159.5Q1101 -157 1126 -157H1169V0ZM759 -157H769V0H759Q729 0 729 -78Q729 -157 759 -157ZM1169 0V-157H1172Q1184 -157 1194.5 -162Q1205 -167 1217 -179Q1229 -191 1243.5 -212.5Q1258 -234 1278 -267Q1307 -315 1334 -348.5Q1361 -382 1387.5 -402Q1414 -422 1441 -431Q1468 -440 1496 -440Q1542 -440 1579 -420Q1616 -400 1648 -356.5Q1680 -313 1711 -240Q1728 -203 1743.5 -185Q1759 -167 1778 -162Q1797 -157 1823 -157H1834V0H1784Q1741 0 1708.5 -14Q1676 -28 1652 -51.5Q1628 -75 1610.5 -102Q1593 -129 1581 -155Q1562 -195 1547 -224Q1532 -253 1518 -268.5Q1504 -284 1488 -284Q1479 -284 1464 -273.5Q1449 -263 1429.5 -239Q1410 -215 1384 -173Q1358 -130 1338 -100Q1318 -70 1300 -50.5Q1282 -31 1264 -20Q1246 -9 1225 -4.5Q1204 0 1176 0ZM1700 -45Q1665 -5 1619.5 10Q1574 25 1525.5 22Q1477 19 1431.5 3Q1386 -13 1349.5 -37Q1313 -61 1292 -87L1373 -182Q1386 -171 1413.5 -157Q1441 -143 1478.5 -131.5Q1516 -120 1559 -116.5Q1602 -113 1646 -123ZM1169 -157H1179V0H1169Q1139 0 1139 -78Q1139 -157 1169 -157ZM1834 0V-157H2030Q2022 -192 1999 -235Q1976 -278 1941 -322L2085 -469Q2115 -412 2137 -344Q2159 -276 2159 -191.5Q2159 -107 2122 0ZM1834 -157H1844V0H1834Q1804 0 1804 -78Q1804 -157 1834 -157ZM2321 256Q2291 256 2256 247Q2221 238 2186 221L2231 93Q2248 96 2262.5 97.5Q2277 99 2291 99Q2345 99 2386.5 78.5Q2428 58 2451.5 23Q2475 -12 2475 -53Q2475 -87 2464 -110.5Q2453 -134 2436.5 -155.5Q2420 -177 2401 -205L2600 -121Q2608 -104 2612.5 -87Q2617 -70 2617 -53Q2617 -23 2607.5 17Q2598 57 2577 98.5Q2556 140 2521.5 176Q2487 212 2437.5 234Q2388 256 2321 256ZM2696 0Q2660 0 2628.5 -6.5Q2597 -13 2570 -27Q2543 -41 2518 -63Q2493 -85 2469 -116L2339 -283L2467 -440L2605 -200Q2613 -186 2622.5 -176.5Q2632 -167 2649 -162Q2666 -157 2696 -157H2706V0ZM2706 0V-157H3092Q3093 -171 3093.5 -182Q3094 -193 3094.5 -213.5Q3095 -234 3095 -274Q3095 -291 3090.5 -319Q3086 -347 3076 -375Q3066 -403 3047.5 -422Q3029 -441 3000 -441Q2980 -441 2965 -430Q2950 -419 2942.5 -403Q2935 -387 2935 -370Q2935 -355 2944 -346.5Q2953 -338 2969.5 -334Q2986 -330 3010 -330Q3037 -330 3059.5 -332Q3082 -334 3101 -336L3193 -255Q3150 -227 3094.5 -213.5Q3039 -200 2978 -200Q2932 -200 2894.5 -208.5Q2857 -217 2830 -234.5Q2803 -252 2788.5 -280.5Q2774 -309 2774 -348Q2774 -400 2793 -445Q2812 -490 2845 -524.5Q2878 -559 2920.5 -578.5Q2963 -598 3009 -598Q3077 -598 3131.5 -564Q3186 -530 3218 -458.5Q3250 -387 3250 -274Q3250 -240 3245.5 -191Q3241 -142 3233.5 -91.5Q3226 -41 3216 0ZM2706 -157H2716V0H2706Q2676 0 2676 -78Q2676 -157 2706 -157Z"/></g>'
        '<path class="d" d="M3012 -682 2906 -788 3007 -895 3112 -788Z"/><path class="d" d="M1887 76.700L1978.800 168.500L1887 260.300L1795.200 168.500Z"/><path class="d" d="M2077.500 76.250L2169.750 168.500L2077.500 260.750L1985.250 168.500Z"/>'
        '<path class="d y" d="M1054.500 76.250L1146.750 168.500L1054.500 260.750L962.250 168.500Z"/><path class="d y" d="M864 76.700L955.800 168.500L864 260.300L772.200 168.500Z"/><path class="d" d="M339 -337 233 -443 334 -550 439 -443Z"/></g>'
        '<g class="l" transform="translate(524.018 274.411) scale(.0589)"><path d="M116 0V-527.5Q116 -587 142.2 -634.2Q168.5 -681.5 216.8 -709.2Q265 -737 331 -737Q381 -737 418.2 -720.5Q455.5 -704 483.5 -675L387.5 -579Q378 -589 365.5 -594.2Q353 -599.5 336 -599.5Q304.5 -599.5 286.8 -581.8Q269 -564 269 -532.5V0ZM8.5 -356V-486H409V-356ZM472 0V-486H625V0ZM625 -266.5 560.5 -316.5Q579.5 -402 625 -449Q670.5 -496 749.5 -496Q784.5 -496 811.2 -485.5Q838 -475 858 -453L767 -338Q757 -349 742.2 -354.8Q727.4 -360.5 708 -360.5Q670 -360.5 647.5 -337.1Q625 -313.8 625 -266.5ZM1088 10Q1021 10 968.2 -23Q915.5 -56 885.2 -113Q855 -170 855 -242.5Q855 -315.5 885.2 -372.8Q915.5 -430 968.2 -463Q1021 -496 1088 -496Q1137 -496 1176.5 -477Q1216 -458 1240.8 -424.5Q1265.5 -391 1269 -348V-138Q1265.5 -95 1241 -61.5Q1216.5 -28 1176.8 -9Q1137 10 1088 10ZM1119 -128Q1168 -128 1198 -160.2Q1228 -192.5 1228 -243Q1228 -277 1214.5 -302.8Q1201 -328.5 1176.5 -343.2Q1152 -358 1119.5 -358Q1087.5 -358 1063 -343.2Q1038.5 -328.5 1024.2 -302.5Q1010 -276.5 1010 -243Q1010 -209.5 1024 -183.5Q1038 -157.5 1062.8 -142.8Q1087.5 -128 1119 -128ZM1221.5 0V-130.5L1244.5 -249L1221.5 -366.5V-486H1372V0ZM1480 0V-486H1633V0ZM1791 0V-284Q1791 -320.5 1768.5 -341Q1746 -361.5 1712.5 -361.5Q1689.5 -361.5 1671.5 -352.2Q1653.5 -343 1643.2 -325.8Q1633 -308.5 1633 -284L1573.5 -310Q1573.5 -367.5 1598.8 -409Q1624 -450.5 1667 -473.2Q1710 -496 1764 -496Q1814.5 -496 1855.2 -473Q1896 -450 1920 -408.8Q1944 -367.5 1944 -310.5V0ZM2102 0V-284Q2102 -320.5 2079.5 -341Q2057 -361.5 2023.5 -361.5Q2001 -361.5 1982.8 -352.2Q1964.5 -343 1954.2 -325.8Q1944 -308.5 1944 -284L1855.5 -295.5Q1858 -357.5 1885.2 -402.2Q1912.5 -447 1958.2 -471.5Q2004 -496 2061 -496Q2116.5 -496 2160.2 -472.5Q2204 -449 2229.5 -405.5Q2255 -362 2255 -301V0ZM2556 10Q2489 10 2436.2 -23Q2383.5 -56 2353.2 -113Q2323 -170 2323 -242.5Q2323 -315.5 2353.2 -372.8Q2383.5 -430 2436.2 -463Q2489 -496 2556 -496Q2605 -496 2644.5 -477Q2684 -458 2708.8 -424.5Q2733.5 -391 2737 -348V-138Q2733.5 -95 2709 -61.5Q2684.5 -28 2644.8 -9Q2605 10 2556 10ZM2587 -128Q2636 -128 2666 -160.2Q2696 -192.5 2696 -243Q2696 -277 2682.5 -302.8Q2669 -328.5 2644.5 -343.2Q2620 -358 2587.5 -358Q2555.5 -358 2531 -343.2Q2506.5 -328.5 2492.2 -302.5Q2478 -276.5 2478 -243Q2478 -209.5 2492 -183.5Q2506 -157.5 2530.8 -142.8Q2555.5 -128 2587 -128ZM2689.5 0V-130.5L2712.5 -249L2689.5 -366.5V-486H2840V0ZM2948 0V-486H3101V0ZM3530 0V-276.5Q3530 -315 3506.5 -338.2Q3483 -361.5 3446.6 -361.5Q3421.9 -361.5 3402.7 -351Q3383.5 -340.5 3372.8 -321.2Q3362 -302 3362 -276.5L3302.5 -305.5Q3302.5 -363 3327.8 -405.8Q3353 -448.5 3397.4 -472.2Q3441.9 -496 3498.2 -496Q3551.5 -496 3593.2 -470.5Q3635 -445 3659 -403Q3683 -361 3683 -311V0ZM3209 0V-486H3362V0Z"/><path class="y" d="M3024.500 -729.400L3116.900 -637L3024.500 -544.600L2932.100 -637Z"/></g>'
        '<g transform="translate(573.479 -19.703) scale(1.9703)"><path class="post" d="M15 10H37V90H15Z"/><path class="beam" d="M36 10H85V32H36Z"/><path class="key y" d="M61.500 36.500L78 53L61.500 69.500L45 53Z"/></g></g></svg>')
MARK = '<svg class="mk" viewBox="0 0 100 100" aria-hidden="true"><path class="post" d="M15 10H37V90H15Z"/><path class="beam" d="M36 10H85V32H36Z"/><path class="key y" d="M61.500 36.500L78 53L61.500 69.500L45 53Z"/></svg>'

mark = lambda f: hashlib.sha1(open('motion/' + f, 'rb').read().replace(b'\r\n', b'\n')).hexdigest()[:8]
SITE = 'https://omarshawqi.dev'


def build(L):
    e = html.escape
    _ = lambda ar, en: (ar, en)[L]
    p = lambda pair: e(pair[L], quote=False)
    q = lambda pair: e(pair[L])
    from urllib.parse import quote
    wa = 'https://wa.me/967772291980?text=' + quote(_('مرحبًا فريمين، أريد إعلانًا لشركتي.', 'Hi Framain, I’d like an ad for my business.'))
    title = _('فريمين موشن | إعلانات وموشن جرافيك', 'Framain Motion | Ad films and motion graphics')
    desc = _('فريمين استوديو موشن جرافيك: إعلانات فيديو وريلز بالعربية والإنجليزية، من النص إلى الصوت. شاهد الأعمال واعرف لمن صُنع كل عمل.', 'Framain is a motion graphics studio. Ad films and reels in Arabic and English, from script to sound. Watch the work and see who each film was made for.')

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
    # the Arabic headline moves the way Arabic does: the joins between letters stretch (kashida); the English one breathes in width
    k = '<i class="k">ـ<s>ـ</s><s>ـ</s></i>'
    head = _(f'<span aria-hidden="true"><b>نجـ</b>{k}<b>ـعل علامتـ</b>{k}<b>ـك</b></span><span aria-hidden="true"><b>تتـ</b>{k}<b>ـحـ</b>{k}<b>ـرّك</b></span>', '<span aria-hidden="true">We make</span><span aria-hidden="true">brands move</span>')
    return f'''<!DOCTYPE html>
<!-- Written by tools/build_motion.py. Do not edit by hand. -->
<html lang="{_('ar', 'en')}" dir="{_('rtl', 'ltr')}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="color-scheme" content="only light">
<meta name="theme-color" content="#f6f1e9">
<link rel="canonical" href="{SITE}/motion/{_('', 'en/')}">
<link rel="alternate" hreflang="ar" href="{SITE}/motion/">
<link rel="alternate" hreflang="en" href="{SITE}/motion/en/">
<link rel="alternate" hreflang="x-default" href="{SITE}/motion/">
<link rel="icon" href="/motion/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/motion/icon-180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{_('فريمين موشن', 'Framain Motion')}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{_('إعلانات فيديو وريلز وموشن جرافيك بالعربية والإنجليزية.', 'Ad films, reels and motion graphics in Arabic and English.')}">
<meta property="og:url" content="{SITE}/motion/{_('', 'en/')}">
<meta property="og:image" content="{SITE}/motion/{_('og-framain-ar.jpg', 'og-framain.jpg')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" as="font" type="font/woff2" href="/motion/readex.woff2" crossorigin>
<link rel="preload" as="image" href="/motion/drum-small.webp" media="(max-width: 860px)" fetchpriority="high">
<link rel="preload" as="image" href="/motion/drum-wide.webp" media="(min-width: 861px)" fetchpriority="high">
<link rel="stylesheet" href="/motion/motion.css?v={mark('motion.css')}">
<script>document.documentElement.classList.add("js");try{{if(!location.hash&&!sessionStorage.framain&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("opening")}}catch(e){{}}</script>
</head>
<body data-a data-play="{_('تشغيل', 'Play')}" data-pause="{_('إيقاف', 'Pause')}" data-sound="{_('شغّل بالصوت', 'Play with sound')}">
<a class="skip" data-i href="#films">{_('انتقل إلى الأعمال', 'Skip to the films')}</a>
<div class="line" aria-hidden="true"><i></i><b></b></div>
<div class="opener" aria-hidden="true">{LOGO}</div>
<header class="hero" id="top">
  <nav data-a aria-label="{_('الصفحة', 'Page')}">
    <a class="brand" data-a href="#top" aria-label="{_('فريمين', 'Framain')}">{LOGO}</a>
    <ul><li class="roomy"><a data-i href="#films">{_('الأعمال', 'Films')}</a></li><li class="wide-only"><a data-i href="#services">{_('الخدمات', 'Services')}</a></li><li class="wide-only"><a data-i href="#steps">{_('كيف نشتغل', 'How we work')}</a></li><li><a data-i href="#contact">{_('تواصل', 'Contact')}</a></li><li><a class="lang" data-i data-a data-lang href="{_('/motion/en/', '/motion/')}" lang="{_('en', 'ar')}" hreflang="{_('en', 'ar')}">{_('English', 'عربي')}</a></li></ul>
  </nav>
  <h1 data-i data-a aria-label="{_('نجعل علامتك تتحرّك', 'We make brands move')}">{head}</h1>
  <div class="drum">
    <div class="stage" data-drum><canvas aria-hidden="true"></canvas></div>
    <p class="now" aria-hidden="true"><b></b><span data-i>{_('اضغط لتشاهد، أو اسحب للتدوير', 'Press to watch, or drag to spin')}</span></p>
  </div>
  <div class="intro">
    <p data-i>{_('فريمين استوديو موشن جرافيك. نصنع إعلانك كاملًا، من النص إلى الصوت، بالعربية والإنجليزية.', 'Framain is a motion graphics studio. We make the whole ad, from script to sound, in Arabic and English.')}</p>
    <div class="acts"><a class="cta" data-i href="#films">{_('شاهد الأعمال', 'Watch the films')}</a><a class="cta line-b" data-i data-a href="{wa}" target="_blank" rel="noopener">{_('اطلب إعلانك', 'Order your ad')}</a></div>
  </div>
</header>
<main>
<section class="index" aria-labelledby="who">
  <h2 id="who" data-i>{_('علامات حرّكناها', 'Brands we’ve put in motion')}</h2>
  <ul>{''.join(f'<li><a href="#{i}" style="--bg:{b};--ink:{c}"><span class="n" data-i>{p(n)}</span><span class="w" data-i>{p(PLACES[i])}</span></a></li>' for i, n, w, b, c in INDEX)}</ul>
</section>
<section class="services" id="services" aria-labelledby="serv-h">
  <h2 id="serv-h" data-i>{_('ماذا نحرّك لك؟', 'What we can move for you')}</h2>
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
<section class="steps" id="steps" aria-labelledby="steps-h">
  <h2 id="steps-h" data-i>{_('كيف يُصنع إعلانك؟', 'How your ad gets made')}</h2>
  <ol>{''.join(f"""
    <li><h3 data-i>{p(t)}</h3><p data-i>{p(d)}</p></li>""" for t, d in STEPS)}
  </ol>
</section>
</main>
<footer id="contact">
  {MARK}
  <h2 data-i>{_('عندك منتج يستحق أن يتحرّك؟', 'Got something that should move?')}</h2>
  <p data-i>{_('أرسل لنا المنتج، ونرد عليك بفكرة.', 'Send us the product, and we’ll reply with an idea.')}</p>
  <div class="ways"><a class="cta" data-i data-a href="{wa}" target="_blank" rel="noopener">{_('راسلنا على واتساب', 'Message us on WhatsApp')}</a><a class="cta line-b" data-i href="https://www.instagram.com/framain.studio/" target="_blank" rel="noopener">{_('انستغرام', 'Instagram')}</a><a class="cta line-b" data-i href="mailto:7omarshawqi7@gmail.com?subject=Framain%20Motion">{_('أرسل بريدًا', 'Email us')}</a></div>
  <div class="small"><p><a class="lang" data-i data-a data-lang href="{_('/motion/en/', '/motion/')}" lang="{_('en', 'ar')}" hreflang="{_('en', 'ar')}">{_('View in English', 'اعرضها بالعربية')}</a></p><p><a class="home" data-a href="{_('/ar/', '/')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.2 12 4l8.500 7.200M6 9.500V20h12V9.500M10 20v-5.500h4V20"/></svg><span data-i>{_('موقع عمر شوقي', 'Omar Shawqi’s site')}</span></a></p></div>
</footer>
<a class="home float" data-a href="{_('/ar/', '/')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.2 12 4l8.500 7.200M6 9.500V20h12V9.500M10 20v-5.500h4V20"/></svg><span data-i>{_('موقع عمر شوقي', 'Omar Shawqi’s site')}</span></a>
<script src="/motion/motion.js?v={mark('motion.js')}" defer onerror="document.documentElement.className=''"></script>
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
