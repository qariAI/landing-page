#!/usr/bin/env python3
"""Generate localized /watch pages for the Qalqalah and Ikhfa video lessons."""
import re, json, sys
ROOT = sys.argv[1]  # usage: python3 scripts/gen-watch-pages.py . <ikhfa_youtube_id>
SITE = 'https://qariai.app'
IKHFA_YT = sys.argv[2] if len(sys.argv) > 2 else '__IKHFA_YT__'

base = open(f'{ROOT}/qalqalah-tajweed-video.html', encoding='utf-8').read()
CSS = re.search(r'<style>(.*?)</style>', base, re.S).group(1)
EN_NAV = re.search(r'<nav.*?</nav>', base, re.S).group(0)
EN_FOOT = re.search(r'<footer.*?</footer>', base, re.S).group(0)
GA = re.search(r'(<script async src="https://www.googletagmanager.com.*?</script>\n<script>.*?</script>)', base, re.S).group(1)
ICONS = re.search(r'(<link rel="icon" type="image/png".*?)<title>', base, re.S).group(1)

ART = {'ar': 'ar/ma-hiya-al-qalqala', 'fr': 'fr/qu-est-ce-que-le-qalqalah', 'ms': 'ms/apa-itu-qalqalah',
       'tr': 'tr/kalkale-nedir', 'ur': 'ur/qalqalah-kya-hai'}
NAV, FOOT = {'en': EN_NAV}, {'en': EN_FOOT}
for l, f in ART.items():
    s = open(f'{ROOT}/{f}.html', encoding='utf-8').read()
    NAV[l] = re.search(r'<nav.*?</nav>', s, re.S).group(0)
    FOOT[l] = re.search(r'<footer.*?</footer>', s, re.S).group(0)

RTL_CSS = {
 'ar': "body{direction:rtl;font-family:'Amiri',serif}\n.page-wrap{padding:130px 2rem 80px 2rem}\nh1,h2,h3{font-family:'Amiri',serif;line-height:1.35}\np,li{line-height:1.95}\n.hero-tag{letter-spacing:0}\n.internal-links h4{letter-spacing:0}\n",
 'ur': "body{direction:rtl;font-family:'Noto Naskh Arabic',serif}\n.page-wrap{padding:130px 2rem 80px 2rem}\nh1,h2,h3{font-family:'Noto Naskh Arabic',serif;line-height:1.5}\np,li{line-height:2.1}\n.hero-tag{letter-spacing:0}\n.internal-links h4{letter-spacing:0}\n",
}
FONTS = {
 'ar': 'family=Amiri:ital,wght@0,400;0,700;1,400&family=Cormorant+Garamond:wght@400;600;700&family=DM+Sans:wght@300;400;500;600',
 'ur': 'family=Amiri&family=Cormorant+Garamond:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&family=Noto+Naskh+Arabic:wght@400;500;600;700',
}
DEFAULT_FONTS = 'family=Amiri&family=Cormorant+Garamond:wght@400;600;700&family=DM+Sans:wght@300;400;500;600'

def ar(t):
    return f'<span class="ar">{t}</span>'

# ---------------------------------------------------------------- lessons
LESSONS = {
 'qalqalah': {
   'yt': 'KKWIeSNiCAA', 'mp4': '/videos/qalqalah-tajweed-lesson.mp4', 'jpg': '/videos/qalqalah-tajweed-lesson.jpg',
   'upload': '2026-12-05T09:20:00Z', 'dur': 'PT2M6S', 'utm': 'watch_qalqalah',
   'paths': {'en': '/watch/qalqalah-tajweed', 'ar': '/ar/watch/al-qalqala', 'fr': '/fr/watch/qalqalah-tajwid',
             'ms': '/ms/watch/qalqalah-tajwid', 'tr': '/tr/watch/kalkale-tecvid', 'ur': '/ur/watch/qalqalah-tajweed'},
 },
 'ikhfa': {
   'yt': IKHFA_YT, 'mp4': '/videos/ikhfa-tajweed-lesson.mp4', 'jpg': '/videos/ikhfa-tajweed-lesson.jpg',
   'upload': '2026-12-05T10:30:00Z', 'dur': 'PT2M11S', 'utm': 'watch_ikhfa',
   'paths': {'en': '/watch/ikhfa-tajweed', 'ar': '/ar/watch/al-ikhfa', 'fr': '/fr/watch/ikhfa-tajwid',
             'ms': '/ms/watch/ikhfa-tajwid', 'tr': '/tr/watch/ihfa-tecvid', 'ur': '/ur/watch/ikhfa-tajweed'},
 },
}
FILES = {  # route -> file
 '/watch/ikhfa-tajweed': 'ikhfa-tajweed-video.html',
}
for k, L in LESSONS.items():
    for l, p in L['paths'].items():
        if l != 'en':
            FILES[p] = f'{l}/watch-{p.rsplit("/",1)[1]}.html'

# Uthmani text (quran-json / QuranEnc), open tanween mapped for Amiri Quran.
Q = {
 '112:1': 'قُلۡ هُوَ ٱللَّهُ أَحَدٌ', '112:3': 'لَمۡ يَلِدۡ وَلَمۡ يُولَدۡ',
 '113:3': 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ', '109:3': 'وَلَآ أَنتُمۡ عَٰبِدُونَ مَآ أَعۡبُدُ',
 '88:12': 'فِيهَا عَيۡنࣱ جَارِيَةࣱ', '84:9': 'وَيَنقَلِبُ إِلَىٰٓ أَهۡلِهِۦ مَسۡرُورࣰا',
 '106:4': 'ٱلَّذِيٓ أَطۡعَمَهُم مِّن جُوعࣲ وَءَامَنَهُم مِّنۡ خَوۡفِۭ',
}
QL = ar('ق ط ب ج د')
IKHFA15 = ar('ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك')
HEAVY = ar('ص ض ط ظ ق')

# Per-locale strings. Each lesson x locale: title, desc, og, tag, h1, meta, lead, chapters[(num,text)], summary[html], practice, links[(href,text)], cta_h, cta_p
T = {}

# ---------- Ikhfa EN
T['ikhfa', 'en'] = dict(
 title='Ikhfa in Tajweed (Video Lesson): The Hidden Noon with Juz Amma Examples | QariAI',
 desc='Watch a 2-minute Ikhfa video lesson: the 15 letters, how to hide the noon with a 2-count ghunnah, examples from Juz Amma and the most common mistakes.',
 og='Ikhfa in Tajweed: Video Lesson', name='Ikhfa in Tajweed Explained | The Hidden Noon with Examples from Juz Amma',
 tag='▶ Video Lesson', h1='Ikhfa in Tajweed<br><em>The Hidden Noon</em>',
 meta='2 min · English on-screen text with Arabic examples', crumb='Ikhfa Video Lesson', crumb2=('Tajweed Rules', '/tajweed-rules'),
 lead=f'Ikhfa ({ar("إِخۡفَاء")}) means hiding. When a noon sakinah or tanween comes before one of 15 letters, the noon is not pronounced clearly: the tongue stays off the noon’s point and you hold a nasal ghunnah for about two counts. This lesson shows the letters, five examples from Juz Amma, and the mistakes to avoid.',
 h_cov='What this video covers',
 chapters=[('Chapter 1', 'The hook: where does the noon go in ' + ar('أَنتُمۡ') + '?'),
           ('Chapter 2', 'The rule, the 15 letters and how to say it: get ready for the next letter, hum for 2 counts, match heavy letters'),
           ('Chapter 3', 'Examples from Juz Amma: Al-Kafirun 109:3, Al-Falaq 113:3, Al-Ghashiyah 88:12, Al-Inshiqaq 84:9 and Quraysh 106:4'),
           ('Chapter 4', 'Common mistakes: a clear noon, no hum, or an “ng” or “m” sound'),
           ('Drill', 'Practise ' + ar('أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ')),
           ('Recap', 'The rule in one line')],
 h_sum='Lesson summary',
 summary=[
  f'<strong>The letters.</strong> Ikhfa applies before 15 letters: {IKHFA15}. These are all the letters not covered by izhar, idgham or iqlab. Before the heavy letters {HEAVY} the ghunnah is fuller; before the others it stays light.',
  f'<strong>Inside one word: Al-Kafirun 109:3.</strong> {ar(Q["109:3"])}. In {ar("أَنتُمۡ")} the noon meets a ت, so it is hidden: a(n)-tum, not a clear an-tum. The Mushaf writes this noon with no sukoon sign as a hint.',
  f'<strong>Across two words: Al-Falaq 113:3.</strong> {ar(Q["113:3"])}. The noon of {ar("مِن")} is hidden before the ش of {ar("شَرِّ")}.',
  f'<strong>Tanween: Al-Ghashiyah 88:12.</strong> {ar(Q["88:12"])}. The hidden “n” of the tanween on {ar("عَيۡنࣱ")} meets the ج, so it is hidden too.',
  f'<strong>A heavy letter: Al-Inshiqaq 84:9.</strong> In {ar("وَيَنقَلِبُ")} the noon is hidden before ق, a heavy letter, so the ghunnah is fuller and deeper.',
  f'<strong>Ikhfa vs izhar: Quraysh 106:4.</strong> {ar(Q["106:4"])}. {ar("مِّن جُوعࣲ")} is ikhfa (hidden before ج), but {ar("مِّنۡ خَوۡفِۭ")} is izhar: خ is a throat letter, so the noon is clear.',
  '<strong>The common mistakes.</strong> Saying a clear noon with the tongue on the gum ridge, rushing past it with no hum, or turning it into an “ng” or “m” sound. Hiding is not deleting: the ghunnah stays, only the noon’s contact goes.'],
 practice=f'<strong>Practise now:</strong> say {ar("أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ")} slowly, holding each hum for two counts, then recite Surah Al-Falaq and find every hidden noon. The QariAI app listens and tells you when the noon is too clear or the ghunnah is missing.',
 h_more='Read the full guides',
 more='For the full list of letters, how ikhfa differs from idgham and izhar, and more Quran examples, read <a href="/learn/ikhfa-explained" style="color:var(--emerald)">Ikhfa in Tajweed: Letters, Rules and Examples</a> and <a href="/learn/noon-sakinah-and-tanween-rules" style="color:var(--emerald)">The Rules of Noon Sakinah and Tanween</a>.',
 related='📚 Related',
 links=[('/learn/ikhfa-explained', 'Ikhfa Explained'), ('/learn/noon-sakinah-and-tanween-rules', 'Noon Sakinah and Tanween Rules'),
        ('/learn/idgham-explained', 'Idgham Explained'), ('/learn/izhar-explained', 'Izhar Explained'),
        ('/learn/ghunnah-explained', 'Ghunnah Explained'), ('/watch/qalqalah-tajweed', 'Qalqalah Video Lesson'),
        ('/tajweed-rules', 'Tajweed Rules Overview')],
 cta_h='Practise Ikhfa with Instant Feedback', cta_p='Recite Surah Al-Falaq into QariAI and it tells you if your noon is too clear or your ghunnah is missing.',
 cta_btn='Download QariAI Free',
)

# ---------- Qalqalah locales
QA = {
 'ar': dict(
  title='شرح القلقلة في التجويد بالفيديو: أمثلة من سورة الإخلاص وجزء عمّ | QariAI',
  desc='درس فيديو قصير عن القلقلة: حروفها الخمسة (ق ط ب ج د)، والقلقلة الصغرى والكبرى، وأمثلة من سورة الإخلاص والفلق، والخطأ الشائع وكيف تصححه.',
  og='القلقلة في التجويد: درس فيديو', tag='▶ درس فيديو', h1='القلقلة في التجويد<br><em>أيّ الحروف ترتدّ؟</em>',
  meta='دقيقتان · نص على الشاشة بالإنجليزية مع الأمثلة بالعربية', crumb='درس القلقلة بالفيديو', crumb2=('أحكام التجويد', '/ar/tajweed-rules'),
  lead=f'القلقلة اضطراب الصوت عند النطق بأحد خمسة حروف ساكنة حتى يُسمع له نبرة قوية: {QL}. يعرض هذا الدرس الحروف، ويشرح أمثلة من سورة الإخلاص والفلق، ويصحح الخطأ الأشهر: تحويل القلقلة إلى حركة زائدة.',
  h_cov='محتوى الدرس',
  chapters=[('الفصل 1', 'المدخل: أيّ الحروف تُقلقَل؟'),
            ('الفصل 2', 'معنى القلقلة، والصغرى والكبرى، والحروف الخمسة المجموعة في ' + ar('قُطۡبُ جَدٍّ')),
            ('الفصل 3', 'أمثلة من جزء عمّ: الإخلاص 1 و2 و3، والفلق 1 و3'),
            ('الفصل 4', 'الأخطاء الشائعة: الحركة الزائدة، والدال المكتومة، والقلقلة المبالغ فيها'),
            ('تمرين', 'تدرّب على ' + ar('أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ')),
            ('خلاصة', 'الحروف الخمسة وطريقة التدرب عليها')],
  h_sum='ملخص الدرس',
  summary=[
   f'<strong>الحروف.</strong> حروف القلقلة خمسة: القاف والطاء والباء والجيم والدال، ويجمعها قولك {ar("قُطۡبُ جَدٍّ")}. وتُقلقَل إذا كانت ساكنة، سواء كان السكون أصلياً في وسط الكلمة أو عارضاً عند الوقف.',
   f'<strong>الصغرى والكبرى.</strong> إذا كان الحرف الساكن في وسط الكلمة فالقلقلة صغرى خفيفة، وإذا وقفت عليه فهي كبرى أوضح وأقوى.',
   f'<strong>سورة الإخلاص 1.</strong> {ar(Q["112:1"])}. عند الوقف على {ar("أَحَدۡ")} تُقلقَل الدال قلقلة واضحة.',
   f'<strong>سورة الإخلاص 3.</strong> {ar(Q["112:3"])}. في الآية قلقلتان: صغرى في {ar("يَلِدۡ")} عند الوصل، وكبرى في {ar("يُولَدۡ")} عند الوقف.',
   f'<strong>سورة الفلق.</strong> الوقف على {ar("ٱلۡفَلَقِ")} (1) يُقلقِل القاف، والوقف على {ar("وَقَبَ")} (3) يُقلقِل الباء. أما القاف في {ar("وَقَبَ")} فمفتوحة فلا قلقلة فيها.',
   '<strong>الخطأ الشائع.</strong> يقول كثير من المتعلمين «أَحَدَهْ» فيزيدون حركة بعد الدال. والصواب نبرة طبيعية بلا صوت زائد: القلقلة إطلاق للحرف، وليست فتحة ولا كسرة ولا ضمة.'],
  practice=f'<strong>تدرّب الآن:</strong> انطق {ar("أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ")} ببطء، ثم اقرأ سورة الإخلاص وانتبه للقلقلة في كل دال. تطبيق QariAI يستمع إليك ويخبرك إن كانت القلقلة ناقصة أو مبالغاً فيها.',
  h_more='اقرأ الشرح الكامل',
  more='للتفصيل في مراتب القلقلة وأمثلة أخرى من القرآن، اقرأ <a href="/ar/ma-hiya-al-qalqala" style="color:var(--emerald)">ما هي القلقلة؟ المعنى والأحكام والأنواع</a>.',
  related='📚 روابط ذات صلة',
  links=[('/ar/ma-hiya-al-qalqala', 'ما هي القلقلة؟'), ('/ar/watch/al-ikhfa', 'درس الإخفاء بالفيديو'), ('/ar/tajweed-mistakes', 'أخطاء التجويد الشائعة'),
         ('/ar/anwa-al-tajweed', 'أنواع التجويد'), ('/ar/at-tajweed-lilmubtadiin', 'التجويد للمبتدئين')],
  cta_h='تدرّب على القلقلة مع تصحيح فوري', cta_p='اقرأ سورة الإخلاص في تطبيق QariAI وسيخبرك إن كانت القلقلة ناقصة أو تحولت إلى حركة زائدة.', cta_btn='حمّل QariAI مجاناً'),
 'fr': dict(
  title='La Qalqalah en tajwid (leçon vidéo) : exemples de la sourate Al-Ikhlas et de Juz Amma | QariAI',
  desc='Leçon vidéo courte sur la Qalqalah : les cinq lettres qui rebondissent (ق ط ب ج د), sughra et kubra, des exemples d’Al-Ikhlas et Al-Falaq, et l’erreur la plus fréquente.',
  og='La Qalqalah en tajwid : leçon vidéo', tag='▶ Leçon vidéo', h1='La Qalqalah en tajwid<br><em>Quelles lettres rebondissent ?</em>',
  meta='2 min · texte à l’écran en anglais, exemples en arabe', crumb='Leçon vidéo sur la Qalqalah', crumb2=('Types de tajwid', '/fr/types-de-tajwid'),
  lead=f'La Qalqalah est le petit écho, ou rebond, de cinq lettres arabes lorsqu’elles portent un soukoun : {QL}. Cette leçon présente les lettres, des exemples de la sourate Al-Ikhlas et Al-Falaq, et corrige l’erreur la plus courante : transformer le rebond en voyelle supplémentaire.',
  h_cov='Contenu de la vidéo',
  chapters=[('Chapitre 1', 'L’accroche : quelles lettres rebondissent ?'),
            ('Chapitre 2', 'Le sens, sughra et kubra, et les cinq lettres, mémorisées par ' + ar('قُطۡبُ جَدٍّ') + ' (Qutbu Jadd)'),
            ('Chapitre 3', 'Exemples de Juz Amma : Al-Ikhlas 112:1, 112:2, 112:3 et Al-Falaq 113:1, 113:3'),
            ('Chapitre 4', 'Erreurs fréquentes : la voyelle ajoutée, le Dal étouffé et le rebond exagéré'),
            ('Exercice', 'Entraînez-vous : ' + ar('أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ')),
            ('Récap', 'Les cinq lettres et comment les pratiquer')],
  h_sum='Résumé de la leçon',
  summary=[
   f'<strong>Les lettres.</strong> La Qalqalah concerne cinq lettres : Qaf (ق), Ta (ط), Ba (ب), Jim (ج) et Dal (د). Elles rebondissent quand elles portent un soukoun, écrit au milieu d’un mot ou créé par l’arrêt en fin de mot.',
   '<strong>Sughra et kubra.</strong> Au milieu d’un mot, le rebond est léger (sughra). Quand on s’arrête sur la lettre, il est plus net et plus fort (kubra).',
   f'<strong>Al-Ikhlas 112:1.</strong> {ar(Q["112:1"])}. En s’arrêtant sur {ar("أَحَدۡ")}, le Dal final rebondit clairement : a-ḥa-d.',
   f'<strong>Al-Ikhlas 112:3.</strong> {ar(Q["112:3"])}. Deux rebonds : un léger sur {ar("يَلِدۡ")} en continuant, un net sur {ar("يُولَدۡ")} à l’arrêt.',
   f'<strong>Al-Falaq.</strong> L’arrêt sur {ar("ٱلۡفَلَقِ")} (113:1) fait rebondir le Qaf, et l’arrêt sur {ar("وَقَبَ")} (113:3) fait rebondir le Ba. Le Qaf de {ar("وَقَبَ")} porte une fatha, il ne rebondit donc pas.',
   '<strong>L’erreur fréquente.</strong> Beaucoup disent « a-ḥa-dah » en ajoutant une voyelle après le Dal. Le bon son est un écho naturel sans voyelle ajoutée : a-ḥa-d.'],
  practice=f'<strong>Entraînez-vous :</strong> dites {ar("أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ")} lentement, puis récitez la sourate Al-Ikhlas en écoutant le rebond sur chaque Dal. L’application QariAI vous écoute et vous signale un rebond manquant ou exagéré.',
  h_more='Lire le guide complet',
  more='Pour les niveaux de la Qalqalah et d’autres exemples du Coran, lisez <a href="/fr/qu-est-ce-que-le-qalqalah" style="color:var(--emerald)">Qu’est-ce que la Qalqalah ?</a>',
  related='📚 À lire aussi',
  links=[('/fr/qu-est-ce-que-le-qalqalah', 'Qu’est-ce que la Qalqalah ?'), ('/fr/watch/ikhfa-tajwid', 'Leçon vidéo : l’Ikhfa'), ('/fr/erreurs-de-tajwid', 'Erreurs de tajwid'),
         ('/fr/types-de-tajwid', 'Types de tajwid'), ('/fr/tajwid-pour-debutants', 'Tajwid pour débutants')],
  cta_h='Pratiquez la Qalqalah avec une correction instantanée', cta_p='Récitez la sourate Al-Ikhlas dans QariAI : l’appli vous dit si le rebond manque ou devient une voyelle en trop.', cta_btn='Télécharger QariAI gratuitement'),
 'ms': dict(
  title='Qalqalah dalam Tajwid (Video): Contoh dari Surah Al-Ikhlas dan Juz Amma | QariAI',
  desc='Video pendek tentang Qalqalah: lima huruf yang melantun (ق ط ب ج د), sughra dan kubra, contoh dari Surah Al-Ikhlas dan Al-Falaq, serta kesilapan yang paling biasa.',
  og='Qalqalah dalam Tajwid: Pelajaran Video', tag='▶ Pelajaran Video', h1='Qalqalah dalam Tajwid<br><em>Huruf Mana Yang Melantun?</em>',
  meta='2 min · teks skrin dalam bahasa Inggeris, contoh dalam bahasa Arab', crumb='Video Qalqalah', crumb2=('Jenis-jenis Tajwid', '/ms/jenis-jenis-tajwid'),
  lead=f'Qalqalah ialah lantunan atau gema pendek pada lima huruf Arab apabila ia bertanda sukun: {QL}. Pelajaran ini menunjukkan huruf-hurufnya, contoh dari Surah Al-Ikhlas dan Al-Falaq, dan membetulkan kesilapan paling biasa: menukar lantunan menjadi baris tambahan.',
  h_cov='Kandungan video',
  chapters=[('Bab 1', 'Pembukaan: huruf mana yang melantun?'),
            ('Bab 2', 'Maksud, sughra dan kubra, serta lima huruf yang dihafal sebagai ' + ar('قُطۡبُ جَدٍّ')),
            ('Bab 3', 'Contoh dari Juz Amma: Al-Ikhlas 112:1, 112:2, 112:3 dan Al-Falaq 113:1, 113:3'),
            ('Bab 4', 'Kesilapan biasa: baris tambahan, Dal yang mati dan lantunan berlebihan'),
            ('Latihan', 'Latih ' + ar('أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ')),
            ('Rumusan', 'Lima huruf dan cara melatihnya')],
  h_sum='Ringkasan pelajaran',
  summary=[
   '<strong>Huruf-hurufnya.</strong> Qalqalah berlaku pada lima huruf: Qaf (ق), Tho (ط), Ba (ب), Jim (ج) dan Dal (د). Ia melantun apabila bersukun, sama ada sukun asli di tengah kalimah atau sukun kerana waqaf.',
   '<strong>Sughra dan kubra.</strong> Di tengah kalimah lantunannya ringan (sughra). Apabila berhenti pada huruf itu, lantunannya lebih jelas dan kuat (kubra).',
   f'<strong>Al-Ikhlas 112:1.</strong> {ar(Q["112:1"])}. Apabila berhenti pada {ar("أَحَدۡ")}, Dal di hujung melantun dengan jelas: a-ḥa-d.',
   f'<strong>Al-Ikhlas 112:3.</strong> {ar(Q["112:3"])}. Dua lantunan: ringan pada {ar("يَلِدۡ")} ketika bersambung, dan jelas pada {ar("يُولَدۡ")} ketika berhenti.',
   f'<strong>Al-Falaq.</strong> Berhenti pada {ar("ٱلۡفَلَقِ")} (113:1) melantunkan Qaf, dan berhenti pada {ar("وَقَبَ")} (113:3) melantunkan Ba. Qaf dalam {ar("وَقَبَ")} berbaris atas, jadi ia tidak melantun.',
   '<strong>Kesilapan biasa.</strong> Ramai menyebut “a-ḥa-dah” dengan menambah baris selepas Dal. Bunyi yang betul ialah gema semula jadi tanpa baris tambahan: a-ḥa-d.'],
  practice=f'<strong>Latih sekarang:</strong> sebut {ar("أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ")} perlahan-lahan, kemudian baca Surah Al-Ikhlas dan dengar lantunan pada setiap Dal. Aplikasi QariAI mendengar dan memberitahu jika lantunan tiada atau berlebihan.',
  h_more='Baca panduan penuh',
  more='Untuk tingkatan Qalqalah dan lebih banyak contoh dari Al-Quran, baca <a href="/ms/apa-itu-qalqalah" style="color:var(--emerald)">Apa itu Qalqalah?</a>',
  related='📚 Berkaitan',
  links=[('/ms/apa-itu-qalqalah', 'Apa itu Qalqalah?'), ('/ms/watch/ikhfa-tajwid', 'Video Ikhfa'), ('/ms/kesilapan-tajwid', 'Kesilapan Tajwid'),
         ('/ms/jenis-jenis-tajwid', 'Jenis-jenis Tajwid'), ('/ms/tajwid-untuk-pemula', 'Tajwid untuk Pemula')],
  cta_h='Latih Qalqalah dengan Maklum Balas Segera', cta_p='Baca Surah Al-Ikhlas ke dalam QariAI dan ia memberitahu jika lantunan anda tiada atau bertukar menjadi baris tambahan.', cta_btn='Muat Turun QariAI Percuma'),
 'tr': dict(
  title='Tecvidde Kalkale (Video Ders): İhlas Suresi ve Amme Cüzünden Örnekler | QariAI',
  desc='Kısa kalkale video dersi: sekeli beş harf (ق ط ب ج د), küçük ve büyük kalkale, İhlas ve Felak surelerinden örnekler ve en yaygın hata.',
  og='Tecvidde Kalkale: Video Ders', tag='▶ Video Ders', h1='Tecvidde Kalkale<br><em>Hangi Harfler Sekme Yapar?</em>',
  meta='2 dk · ekranda İngilizce metin, Arapça örnekler', crumb='Kalkale Video Dersi', crumb2=('Yeni Başlayanlar İçin Tecvid', '/tr/yeni-baslayanlar-icin-tecvid'),
  lead=f'Kalkale, beş Arap harfi sakin olduğunda çıkan kısa yankı ya da sekmedir: {QL}. Bu ders harfleri gösterir, İhlas ve Felak surelerinden örnekleri işler ve en yaygın hatayı düzeltir: sekmeyi fazladan bir harekeye çevirmek.',
  h_cov='Videoda neler var',
  chapters=[('Bölüm 1', 'Giriş: hangi harfler sekme yapar?'),
            ('Bölüm 2', 'Anlamı, küçük ve büyük kalkale ve ' + ar('قُطۡبُ جَدٍّ') + ' (Kutbu Cedd) ile ezberlenen beş harf'),
            ('Bölüm 3', 'Amme cüzünden örnekler: İhlas 112:1, 112:2, 112:3 ve Felak 113:1, 113:3'),
            ('Bölüm 4', 'Yaygın hatalar: fazladan hareke, sönük Dal ve abartılı sekme'),
            ('Alıştırma', ar('أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ') + ' çalışın'),
            ('Özet', 'Beş harf ve nasıl çalışılır')],
  h_sum='Ders özeti',
  summary=[
   '<strong>Harfler.</strong> Kalkale beş harfte olur: Kaf (ق), Tı (ط), Be (ب), Cim (ج) ve Dal (د). Bu harfler sakin olduğunda, ister kelimenin ortasında yazılı cezm ile ister durakta (vakıf) oluşan sükûn ile, sekme yapar.',
   '<strong>Küçük ve büyük kalkale.</strong> Kelime ortasında sekme hafiftir (sugra). Harf üzerinde durulduğunda daha belirgin ve güçlüdür (kübra).',
   f'<strong>İhlas 112:1.</strong> {ar(Q["112:1"])}. {ar("أَحَدۡ")} üzerinde durunca son Dal net bir şekilde sekme yapar: e-ha-d.',
   f'<strong>İhlas 112:3.</strong> {ar(Q["112:3"])}. İki sekme: geçerken {ar("يَلِدۡ")} üzerinde hafif, dururken {ar("يُولَدۡ")} üzerinde net.',
   f'<strong>Felak.</strong> {ar("ٱلۡفَلَقِ")} (113:1) üzerinde durmak Kaf’ı, {ar("وَقَبَ")} (113:3) üzerinde durmak Be’yi sektirir. {ar("وَقَبَ")} kelimesindeki Kaf üstünlü olduğu için sekmez.',
   '<strong>Yaygın hata.</strong> Birçok kişi Dal’dan sonra hareke ekleyerek “e-ha-de” der. Doğrusu fazladan ses olmadan doğal bir yankıdır: e-ha-d.'],
  practice=f'<strong>Şimdi çalışın:</strong> {ar("أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ")} hecelerini yavaşça söyleyin, sonra İhlas suresini okuyup her Dal’daki sekmeyi dinleyin. QariAI uygulaması sizi dinler ve sekme eksik ya da abartılıysa söyler.',
  h_more='Ayrıntılı rehberi okuyun',
  more='Kalkalenin dereceleri ve Kur’an’dan daha fazla örnek için <a href="/tr/kalkale-nedir" style="color:var(--emerald)">Kalkale nedir?</a> yazısını okuyun.',
  related='📚 İlgili',
  links=[('/tr/kalkale-nedir', 'Kalkale nedir?'), ('/tr/watch/ihfa-tecvid', 'İhfa video dersi'), ('/tr/yeni-baslayanlar-icin-tecvid', 'Yeni Başlayanlar İçin Tecvid'),
         ('/tr/academy', 'QariAI Akademi')],
  cta_h='Kalkaleyi Anında Geri Bildirimle Çalışın', cta_p='İhlas suresini QariAI’ye okuyun; sekmeniz eksikse ya da fazladan harekeye dönüşüyorsa size söylesin.', cta_btn='QariAI’yi Ücretsiz İndirin'),
 'ur': dict(
  title='تجوید میں قلقلہ (ویڈیو سبق): سورۃ الاخلاص اور پارہ عم کی مثالیں | QariAI',
  desc='قلقلہ کا مختصر ویڈیو سبق: پانچ حروف (ق ط ب ج د)، قلقلہ صغریٰ اور کبریٰ، سورۃ الاخلاص اور الفلق سے مثالیں، اور سب سے عام غلطی۔',
  og='تجوید میں قلقلہ: ویڈیو سبق', tag='▶ ویڈیو سبق', h1='تجوید میں قلقلہ<br><em>کون سے حروف اچھلتے ہیں؟</em>',
  meta='2 منٹ · اسکرین پر انگریزی متن، عربی مثالیں', crumb='قلقلہ ویڈیو سبق', crumb2=('مبتدی کے لیے تجوید', '/ur/mubtadi-ke-liye-tajweed'),
  lead=f'قلقلہ پانچ عربی حروف کی ہلکی سی گونج یا اچھال ہے جب ان پر سکون ہو: {QL}۔ یہ سبق حروف دکھاتا ہے، سورۃ الاخلاص اور الفلق سے مثالیں سمجھاتا ہے، اور سب سے عام غلطی درست کرتا ہے: قلقلہ کو اضافی حرکت بنا دینا۔',
  h_cov='ویڈیو میں کیا ہے',
  chapters=[('حصہ 1', 'آغاز: کون سے حروف اچھلتے ہیں؟'),
            ('حصہ 2', 'معنی، صغریٰ اور کبریٰ، اور پانچ حروف جو ' + ar('قُطۡبُ جَدٍّ') + ' میں جمع ہیں'),
            ('حصہ 3', 'پارہ عم سے مثالیں: الاخلاص 112:1، 112:2، 112:3 اور الفلق 113:1، 113:3'),
            ('حصہ 4', 'عام غلطیاں: اضافی حرکت، دبی ہوئی دال اور حد سے زیادہ اچھال'),
            ('مشق', ar('أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ') + ' کی مشق'),
            ('خلاصہ', 'پانچ حروف اور ان کی مشق کا طریقہ')],
  h_sum='سبق کا خلاصہ',
  summary=[
   '<strong>حروف۔</strong> قلقلہ پانچ حروف میں ہوتا ہے: قاف (ق)، طاء (ط)، باء (ب)، جیم (ج) اور دال (د)۔ یہ اس وقت اچھلتے ہیں جب ان پر سکون ہو، چاہے لفظ کے درمیان لکھا ہو یا آخر میں وقف کرنے سے آئے۔',
   '<strong>صغریٰ اور کبریٰ۔</strong> لفظ کے درمیان اچھال ہلکا ہوتا ہے (صغریٰ)۔ جب حرف پر وقف کریں تو زیادہ واضح اور مضبوط ہوتا ہے (کبریٰ)۔',
   f'<strong>الاخلاص 112:1۔</strong> {ar(Q["112:1"])}۔ {ar("أَحَدۡ")} پر وقف کرنے سے آخری دال صاف اچھلتی ہے۔',
   f'<strong>الاخلاص 112:3۔</strong> {ar(Q["112:3"])}۔ ایک آیت میں دو قلقلے: ملا کر پڑھتے ہوئے {ar("يَلِدۡ")} پر ہلکا، اور وقف کرتے ہوئے {ar("يُولَدۡ")} پر واضح۔',
   f'<strong>الفلق۔</strong> {ar("ٱلۡفَلَقِ")} (113:1) پر وقف سے قاف اور {ar("وَقَبَ")} (113:3) پر وقف سے باء اچھلتی ہے۔ {ar("وَقَبَ")} کے قاف پر زبر ہے، اس لیے وہ نہیں اچھلتا۔',
   '<strong>عام غلطی۔</strong> بہت سے لوگ دال کے بعد حرکت بڑھا کر «اَحَدَہ» پڑھتے ہیں۔ درست آواز بغیر اضافی حرکت کے قدرتی گونج ہے۔'],
  practice=f'<strong>ابھی مشق کریں:</strong> {ar("أَقۡ، أَطۡ، أَبۡ، أَجۡ، أَدۡ")} آہستہ پڑھیں، پھر سورۃ الاخلاص پڑھ کر ہر دال کا اچھال سنیں۔ QariAI ایپ آپ کو سنتی ہے اور بتاتی ہے کہ قلقلہ کم ہے یا زیادہ۔',
  h_more='مکمل مضمون پڑھیں',
  more='قلقلہ کے درجات اور قرآن سے مزید مثالوں کے لیے <a href="/ur/qalqalah-kya-hai" style="color:var(--emerald)">قلقلہ کیا ہے؟</a> پڑھیں۔',
  related='📚 متعلقہ',
  links=[('/ur/qalqalah-kya-hai', 'قلقلہ کیا ہے؟'), ('/ur/watch/ikhfa-tajweed', 'اخفاء ویڈیو سبق'), ('/ur/mubtadi-ke-liye-tajweed', 'مبتدی کے لیے تجوید'),
         ('/ur/academy', 'QariAI اکیڈمی')],
  cta_h='فوری رہنمائی کے ساتھ قلقلہ کی مشق کریں', cta_p='سورۃ الاخلاص QariAI میں پڑھیں، ایپ بتائے گی کہ قلقلہ کم ہے یا اضافی حرکت بن رہا ہے۔', cta_btn='QariAI مفت ڈاؤن لوڈ کریں'),
}
for l, d in QA.items():
    T['qalqalah', l] = d

# ---------- Ikhfa locales
IK_EX = lambda: None
IA = {
 'ar': dict(
  title='شرح الإخفاء الحقيقي في التجويد بالفيديو: النون المخفاة مع أمثلة من جزء عمّ | QariAI',
  desc='درس فيديو في دقيقتين عن الإخفاء: الحروف الخمسة عشر، وكيف تُخفى النون بغنة مقدار حركتين، وأمثلة من جزء عمّ، وأشهر الأخطاء.',
  og='الإخفاء في التجويد: درس فيديو', tag='▶ درس فيديو', h1='الإخفاء في التجويد<br><em>النون المخفاة</em>',
  meta='دقيقتان · نص على الشاشة بالإنجليزية مع الأمثلة بالعربية', crumb='درس الإخفاء بالفيديو', crumb2=('أحكام التجويد', '/ar/tajweed-rules'),
  lead=f'الإخفاء لغةً الستر، واصطلاحاً النطق بالنون الساكنة أو التنوين بصفة بين الإظهار والإدغام، عارياً عن التشديد، مع بقاء الغنة بمقدار حركتين، وذلك قبل خمسة عشر حرفاً. يعرض الدرس الحروف وخمسة أمثلة من جزء عمّ والأخطاء التي ينبغي تجنبها.',
  h_cov='محتوى الدرس',
  chapters=[('الفصل 1', 'المدخل: أين تذهب النون في ' + ar('أَنتُمۡ') + '؟'),
            ('الفصل 2', 'الحكم والحروف الخمسة عشر وطريقة الأداء: تهيئة اللسان للحرف التالي، وغنة بمقدار حركتين، وتفخيمها قبل حروف الاستعلاء'),
            ('الفصل 3', 'أمثلة من جزء عمّ: الكافرون 3، الفلق 3، الغاشية 12، الانشقاق 9، قريش 4'),
            ('الفصل 4', 'الأخطاء الشائعة: إظهار النون، أو حذف الغنة، أو قلبها إلى ميم أو «نغ»'),
            ('تمرين', 'تدرّب على ' + ar('أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ')),
            ('خلاصة', 'الحكم في سطر واحد')],
  h_sum='ملخص الدرس',
  summary=[
   f'<strong>الحروف.</strong> حروف الإخفاء خمسة عشر: {IKHFA15}، وهي الباقية بعد حروف الإظهار والإدغام والإقلاب، وقد جمعها صاحب التحفة في أوائل كلمات: {ar("صِفۡ ذَا ثَنَا كَمۡ جَادَ شَخۡصٌ قَدۡ سَمَا دُمۡ طَيِّبًا زِدۡ فِي تُقًى ضَعۡ ظَالِمَا")}. وتُفخَّم الغنة قبل حروف الاستعلاء {HEAVY} وتُرقَّق قبل غيرها.',
   f'<strong>في كلمة واحدة: الكافرون 3.</strong> {ar(Q["109:3"])}. في {ar("أَنتُمۡ")} جاءت النون الساكنة قبل التاء فتُخفى. ولاحظ أن المصحف يكتب هذه النون بلا علامة سكون إشارةً إلى إخفائها.',
   f'<strong>في كلمتين: الفلق 3.</strong> {ar(Q["113:3"])}. نون {ar("مِن")} تُخفى عند الشين في {ar("شَرِّ")}.',
   f'<strong>التنوين: الغاشية 12.</strong> {ar(Q["88:12"])}. تنوين {ar("عَيۡنࣱ")} يُخفى عند الجيم، والتنوين مكتوب متتابعاً للإشارة إلى ذلك.',
   f'<strong>حرف مفخّم: الانشقاق 9.</strong> في {ar("وَيَنقَلِبُ")} تُخفى النون عند القاف، وهي من حروف الاستعلاء، فتأتي الغنة مفخّمة.',
   f'<strong>الإخفاء والإظهار: قريش 4.</strong> {ar(Q["106:4"])}. {ar("مِّن جُوعࣲ")} إخفاء عند الجيم، أما {ar("مِّنۡ خَوۡفِۭ")} فإظهار لأن الخاء من حروف الحلق.',
   '<strong>الأخطاء الشائعة.</strong> إظهار النون بإلصاق اللسان باللثة، أو المرور عليها بلا غنة، أو قلبها ميماً أو صوت «نغ». الإخفاء ليس حذفاً: تبقى الغنة، ويزول اعتماد اللسان على مخرج النون.'],
  practice=f'<strong>تدرّب الآن:</strong> انطق {ar("أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ")} ببطء مع غنة بمقدار حركتين، ثم اقرأ سورة الفلق واستخرج كل نون مخفاة. تطبيق QariAI يستمع إليك وينبهك إذا أظهرت النون أو نقصت الغنة.',
  h_more='اقرأ المزيد',
  more='لأنواع التجويد وأحكام النون الساكنة والتنوين، اقرأ <a href="/ar/anwa-al-tajweed" style="color:var(--emerald)">أنواع التجويد</a> و<a href="/ar/tajweed-rules" style="color:var(--emerald)">أحكام التجويد</a>.',
  related='📚 روابط ذات صلة',
  links=[('/ar/watch/al-qalqala', 'درس القلقلة بالفيديو'), ('/ar/anwa-al-tajweed', 'أنواع التجويد'), ('/ar/tajweed-rules', 'أحكام التجويد'),
         ('/ar/tajweed-mistakes', 'أخطاء التجويد الشائعة'), ('/ar/at-tajweed-lilmubtadiin', 'التجويد للمبتدئين')],
  cta_h='تدرّب على الإخفاء مع تصحيح فوري', cta_p='اقرأ سورة الفلق في تطبيق QariAI وسينبهك إذا أظهرت النون أو نقصت الغنة.', cta_btn='حمّل QariAI مجاناً'),
 'fr': dict(
  title='L’Ikhfa en tajwid (leçon vidéo) : le Noun caché, exemples de Juz Amma | QariAI',
  desc='Leçon vidéo de 2 minutes sur l’Ikhfa : les 15 lettres, comment cacher le noun avec une ghunnah de 2 temps, des exemples de Juz Amma et les erreurs les plus fréquentes.',
  og='L’Ikhfa en tajwid : leçon vidéo', tag='▶ Leçon vidéo', h1='L’Ikhfa en tajwid<br><em>Le Noun caché</em>',
  meta='2 min · texte à l’écran en anglais, exemples en arabe', crumb='Leçon vidéo sur l’Ikhfa', crumb2=('Types de tajwid', '/fr/types-de-tajwid'),
  lead=f'Ikhfa ({ar("إِخۡفَاء")}) signifie « cacher ». Quand un noun sakin ou un tanwin précède l’une des 15 lettres, le noun n’est pas prononcé clairement : la langue ne touche pas le point du noun et l’on garde une ghunnah (son nasal) d’environ deux temps. Cette leçon montre les lettres, cinq exemples de Juz Amma et les erreurs à éviter.',
  h_cov='Contenu de la vidéo',
  chapters=[('Chapitre 1', 'L’accroche : où passe le noun dans ' + ar('أَنتُمۡ') + ' ?'),
            ('Chapitre 2', 'La règle, les 15 lettres et la prononciation : préparer la lettre suivante, nasaliser 2 temps, alourdir avant les lettres emphatiques'),
            ('Chapitre 3', 'Exemples de Juz Amma : Al-Kafirun 109:3, Al-Falaq 113:3, Al-Ghashiya 88:12, Al-Inshiqaq 84:9 et Quraysh 106:4'),
            ('Chapitre 4', 'Erreurs fréquentes : noun trop clair, pas de nasalisation, ou un son « ng » ou « m »'),
            ('Exercice', 'Entraînez-vous : ' + ar('أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ')),
            ('Récap', 'La règle en une ligne')],
  h_sum='Résumé de la leçon',
  summary=[
   f'<strong>Les lettres.</strong> L’Ikhfa s’applique devant 15 lettres : {IKHFA15}, c’est-à-dire toutes celles qui ne relèvent ni de l’izhar, ni de l’idgham, ni de l’iqlab. Devant les lettres emphatiques {HEAVY}, la ghunnah est plus pleine ; devant les autres, elle reste légère.',
   f'<strong>Dans un seul mot : Al-Kafirun 109:3.</strong> {ar(Q["109:3"])}. Dans {ar("أَنتُمۡ")}, le noun précède un ت : il est caché, a(n)-tum et non an-tum. Le Mushaf l’écrit sans signe de soukoun pour l’indiquer.',
   f'<strong>Entre deux mots : Al-Falaq 113:3.</strong> {ar(Q["113:3"])}. Le noun de {ar("مِن")} est caché devant le ش de {ar("شَرِّ")}.',
   f'<strong>Le tanwin : Al-Ghashiya 88:12.</strong> {ar(Q["88:12"])}. Le « n » du tanwin de {ar("عَيۡنࣱ")} rencontre le ج : il est caché lui aussi.',
   f'<strong>Une lettre emphatique : Al-Inshiqaq 84:9.</strong> Dans {ar("وَيَنقَلِبُ")}, le noun est caché devant le ق, lettre emphatique : la ghunnah est plus pleine et plus grave.',
   f'<strong>Ikhfa ou izhar : Quraysh 106:4.</strong> {ar(Q["106:4"])}. {ar("مِّن جُوعࣲ")} est un ikhfa (devant ج), mais {ar("مِّنۡ خَوۡفِۭ")} est un izhar : خ est une lettre de la gorge, le noun reste clair.',
   '<strong>Les erreurs fréquentes.</strong> Prononcer un noun net, langue contre les gencives, passer sans nasaliser, ou transformer le son en « ng » ou en « m ». Cacher n’est pas supprimer : la ghunnah reste, seul le contact du noun disparaît.'],
  practice=f'<strong>Entraînez-vous :</strong> dites {ar("أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ")} lentement en tenant la nasalisation deux temps, puis récitez la sourate Al-Falaq et repérez chaque noun caché. L’application QariAI vous signale un noun trop clair ou une ghunnah manquante.',
  h_more='Pour aller plus loin',
  more='Pour les autres règles, lisez <a href="/fr/types-de-tajwid" style="color:var(--emerald)">Les types de tajwid</a> et le guide en anglais <a href="/learn/ikhfa-explained" style="color:var(--emerald)">Ikhfa in Tajweed</a>.',
  related='📚 À lire aussi',
  links=[('/fr/watch/qalqalah-tajwid', 'Leçon vidéo : la Qalqalah'), ('/fr/types-de-tajwid', 'Types de tajwid'), ('/fr/erreurs-de-tajwid', 'Erreurs de tajwid'),
         ('/fr/tajwid-pour-debutants', 'Tajwid pour débutants')],
  cta_h='Pratiquez l’Ikhfa avec une correction instantanée', cta_p='Récitez la sourate Al-Falaq dans QariAI : l’appli vous dit si le noun est trop clair ou si la ghunnah manque.', cta_btn='Télécharger QariAI gratuitement'),
 'ms': dict(
  title='Ikhfa’ Haqiqi dalam Tajwid (Video): Nun Yang Disembunyikan, Contoh Juz Amma | QariAI',
  desc='Video 2 minit tentang Ikhfa’: 15 huruf, cara menyembunyikan nun dengan dengung 2 harakat, contoh dari Juz Amma dan kesilapan paling biasa.',
  og='Ikhfa’ dalam Tajwid: Pelajaran Video', tag='▶ Pelajaran Video', h1='Ikhfa’ dalam Tajwid<br><em>Nun Yang Disembunyikan</em>',
  meta='2 min · teks skrin dalam bahasa Inggeris, contoh dalam bahasa Arab', crumb='Video Ikhfa’', crumb2=('Jenis-jenis Tajwid', '/ms/jenis-jenis-tajwid'),
  lead=f'Ikhfa’ ({ar("إِخۡفَاء")}) bermaksud menyembunyikan. Apabila nun sakinah atau tanwin bertemu salah satu daripada 15 huruf, nun tidak disebut dengan jelas: lidah tidak menyentuh makhraj nun dan dengung (ghunnah) ditahan kira-kira dua harakat. Pelajaran ini menunjukkan huruf-hurufnya, lima contoh dari Juz Amma dan kesilapan yang perlu dielakkan.',
  h_cov='Kandungan video',
  chapters=[('Bab 1', 'Pembukaan: ke mana perginya nun dalam ' + ar('أَنتُمۡ') + '?'),
            ('Bab 2', 'Hukum, 15 huruf dan cara sebutan: sediakan lidah untuk huruf seterusnya, dengung 2 harakat, tebalkan sebelum huruf isti’la'),
            ('Bab 3', 'Contoh dari Juz Amma: Al-Kafirun 109:3, Al-Falaq 113:3, Al-Ghashiyah 88:12, Al-Insyiqaq 84:9 dan Quraisy 106:4'),
            ('Bab 4', 'Kesilapan biasa: nun terlalu jelas, tiada dengung, atau bunyi “ng” atau “m”'),
            ('Latihan', 'Latih ' + ar('أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ')),
            ('Rumusan', 'Hukum dalam satu baris')],
  h_sum='Ringkasan pelajaran',
  summary=[
   f'<strong>Huruf-hurufnya.</strong> Ikhfa’ berlaku sebelum 15 huruf: {IKHFA15}, iaitu semua huruf yang bukan izhar, idgham atau iqlab. Sebelum huruf isti’la {HEAVY} dengungnya tebal; sebelum huruf lain ia nipis.',
   f'<strong>Dalam satu kalimah: Al-Kafirun 109:3.</strong> {ar(Q["109:3"])}. Dalam {ar("أَنتُمۡ")} nun bertemu ت, maka ia disembunyikan: a(n)-tum, bukan an-tum yang jelas. Mushaf menulis nun ini tanpa tanda sukun sebagai petunjuk.',
   f'<strong>Antara dua kalimah: Al-Falaq 113:3.</strong> {ar(Q["113:3"])}. Nun pada {ar("مِن")} disembunyikan sebelum ش pada {ar("شَرِّ")}.',
   f'<strong>Tanwin: Al-Ghashiyah 88:12.</strong> {ar(Q["88:12"])}. Bunyi “n” tanwin pada {ar("عَيۡنࣱ")} bertemu ج, jadi ia juga disembunyikan.',
   f'<strong>Huruf tebal: Al-Insyiqaq 84:9.</strong> Dalam {ar("وَيَنقَلِبُ")} nun disembunyikan sebelum ق, huruf isti’la, jadi dengungnya lebih tebal.',
   f'<strong>Ikhfa’ atau izhar: Quraisy 106:4.</strong> {ar(Q["106:4"])}. {ar("مِّن جُوعࣲ")} ialah ikhfa’ (sebelum ج), tetapi {ar("مِّنۡ خَوۡفِۭ")} ialah izhar kerana خ huruf halqi, jadi nun dibaca jelas.',
   '<strong>Kesilapan biasa.</strong> Menyebut nun dengan jelas sehingga lidah menyentuh gusi, melepasinya tanpa dengung, atau menukarnya menjadi bunyi “ng” atau “m”. Menyembunyikan bukan membuang: dengung kekal, hanya sentuhan lidah pada nun yang hilang.'],
  practice=f'<strong>Latih sekarang:</strong> sebut {ar("أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ")} perlahan-lahan dengan dengung dua harakat, kemudian baca Surah Al-Falaq dan cari setiap nun yang disembunyikan. Aplikasi QariAI memberitahu jika nun terlalu jelas atau dengung tiada.',
  h_more='Bacaan lanjut',
  more='Untuk hukum tajwid yang lain, baca <a href="/ms/jenis-jenis-tajwid" style="color:var(--emerald)">Jenis-jenis Tajwid</a> dan panduan bahasa Inggeris <a href="/learn/ikhfa-explained" style="color:var(--emerald)">Ikhfa in Tajweed</a>.',
  related='📚 Berkaitan',
  links=[('/ms/watch/qalqalah-tajwid', 'Video Qalqalah'), ('/ms/jenis-jenis-tajwid', 'Jenis-jenis Tajwid'), ('/ms/kesilapan-tajwid', 'Kesilapan Tajwid'),
         ('/ms/tajwid-untuk-pemula', 'Tajwid untuk Pemula')],
  cta_h='Latih Ikhfa’ dengan Maklum Balas Segera', cta_p='Baca Surah Al-Falaq ke dalam QariAI dan ia memberitahu jika nun terlalu jelas atau dengung tiada.', cta_btn='Muat Turun QariAI Percuma'),
 'tr': dict(
  title='Tecvidde İhfa (Video Ders): Gizlenen Nun, Amme Cüzünden Örnekler | QariAI',
  desc='2 dakikalık İhfa video dersi: 15 harf, nunu 2 hareke miktarı gunne ile gizlemek, Amme cüzünden örnekler ve en yaygın hatalar.',
  og='Tecvidde İhfa: Video Ders', tag='▶ Video Ders', h1='Tecvidde İhfa<br><em>Gizlenen Nun</em>',
  meta='2 dk · ekranda İngilizce metin, Arapça örnekler', crumb='İhfa Video Dersi', crumb2=('Yeni Başlayanlar İçin Tecvid', '/tr/yeni-baslayanlar-icin-tecvid'),
  lead=f'İhfa ({ar("إِخۡفَاء")}) gizlemek demektir. Sakin nun veya tenvin 15 harften birinden önce gelince nun açıkça okunmaz: dil nunun mahrecine dokunmaz ve yaklaşık iki hareke süren bir gunne (genizden ses) yapılır. Bu ders harfleri, Amme cüzünden beş örneği ve kaçınılması gereken hataları gösterir.',
  h_cov='Videoda neler var',
  chapters=[('Bölüm 1', 'Giriş: ' + ar('أَنتُمۡ') + ' kelimesinde nun nereye gider?'),
            ('Bölüm 2', 'Kural, 15 harf ve okunuş: dili sonraki harfe hazırla, 2 hareke gunne yap, kalın harflerden önce kalınlaştır'),
            ('Bölüm 3', 'Amme cüzünden örnekler: Kâfirûn 109:3, Felak 113:3, Gâşiye 88:12, İnşikâk 84:9 ve Kureyş 106:4'),
            ('Bölüm 4', 'Yaygın hatalar: nunu açık okumak, gunneyi atlamak veya “ng” ya da “m” sesine çevirmek'),
            ('Alıştırma', ar('أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ') + ' çalışın'),
            ('Özet', 'Tek satırda kural')],
  h_sum='Ders özeti',
  summary=[
   f'<strong>Harfler.</strong> İhfa 15 harften önce olur: {IKHFA15}. Bunlar izhar, idgam ve iklab dışında kalan harflerdir. Kalın harfler {HEAVY} önünde gunne dolgun, diğerlerinde ince okunur.',
   f'<strong>Tek kelimede: Kâfirûn 109:3.</strong> {ar(Q["109:3"])}. {ar("أَنتُمۡ")} kelimesinde nun ت’den önce gelir ve gizlenir: “en-tum” gibi açık değil. Mushaf bu nunu işaret olarak cezmsiz yazar.',
   f'<strong>İki kelime arasında: Felak 113:3.</strong> {ar(Q["113:3"])}. {ar("مِن")} kelimesinin nunu {ar("شَرِّ")} kelimesindeki ش’den önce gizlenir.',
   f'<strong>Tenvin: Gâşiye 88:12.</strong> {ar(Q["88:12"])}. {ar("عَيۡنࣱ")} kelimesindeki tenvinin “n” sesi ج ile karşılaşır ve gizlenir.',
   f'<strong>Kalın harf: İnşikâk 84:9.</strong> {ar("وَيَنقَلِبُ")} kelimesinde nun kalın bir harf olan ق’dan önce gizlenir, bu yüzden gunne daha dolgundur.',
   f'<strong>İhfa mı izhar mı: Kureyş 106:4.</strong> {ar(Q["106:4"])}. {ar("مِّن جُوعࣲ")} ihfadır (ج’den önce), ama {ar("مِّنۡ خَوۡفِۭ")} izhardır: خ boğaz harfidir, nun açık okunur.',
   '<strong>Yaygın hatalar.</strong> Dili damağa değdirip nunu açık okumak, gunnesiz geçmek ya da sesi “ng” veya “m”ye çevirmek. Gizlemek silmek değildir: gunne kalır, sadece nunun dil teması kalkar.'],
  practice=f'<strong>Şimdi çalışın:</strong> {ar("أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ")} hecelerini gunneyi iki hareke tutarak yavaşça okuyun, sonra Felak suresini okuyup gizlenen her nunu bulun. QariAI uygulaması nun fazla açıksa ya da gunne eksikse söyler.',
  h_more='Daha fazlası',
  more='Diğer kurallar için <a href="/tr/yeni-baslayanlar-icin-tecvid" style="color:var(--emerald)">Yeni Başlayanlar İçin Tecvid</a> ve İngilizce rehber <a href="/learn/ikhfa-explained" style="color:var(--emerald)">Ikhfa in Tajweed</a> yazılarını okuyun.',
  related='📚 İlgili',
  links=[('/tr/watch/kalkale-tecvid', 'Kalkale video dersi'), ('/tr/kalkale-nedir', 'Kalkale nedir?'), ('/tr/yeni-baslayanlar-icin-tecvid', 'Yeni Başlayanlar İçin Tecvid'),
         ('/tr/academy', 'QariAI Akademi')],
  cta_h='İhfayı Anında Geri Bildirimle Çalışın', cta_p='Felak suresini QariAI’ye okuyun; nun fazla açıksa ya da gunne eksikse size söylesin.', cta_btn='QariAI’yi Ücretsiz İndirin'),
 'ur': dict(
  title='تجوید میں اخفاء (ویڈیو سبق): چھپا ہوا نون، پارہ عم کی مثالیں | QariAI',
  desc='اخفاء کا 2 منٹ کا ویڈیو سبق: 15 حروف، نون کو دو حرکت غنہ کے ساتھ چھپانا، پارہ عم سے مثالیں اور سب سے عام غلطیاں۔',
  og='تجوید میں اخفاء: ویڈیو سبق', tag='▶ ویڈیو سبق', h1='تجوید میں اخفاء<br><em>چھپا ہوا نون</em>',
  meta='2 منٹ · اسکرین پر انگریزی متن، عربی مثالیں', crumb='اخفاء ویڈیو سبق', crumb2=('مبتدی کے لیے تجوید', '/ur/mubtadi-ke-liye-tajweed'),
  lead='اخفاء کا مطلب ہے چھپانا۔ جب نون ساکن یا تنوین کے بعد 15 حروف میں سے کوئی حرف آئے تو نون صاف نہیں پڑھا جاتا: زبان نون کے مخرج کو نہیں چھوتی اور تقریباً دو حرکت کے برابر غنہ (ناک کی آواز) کیا جاتا ہے۔ یہ سبق حروف، پارہ عم سے پانچ مثالیں اور بچنے والی غلطیاں دکھاتا ہے۔',
  h_cov='ویڈیو میں کیا ہے',
  chapters=[('حصہ 1', 'آغاز: ' + ar('أَنتُمۡ') + ' میں نون کہاں جاتا ہے؟'),
            ('حصہ 2', 'قاعدہ، 15 حروف اور ادائیگی: زبان کو اگلے حرف کے لیے تیار کریں، دو حرکت غنہ، اور موٹے حروف سے پہلے پُر غنہ'),
            ('حصہ 3', 'پارہ عم سے مثالیں: الکافرون 109:3، الفلق 113:3، الغاشیہ 88:12، الانشقاق 84:9 اور قریش 106:4'),
            ('حصہ 4', 'عام غلطیاں: نون کو ظاہر کرنا، غنہ چھوڑ دینا، یا «نگ» یا «م» کی آواز'),
            ('مشق', ar('أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ') + ' کی مشق'),
            ('خلاصہ', 'ایک سطر میں قاعدہ')],
  h_sum='سبق کا خلاصہ',
  summary=[
   f'<strong>حروف۔</strong> اخفاء 15 حروف سے پہلے ہوتا ہے: {IKHFA15}۔ یہ وہ تمام حروف ہیں جو اظہار، ادغام یا اقلاب میں نہیں آتے۔ موٹے حروف {HEAVY} سے پہلے غنہ پُر ہوتا ہے، باقی سے پہلے باریک۔',
   f'<strong>ایک لفظ میں: الکافرون 109:3۔</strong> {ar(Q["109:3"])}۔ {ar("أَنتُمۡ")} میں نون کے بعد ت ہے، اس لیے نون چھپتا ہے۔ مصحف میں اس نون پر سکون کی علامت نہیں لکھی جاتی، یہی اشارہ ہے۔',
   f'<strong>دو لفظوں میں: الفلق 113:3۔</strong> {ar(Q["113:3"])}۔ {ar("مِن")} کا نون {ar("شَرِّ")} کے ش سے پہلے چھپتا ہے۔',
   f'<strong>تنوین: الغاشیہ 88:12۔</strong> {ar(Q["88:12"])}۔ {ar("عَيۡنࣱ")} کی تنوین کا «ن» ج سے ملتا ہے، اس لیے وہ بھی چھپتا ہے۔',
   f'<strong>موٹا حرف: الانشقاق 84:9۔</strong> {ar("وَيَنقَلِبُ")} میں نون ق سے پہلے چھپتا ہے، جو موٹا حرف ہے، اس لیے غنہ زیادہ پُر ہوتا ہے۔',
   f'<strong>اخفاء یا اظہار: قریش 106:4۔</strong> {ar(Q["106:4"])}۔ {ar("مِّن جُوعࣲ")} میں اخفاء ہے (ج سے پہلے)، لیکن {ar("مِّنۡ خَوۡفِۭ")} میں اظہار ہے: خ حلقی حرف ہے، اس لیے نون صاف پڑھا جاتا ہے۔',
   '<strong>عام غلطیاں۔</strong> زبان مسوڑھے سے لگا کر نون صاف پڑھنا، غنہ کے بغیر گزر جانا، یا آواز کو «نگ» یا «م» بنا دینا۔ چھپانا حذف کرنا نہیں: غنہ باقی رہتا ہے، صرف نون کا زبان سے لگنا ختم ہوتا ہے۔'],
  practice=f'<strong>ابھی مشق کریں:</strong> {ar("أَنتَ، أَنسَ، أَنكَ، أَنقَ، أَنطَ")} دو حرکت غنہ کے ساتھ آہستہ پڑھیں، پھر سورۃ الفلق پڑھ کر ہر چھپا ہوا نون تلاش کریں۔ QariAI ایپ بتاتی ہے کہ نون زیادہ صاف ہے یا غنہ کم ہے۔',
  h_more='مزید پڑھیں',
  more='دوسرے قواعد کے لیے <a href="/ur/mubtadi-ke-liye-tajweed" style="color:var(--emerald)">مبتدی کے لیے تجوید</a> اور انگریزی مضمون <a href="/learn/ikhfa-explained" style="color:var(--emerald)">Ikhfa in Tajweed</a> پڑھیں۔',
  related='📚 متعلقہ',
  links=[('/ur/watch/qalqalah-tajweed', 'قلقلہ ویڈیو سبق'), ('/ur/qalqalah-kya-hai', 'قلقلہ کیا ہے؟'), ('/ur/mubtadi-ke-liye-tajweed', 'مبتدی کے لیے تجوید'),
         ('/ur/academy', 'QariAI اکیڈمی')],
  cta_h='فوری رہنمائی کے ساتھ اخفاء کی مشق کریں', cta_p='سورۃ الفلق QariAI میں پڑھیں، ایپ بتائے گی کہ نون زیادہ صاف ہے یا غنہ کم ہے۔', cta_btn='QariAI مفت ڈاؤن لوڈ کریں'),
}
for l, d in IA.items():
    T['ikhfa', l] = d

YT_NAME = {
 'qalqalah': 'Qalqalah in Tajweed Explained | Examples from Surah Al-Ikhlas & Juz Amma',
 'ikhfa': 'Ikhfa in Tajweed Explained | The Hidden Noon with Examples from Juz Amma',
}
ORDER = ['en', 'ar', 'fr', 'ms', 'tr', 'ur']

def esc(s):
    return s.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;').replace('>', '&gt;')

def strip(s):
    return re.sub(r'<[^>]+>', '', s)

def page(lesson, l):
    L, t = LESSONS[lesson], T[lesson, l]
    url = SITE + L['paths'][l]
    yt = L['yt']
    rtl = l in ('ar', 'ur')
    alts = '\n'.join(f'<link rel="alternate" hreflang="{x}" href="{SITE}{L["paths"][x]}">' for x in ORDER)
    alts += f'\n<link rel="alternate" hreflang="x-default" href="{SITE}{L["paths"]["en"]}">'
    ld = {"@context": "https://schema.org", "@type": "VideoObject", "name": strip(t['og']) if l != 'en' else t['name'],
          "description": t['desc'], "thumbnailUrl": [SITE + L['jpg'], f'https://i.ytimg.com/vi/{yt}/maxresdefault.jpg'],
          "contentUrl": SITE + L['mp4'], "uploadDate": L['upload'], "duration": L['dur'],
          "embedUrl": f'https://www.youtube.com/embed/{yt}', "inLanguage": l,
          "publisher": {"@type": "Organization", "name": "QariAI", "logo": {"@type": "ImageObject", "url": SITE + "/logo.png"}},
          "mainEntityOfPage": url}
    home = SITE + ('/' if l == 'en' else f'/{l}')
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "QariAI", "item": home},
        {"@type": "ListItem", "position": 2, "name": t['crumb2'][0], "item": SITE + t['crumb2'][1]},
        {"@type": "ListItem", "position": 3, "name": t['crumb'], "item": url}]}
    css = CSS + (RTL_CSS[l] if rtl else '')
    if rtl:
        css += '.chapters li{gap:14px}\n'
    fonts = FONTS.get(l, DEFAULT_FONTS)
    nav = NAV[l]
    foot = FOOT[l]
    if l != 'en':
        foot = foot.replace('https://qariai.app/learn/what-is-qalqalah', L['paths']['en'])
    chapters = '\n'.join(f'    <li><span class="num">{n}</span><span>{x}</span></li>' for n, x in t['chapters'])
    summary = '\n'.join(f'  <p>{p}</p>' for p in t['summary'])
    links = '\n'.join(f'      <li><a href="{h}">→ {x}</a></li>' for h, x in t['links'])
    langs = ' · '.join(f'<a href="{L["paths"][x]}" style="color:var(--emerald)"{" hreflang=" + chr(34) + x + chr(34)}>{LN[x]}</a>' for x in ORDER if x != l)
    dirattr = ' dir="rtl"' if rtl else ''
    return f'''<!DOCTYPE html>
<html lang="{l}"{dirattr}>
<head>
{GA}

<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
{ICONS}<title>{esc(t['title'])}</title>
<link rel="canonical" href="{url}">
{alts}
<meta name="description" content="{esc(t['desc'])}">
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=2)}
</script>
<script type="application/ld+json">
{json.dumps(crumbs, ensure_ascii=False)}
</script>
<meta property="og:title" content="{esc(t['og'])}">
<meta property="og:description" content="{esc(t['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:type" content="video.other">
<meta property="og:locale" content="{OGL[l]}">
<meta property="og:image" content="{SITE}{L['jpg']}">
<meta property="og:video" content="https://www.youtube.com/embed/{yt}">
<meta property="og:site_name" content="QariAI">
<meta name="twitter:card" content="player">
<meta name="twitter:title" content="{esc(t['og'])}">
<meta name="twitter:description" content="{esc(t['desc'])}">
<meta name="twitter:player" content="https://www.youtube.com/embed/{yt}">
<meta name="twitter:image" content="{SITE}{L['jpg']}">
<meta name="twitter:player:width" content="1280"><meta name="twitter:player:height" content="720">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?{fonts}&display=swap" rel="stylesheet">
<style>{css}</style>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
{nav}
<main class="page-wrap">
  <div class="fade">
    <div class="hero-tag">{t['tag']}</div>
    <h1>{t['h1']}</h1>
  </div>

  <div class="video-wrap">
    <iframe src="https://www.youtube-nocookie.com/embed/{yt}?rel=0&amp;hl={l}&amp;cc_lang_pref={l}" title="{esc(strip(t['og']))}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
  </div>
  <p class="video-meta">{t['meta']} · <a href="https://www.youtube.com/@QariAIapp" style="color:var(--emerald)">QariAI YouTube</a></p>

  <p class="lead">{t['lead']}</p>

  <h2>{t['h_cov']}</h2>
  <ul class="chapters">
{chapters}
  </ul>

  <h2>{t['h_sum']}</h2>
{summary}
  <div class="highlight-box"><p>{t['practice']}</p></div>

  <h2>{t['h_more']}</h2>
  <p>{t['more']}</p>

  <div class="internal-links">
    <h4>{t['related']}</h4>
    <ul>
{links}
    </ul>
  </div>

  <div class="cta-box">
    <h3>{t['cta_h']}</h3>
    <p>{t['cta_p']}</p>
    <a class="cta-primary" href="https://play.google.com/store/apps/details?id=app.qari.ai&referrer=utm_source%3D{L['utm']}%26utm_content%3D{l}" target="_blank" rel="noopener">{t['cta_btn']}</a>
  </div>
  <p class="video-meta" style="margin:28px 0 0">🌐 {langs}</p>
</main>
{foot}
</body>
</html>
'''

LN = {'en': 'English', 'ar': 'العربية', 'fr': 'Français', 'ms': 'Bahasa Melayu', 'tr': 'Türkçe', 'ur': 'اردو'}
OGL = {'en': 'en_US', 'ar': 'ar_AR', 'fr': 'fr_FR', 'ms': 'ms_MY', 'tr': 'tr_TR', 'ur': 'ur_PK'}

if __name__ == '__main__':
    out = []
    for lesson in LESSONS:
        for l in ORDER:
            if lesson == 'qalqalah' and l == 'en':
                continue
            path = LESSONS[lesson]['paths'][l]
            f = FILES[path]
            open(f'{ROOT}/{f}', 'w', encoding='utf-8').write(page(lesson, l))
            out.append((path, f))
    
    print('\n'.join(f'{p} -> {f}' for p, f in out))
