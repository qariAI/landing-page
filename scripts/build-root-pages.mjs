// Regenerates the Arabic Roots pages from data/arabic-roots.json (no network, no other repo needed):
//   node scripts/build-root-pages.mjs
// Writes arabic-roots/root/<slug>.html (139) and arabic-roots/roots.html (A-Z index), then keeps vercel.json rewrites, sitemap.xml and
// llms.txt in step (idempotent: only its own entries are replaced). Slugs come from the transliteration and must never change once
// live, so do not edit the slug rule. Pages hold facts only (root, words, patterns, meanings, counts, ayah references linked to
// quran.com): no Quran text. data/arabic-roots.json is a snapshot of the Arabic Roots catalog (139 roots, derived in part from the
// Quranic Arabic Corpus); refresh it when the catalog changes.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://qariai.app';
const TODAY = new Date().toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const data = JSON.parse(readFileSync(join(ROOT, 'data', 'arabic-roots.json'), 'utf8'));

// ---- slugs (unchanged since launch) ----
const fold = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ʾ/g, 'a').replace(/ʿ/g, 'e').replace(/ḍ/g, 'd').replace(/ṭ/g, 't').replace(/ẓ/g, 'z').replace(/[^a-z-]/gi, '').toLowerCase();
const used = new Set();
const roots = data.map((r) => {
  let slug = fold(r.translit) || 'root';
  if (used.has(slug)) slug += '-' + r.rank;
  used.add(slug);
  const words = r.derivations.slice().sort((a, b) => (b.quranCount ?? 0) - (a.quranCount ?? 0));
  return { ...r, slug, letters: r.radicals.join(' '), compact: r.radicals.join(''), words };
});
const byRank = roots.slice().sort((a, b) => a.rank - b.rank);

// ---- corpus facts (data/arabic-roots-corpus.json, built by scripts/build-root-corpus-stats.py) ----
const corpus = JSON.parse(readFileSync(join(ROOT, 'data', 'arabic-roots-corpus.json'), 'utf8'));
const SURAHS = ['Al-Fatihah','Al-Baqarah','Al Imran','An-Nisa','Al-Maidah','Al-Anam','Al-Araf','Al-Anfal','At-Tawbah','Yunus','Hud','Yusuf','Ar-Rad','Ibrahim','Al-Hijr','An-Nahl','Al-Isra','Al-Kahf','Maryam','Ta-Ha','Al-Anbiya','Al-Hajj','Al-Muminun','An-Nur','Al-Furqan','Ash-Shuara','An-Naml','Al-Qasas','Al-Ankabut','Ar-Rum','Luqman','As-Sajdah','Al-Ahzab','Saba','Fatir','Ya-Sin','As-Saffat','Sad','Az-Zumar','Ghafir','Fussilat','Ash-Shura','Az-Zukhruf','Ad-Dukhan','Al-Jathiyah','Al-Ahqaf','Muhammad','Al-Fath','Al-Hujurat','Qaf','Adh-Dhariyat','At-Tur','An-Najm','Al-Qamar','Ar-Rahman','Al-Waqiah','Al-Hadid','Al-Mujadilah','Al-Hashr','Al-Mumtahanah','As-Saff','Al-Jumuah','Al-Munafiqun','At-Taghabun','At-Talaq','At-Tahrim','Al-Mulk','Al-Qalam','Al-Haqqah','Al-Maarij','Nuh','Al-Jinn','Al-Muzzammil','Al-Muddaththir','Al-Qiyamah','Al-Insan','Al-Mursalat','An-Naba','An-Naziat','Abasa','At-Takwir','Al-Infitar','Al-Mutaffifin','Al-Inshiqaq','Al-Buruj','At-Tariq','Al-Ala','Al-Ghashiyah','Al-Fajr','Al-Balad','Ash-Shams','Al-Layl','Ad-Duha','Ash-Sharh','At-Tin','Al-Alaq','Al-Qadr','Al-Bayyinah','Az-Zalzalah','Al-Adiyat','Al-Qariah','At-Takathur','Al-Asr','Al-Humazah','Al-Fil','Quraysh','Al-Maun','Al-Kawthar','Al-Kafirun','An-Nasr','Al-Masad','Al-Ikhlas','Al-Falaq','An-Nas'];
// Medinan surahs as classified by Tanzil (tanzil.net); all others Meccan.
const MEDINAN = new Set([2,3,4,5,8,9,13,22,24,33,47,48,49,55,57,58,59,60,61,62,63,64,65,66,76,98,99,110]);
const surahName = (n) => `${n}. ${SURAHS[n - 1]}`;
const pct = (a, b) => Math.round((100 * a) / b);
const FORM_MEANING = {
  1: 'the basic meaning of the root',
  2: 'usually intensive or causative: doing it a lot, or making someone do or be it',
  3: 'doing it with or towards someone else',
  4: 'usually causative: making something happen or bringing it about',
  5: 'the reflexive of form II: taking it on oneself, often step by step',
  6: 'doing it mutually, to each other',
  7: 'something happening to the subject itself; close to a passive',
  8: 'a reflexive form: doing it for or to oneself, or making an effort at it',
  9: 'colours and physical traits',
  10: 'seeking or asking for it, or considering something to be so',
  11: 'colours and physical traits (a rare, stronger form IX)',
};
const FORM_WAZN = { 1: 'فَعَلَ', 2: 'فَعَّلَ', 3: 'فَاعَلَ', 4: 'أَفْعَلَ', 5: 'تَفَعَّلَ', 6: 'تَفَاعَلَ', 7: 'اِنْفَعَلَ', 8: 'اِفْتَعَلَ', 9: 'اِفْعَلَّ', 10: 'اِسْتَفْعَلَ', 11: 'اِفْعَالَّ' };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
// What a noun or adjective pattern does to a root (only patterns other than verb forms).
const PATTERN_MEANING = {
  'p:faail': 'the active participle: the one who does it',
  'p:mafool': 'the passive participle: the one it is done to',
  'p:mufil': 'the active participle of form IV: the one who brings it about',
  'p:mufail': 'the active participle of form II: the one who does it intensively or causes it',
  'p:mufal': 'the passive participle of a derived form: the one made so',
  'p:mustafil': 'the active participle of form X',
  'p:faeel': 'a lasting quality, or a noun of someone who has it',
  'p:faaal': 'intensive: doing it constantly or abundantly',
  'p:faool': 'intensive quality, or a verbal noun or broken plural',
  'p:afal': 'comparative and superlative: more or most',
  'p:afaal': 'a broken plural',
  'p:tafeel': 'the verbal noun of form II',
  'p:ifaal': 'the verbal noun of form IV',
  'p:istifaal': 'the verbal noun of form X',
  'p:mafal': 'a noun of place or time: where or when it happens',
  'p:mafala': 'a noun of place or an abstract noun',
  'p:mifaal': 'a noun of instrument: the tool for it',
  'p:mifaala': 'a noun of instrument: the tool for it',
  'p:fala': 'a single act or a noun of the thing',
  'p:fiaal': 'a verbal noun, a noun, or a broken plural',
  'p:fiaala': 'a verbal noun, often of a craft, role or state',
  'p:faalan': 'a noun of fullness or intense state (fuʿlān / faʿlān)',
};
// Letter facts for reading the root aloud (makhraj and traits used in tajweed).
const L = (name, makhraj, ...traits) => ({ name, makhraj, traits });
const LETTERS = {
  'أ': L('hamza', 'the deepest part of the throat', 'throat'), 'ء': L('hamza', 'the deepest part of the throat', 'throat'), 'ا': L('alif', 'the open mouth and throat (as a long vowel)'),
  'ب': L('bāʾ', 'the two lips', 'qalqalah'), 'ت': L('tāʾ', 'the tip of the tongue against the roots of the upper front teeth', 'sun'),
  'ث': L('thāʾ', 'the tip of the tongue at the edge of the upper front teeth', 'sun'), 'ج': L('jīm', 'the middle of the tongue against the palate', 'qalqalah'),
  'ح': L('ḥāʾ', 'the middle of the throat', 'throat'), 'خ': L('khāʾ', 'the top of the throat', 'throat', 'heavy'),
  'د': L('dāl', 'the tip of the tongue against the roots of the upper front teeth', 'qalqalah', 'sun'), 'ذ': L('dhāl', 'the tip of the tongue at the edge of the upper front teeth', 'sun'),
  'ر': L('rāʾ', 'the tip of the tongue, a little behind the lām', 'ra', 'sun', 'idgham'), 'ز': L('zāy', 'the tip of the tongue near the lower front teeth', 'whistle', 'sun'),
  'س': L('sīn', 'the tip of the tongue near the lower front teeth', 'whistle', 'sun'), 'ش': L('shīn', 'the middle of the tongue against the palate', 'sun'),
  'ص': L('ṣād', 'the tip of the tongue near the lower front teeth', 'whistle', 'heavy', 'sun'), 'ض': L('ḍād', 'the side of the tongue against the upper molars', 'heavy', 'sun'),
  'ط': L('ṭāʾ', 'the tip of the tongue against the roots of the upper front teeth', 'heavy', 'qalqalah', 'sun'), 'ظ': L('ẓāʾ', 'the tip of the tongue at the edge of the upper front teeth', 'heavy', 'sun'),
  'ع': L('ʿayn', 'the middle of the throat', 'throat', 'ayn'), 'غ': L('ghayn', 'the top of the throat', 'throat', 'heavy'),
  'ف': L('fāʾ', 'the lower lip against the upper front teeth'), 'ق': L('qāf', 'the back of the tongue against the soft palate', 'heavy', 'qalqalah'),
  'ك': L('kāf', 'the back of the tongue, a little forward of the qāf'), 'ل': L('lām', 'the edge of the tongue against the gums', 'sun', 'idgham'),
  'م': L('mīm', 'the two lips', 'nasal', 'idgham'), 'ن': L('nūn', 'the tip of the tongue against the gums', 'nasal', 'sun', 'idgham'),
  'ه': L('hāʾ', 'the deepest part of the throat', 'throat'), 'و': L('wāw', 'the rounded lips', 'idgham', 'madd'), 'ي': L('yāʾ', 'the middle of the tongue against the palate', 'idgham', 'madd'),
};
const TRAIT = {
  throat: 'a throat letter, so a nūn sākinah or tanwīn before it is read clearly (<a href="/learn/izhar-explained">iẓhār</a>)',
  qalqalah: 'a <a href="/learn/qalqalah-explained">qalqalah letter</a>: with a sukūn it gets a slight echo',
  heavy: 'a heavy (tafkhīm) letter, read with a full, deep mouth',
  sun: 'a <a href="/learn/sun-and-moon-letters">sun letter</a>: after <span lang="ar" dir="rtl">ال</span> the lām is silent and this letter is doubled',
  whistle: 'a whistling (ṣafīr) letter',
  nasal: 'carries a <a href="/learn/ghunnah-explained">ghunnah</a> when doubled',
  ra: 'read heavy or light depending on its vowel',
  idgham: 'one of the six <a href="/learn/idgham-explained">idghām</a> letters (yarmalūn): a nūn sākinah or tanwīn before it merges into it',
  madd: 'a <a href="/learn/madd-explained">madd</a> letter: sākin after a matching vowel, it becomes a long vowel held for at least 2 counts',
  ayn: 'one of the hardest sounds for learners (<a href="/learn/pronounce-ayn">how to pronounce ʿayn</a>)',
};
// Root type from its letters: tells the learner why some forms look irregular.
const rootType = (rad) => {
  const [a, b, c] = rad; const weak = (x) => x === 'و' || x === 'ي'; const hz = (x) => 'أءإآ'.includes(x);
  if (rad.length !== 3) return null;
  if (b === c) return ['doubled (muḍāʿaf)', `the second and third letters are the same, so they often merge into one doubled letter (${a}${b}ّ)`];
  if (weak(b)) return ['hollow (ajwaf)', `the middle letter is ${b === 'و' ? 'wāw' : 'yāʾ'}, which often turns into a long ā in the past tense (as in qāla from q-w-l), so the root can be hard to spot`];
  if (weak(c)) return ['defective (nāqiṣ)', `the last letter is ${c === 'و' ? 'wāw' : 'yāʾ'}, which often becomes a long vowel or drops off at the end of the word`];
  if (weak(a)) return ['assimilated (mithāl)', `the first letter is ${a === 'و' ? 'wāw' : 'yāʾ'}, which often drops in the present tense (as in yaʿidu from w-ʿ-d)`];
  if (hz(a) || hz(b) || hz(c)) return ['hamzated (mahmūz)', 'it contains a hamza, which can sit on an alif, wāw or yāʾ, or stand alone, depending on the vowels around it'];
  return ['sound (sālim)', 'all three letters are strong, so they stay visible in every form'];
};
const ids = Object.fromEntries(data.map((r) => [r.id, r]));
const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const quranUrl = (ref) => `https://quran.com/${ref.replace(':', '/')}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const andList = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const clip = (s, max) => (s.length <= max ? s : s.slice(0, max - 1).replace(/[\s,;:.]+\S*$/, '') + '…');

// "covering, disbelief, ingratitude" -> "covering, disbelief" ; keeps titles short enough to show in full on Google
const shortCore = (core, room) => { const parts = core.split(/[;,]\s*/); let out = parts[0]; for (const p of parts.slice(1)) { if ((out + ', ' + p).length > room) break; out += ', ' + p; } return out; };

const CSS = `.sr{position:absolute;left:-9999px}ul.plain{margin:0 0 14px 20px}ul.plain li{margin-bottom:8px;font-size:16px}*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,-apple-system,sans-serif;color:#1c1917;background:#fafaf9;line-height:1.7;-webkit-font-smoothing:antialiased}nav{padding:14px 0;border-bottom:1px solid rgba(0,0,0,.04);background:#fff;position:sticky;top:0;z-index:50}.nav-inner{max-width:800px;margin:0 auto;padding:0 24px;display:flex;align-items:center;justify-content:space-between}.nav-brand img{width:76px;height:76px;object-fit:contain;mix-blend-mode:multiply}.nav-cta,.btn{background:#059669;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;display:inline-block}.nav-cta:hover,.btn:hover{background:#047857}.article{max-width:800px;margin:0 auto;padding:40px 24px 80px}.crumbs{font-size:13px;color:#78716c;margin-bottom:18px}.crumbs a{color:#047857}.eyebrow{font-size:13px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px}h1{font-size:34px;font-weight:800;line-height:1.2;margin-bottom:14px;letter-spacing:-.02em}h2{font-size:23px;font-weight:800;margin:40px 0 14px}h3{font-size:17px;font-weight:700;margin:20px 0 6px}p{margin-bottom:14px;font-size:16.5px;color:#292524}.lead{font-size:18px;color:#44403c}.root-big{font-family:Amiri,serif;font-size:64px;line-height:1.2;color:#064e3b;margin:6px 0 10px}.stats{display:flex;gap:28px;list-style:none;margin:18px 0 8px;flex-wrap:wrap}.stats strong{display:block;font-size:24px;color:#047857}.stats span{font-size:13px;color:#57534e}.tw{overflow-x:auto;border:1px solid #e7e5e4;border-radius:12px;background:#fff}table{border-collapse:collapse;width:100%;font-size:15px}th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #f5f5f4;vertical-align:top}th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#78716c;background:#fafaf9}.ar{font-family:Amiri,serif;font-size:24px;direction:rtl;white-space:nowrap}.refs{list-style:none;display:flex;flex-wrap:wrap;gap:8px;margin:0}.refs a,.chips a{display:inline-block;padding:4px 12px;border:1px solid #d6d3d1;border-radius:999px;font-size:14px;color:#047857;text-decoration:none;background:#fff}.chips{display:flex;flex-wrap:wrap;gap:8px}.ex{background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:12px 16px;margin-bottom:10px}.ex .ar{display:block;font-size:22px}.cta{background:#ecfdf5;border:1px solid #a7f3d0;border-radius:14px;padding:22px;margin-top:40px}.cta p{margin-bottom:12px}a{color:#047857}.pn{display:flex;justify-content:space-between;gap:12px;margin-top:36px;font-size:15px;flex-wrap:wrap}.faq p{margin-bottom:8px}footer{max-width:800px;margin:0 auto;padding:0 24px 48px;font-size:13px;color:#78716c}footer a{color:#57534e}.az{columns:2;list-style:none;margin:0}.az li{break-inside:avoid;margin-bottom:6px;font-size:16px}#q{width:100%;padding:12px 14px;border:1px solid #d6d3d1;border-radius:10px;font-size:16px;margin:6px 0 4px;font-family:inherit}@media(max-width:600px){h1{font-size:28px}.az{columns:1}}`;

const head = ({ title, desc, path, ld }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:type" content="article">
<meta property="og:image" content="${SITE}/screenshots/og-image.png">
<meta name="twitter:image" content="${SITE}/screenshots/og-image.png">
<meta property="og:site_name" content="QariAI">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-D55KK2YBKH"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-D55KK2YBKH');</script>
<script defer src="/_vercel/insights/script.js"></script>
<link rel="icon" type="image/png" sizes="64x64" href="/favicon.png?v=2">
<link rel="apple-touch-icon" href="/favicon.png?v=2">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Amiri:wght@400;700&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="stylesheet" href="/arabic-roots/roots.css?v=2">
<link rel="stylesheet" href="/site-brand.css?v=1"/>
<link rel="stylesheet" href="/arabic-roots/roots-nav.css?v=1">
</head>
<body>
<nav class="rn" aria-label="Main"><div class="nav-inner"><a class="qa-brand" href="/" aria-label="QariAI"><img src="/qariai-logo-mark.webp" alt="" width="40" height="40"><span class="qa-brand__word">QariAI</span></a><div class="rn-links"><a href="/academy">Academy</a><a href="/quran-games">Games</a><a href="/arabic-roots">Arabic Roots</a></div><div class="rn-right"><select class="rn-lang" aria-label="Choose language" onchange="if(this.value)location.href=this.value"><option value="/arabic-roots" selected>EN</option><option value="/ar/arabic-roots">AR</option><option value="/fr/arabic-roots">FR</option><option value="/ms/arabic-roots">MS</option><option value="/tr/arabic-roots">TR</option><option value="/ur/arabic-roots">UR</option><option value="" disabled>RU — soon</option></select><a href="/arabic-roots/app" class="nav-cta">Open the app</a><details class="rn-menu"><summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary><div class="rn-drop"><a href="/academy">Academy</a><a href="/quran-games">Games</a><a href="/arabic-roots">Arabic Roots</a><a href="/arabic-roots/roots">All roots</a></div></details></div></div></nav>
`;
const foot = `<footer><p>© 2026 QariAI · <a href="/">Home</a> · <a href="/arabic-roots">Arabic Roots</a> · <a href="/arabic-roots/roots">All roots A–Z</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p><p style="font-size:12px;margin-top:8px">Root and word data is derived in part from the Quranic Arabic Corpus (corpus.quran.com). Ayah links open quran.com.</p></footer>
</body>
</html>
`;
const crumbsLd = (name, path) => ({ '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Arabic Roots', item: `${SITE}/arabic-roots` },
  { '@type': 'ListItem', position: 2, name: 'All roots', item: `${SITE}/arabic-roots/roots` },
  ...(path ? [{ '@type': 'ListItem', position: 3, name, item: `${SITE}${path}` }] : []),
] });

const rootPage = (r, i) => {
  const path = `/arabic-roots/root/${r.slug}`;
  const w = r.words;
  const top = w.filter((x) => x.quranCount > 0).slice(0, 3);
  const topList = (top.length ? top : w.slice(0, 3));
  const ayahs = r.ayahCount;

  // Title: root + reading + "Meaning" + short meaning, kept short so it shows in full.
  // "Meaning" is in almost every query these pages get ("ajr meaning islam", "qawm meaning", "كفر meaning").
  let title = `Arabic Root ${r.compact} (${r.translit}) Meaning: ${shortCore(r.core, 24)} | QariAI`;
  if (title.length > 70) title = `Arabic Root ${r.compact} (${r.translit}) Meaning: ${shortCore(r.core, 12)} | QariAI`;
  // Description: unique per root (real words and counts), 150-160 characters.
  const mk = (n) => `${r.compact} (${r.translit}) means ${r.core}. Words from this root: ${topList.slice(0, n).map((x) => `${x.translit} = ${shortCore(x.meaning, 28)}`).join('; ')}. Used ${r.quranCount} times in ${plural(ayahs, 'ayah', 'ayahs')} of the Qur’an.`;
  const desc = [3, 2, 1].map(mk).find((d) => d.length <= 158) ?? clip(mk(1), 158);

  const intro = `The Arabic root <span lang="ar" dir="rtl">${esc(r.letters)}</span> (${esc(r.translit)}) is about <em>${esc(r.core)}</em>. In the Qur’an it shows up as ${andList(topList.map((x) => `<span lang="ar" dir="rtl">${esc(x.vocalized)}</span> (${esc(x.translit)}, ${esc(x.meaning)})`))}. All of them keep the same three letters; the pattern around the letters changes the meaning.`;

  // ---- corpus-based sections ----
  const c = corpus[r.id];
  const slugOf = Object.fromEntries(roots.map((x) => [x.id, x]));
  const meccanN = c.surahCounts.filter(([s]) => !MEDINAN.has(s)).reduce((a, [, n]) => a + n, 0);
  const mp = pct(meccanN, c.words), dp = 100 - mp;
  const lean = mp >= 70 ? `so it is mainly a Meccan root, tied to the themes of the early revelation` : dp >= 60 ? `so it leans Medinan, where much of the Qur’an’s law and community guidance is` : `so it is spread across both periods`;
  const spread = `<p>Words from ${esc(r.compact)} occur <strong>${c.words === 1 ? 'once' : c.words + ' times'}</strong> in ${plural(c.ayahs, 'ayah', 'ayahs')}, spread over <strong>${plural(c.surahs, 'surah', 'surahs')}</strong> of the 114. ${c.words > 1 ? `${mp}% of the occurrences are in Meccan surahs and ${dp}% in Medinan ones, ${lean}.` : `Its single occurrence is in a ${MEDINAN.has(c.surahCounts[0][0]) ? 'Medinan' : 'Meccan'} surah.`} ${c.first === c.last ? `It appears at <a href="${quranUrl(c.first)}" rel="noopener">${c.first}</a>.` : `In the order of the mushaf it first appears at <a href="${quranUrl(c.first)}" rel="noopener">${c.first}</a> and last at <a href="${quranUrl(c.last)}" rel="noopener">${c.last}</a>.`}</p>`;
  const topS = c.bySurah.slice(0, c.surahs > 1 ? 6 : 1);
  const surahTable = c.surahs > 1 ? `<div class="tw"><table><thead><tr><th>Surah</th><th>Period</th><th>Occurrences</th><th>Share</th></tr></thead><tbody>${topS.map(([s, n]) => `<tr><td><a href="https://quran.com/${s}" rel="noopener">${esc(surahName(s))}</a></td><td>${MEDINAN.has(s) ? 'Medinan' : 'Meccan'}</td><td>${n}</td><td>${pct(n, c.words)}%</td></tr>`).join('')}</tbody></table></div>` : '';

  const KIND_ORDER = ['proper noun', 'noun', 'adjective', 'verb', 'active participle', 'passive participle', 'verbal noun', 'particle'];
  const kinds = Object.entries(c.kinds).sort((a, b) => b[1] - a[1]);
  const kindTxt = andList(kinds.map(([k, n]) => `${k === 'proper noun' ? 'a proper noun' : n === 1 ? 'a ' + k : k + 's'} (${n}×, ${pct(n, c.words)}%)`));
  const verbs = c.kinds.verb ?? 0;
  const asp = c.aspect ?? {};
  const aspTxt = verbs === 1 ? ` The verb is ${asp.PERF ? 'in the past tense' : asp.IMPF ? 'in the present tense' : 'a command'}${c.passive ? ' and passive' : ''}.` : verbs ? ` Of the ${plural(verbs, 'verb', 'verbs')}, ${andList([['PERF', 'past tense'], ['IMPF', 'present tense'], ['IMPV', 'commands']].filter(([k]) => asp[k]).map(([k, l]) => `${asp[k]} ${asp[k] === 1 && verbs > 1 ? 'is' : verbs === 1 ? 'is' : 'are'} ${asp[k] === 1 && l === 'commands' ? 'a command' : l}`))}${c.passive ? `; ${c.passive} of them ${c.passive === 1 ? 'is' : 'are'} passive` : ''}.` : ' It is never used as a verb in the Qur’an, only as a noun or adjective.';
  const forms = Object.entries(c.forms).map(([f, n]) => [Number(f), n]).sort((a, b) => b[1] - a[1]);
  const formList = forms.length ? `<h3>Verb forms used</h3><ul class="plain">${forms.map(([f, n]) => `<li><strong>Form ${ROMAN[f]}</strong> <span class="ar" lang="ar" dir="rtl" style="font-size:20px">${FORM_WAZN[f]}</span> · ${plural(n, 'time', 'times')}: ${FORM_MEANING[f]}.${(() => { const ex = w.find((x) => x.pos === 'verb' && x.form === f); return ex ? ` Here: <span lang="ar" dir="rtl">${esc(ex.vocalized)}</span> (${esc(ex.translit)}), ${esc(ex.meaning)}.` : ''; })()}</li>`).join('')}</ul>` : '';
  const usage = `<p>In the Qur’an, ${esc(r.compact)} is used as ${kindTxt}.${aspTxt} The Quranic Arabic Corpus groups these occurrences under ${plural(c.lemmas, 'dictionary word (lemma)', 'dictionary words (lemmas)')}.</p>${formList}`;

  const pats = []; const seenP = new Set();
  for (const x of w) if (x.patternId && PATTERN_MEANING[x.patternId] && !seenP.has(x.patternId)) { seenP.add(x.patternId); pats.push(x); }
  const patterns = pats.length ? `<h2>How the patterns change the meaning</h2>
<p>An Arabic pattern (wazn) is a template: put the root letters ${esc(r.letters)} into the slots of <span lang="ar" dir="rtl">ف ع ل</span> and the pattern adds its own meaning. The patterns this root uses:</p>
<ul class="plain">${pats.map((x) => `<li><span class="ar" lang="ar" dir="rtl" style="font-size:20px">${esc(x.wazn)}</span> is ${PATTERN_MEANING[x.patternId]}. From ${esc(r.compact)}: <span lang="ar" dir="rtl">${esc(x.vocalized)}</span> (${esc(x.translit)}), ${esc(x.meaning)}.</li>`).join('')}</ul>` : '';

  const rt = rootType(r.radicals);
  const letters = `<h2>Reading the letters aloud</h2>
${rt ? `<p>${esc(r.compact)} is a <strong>${rt[0]}</strong> root: ${esc(rt[1])}.</p>` : ''}
<ul class="plain">${r.radicals.map((ch) => { const l = LETTERS[ch]; return l ? `<li><span class="ar" lang="ar" dir="rtl" style="font-size:22px">${ch}</span> <strong>${l.name}</strong> is pronounced from ${l.makhraj}${l.traits.length ? '; ' + l.traits.map((t) => TRAIT[t]).join('; ') : ''}.</li>` : ''; }).join('')}</ul>
<p>See every letter’s point of articulation in the <a href="/academy/makharij-chart">makharij chart</a>, or the full list of <a href="/tajweed-rules">tajweed rules</a>.</p>`;

  const co = (c.co ?? []).filter(([id]) => slugOf[id]);
  const together = co.length ? `<h2>Roots that appear alongside ${esc(r.compact)}</h2>
<p>These roots share the most ayahs with ${esc(r.compact)}, relative to how common they are. Learning them together helps you read whole verses, not single words.</p>
<div class="chips">${co.map(([id, n]) => { const x = slugOf[id]; return `<a href="/arabic-roots/root/${x.slug}"><span lang="ar" dir="rtl">${esc(x.letters)}</span> · ${esc(shortCore(x.core, 22))} · ${plural(n, 'ayah', 'ayahs')}</a>`; }).join('')}</div>` : '';
  const topSurah = c.bySurah[0];
  const examples = w.filter((x) => x.example?.ar && x.example?.en).slice(0, 3);
  const coIds = new Set((corpus[r.id].co ?? []).map(([id]) => id));
  const sameGroup = roots.filter((x) => x.group === r.group && x.slug !== r.slug && !coIds.has(x.id)).sort((a, b) => Math.abs(a.rank - r.rank) - Math.abs(b.rank - r.rank)).slice(0, 8);
  const prev = byRank[i - 1], next = byRank[i + 1];
  const rows = w.map((x) => `<tr><td class="ar" lang="ar" dir="rtl">${esc(x.vocalized)}</td><td>${esc(x.translit)}</td><td class="ar" lang="ar" dir="rtl" style="font-size:20px">${x.wazn && x.wazn !== x.vocalized ? esc(x.wazn) : '—'}</td><td>${esc(x.pos ?? '')}${x.form ? ` (form ${esc(x.form)})` : ''}</td><td><strong>${esc(x.meaning)}</strong></td><td>${x.quranCount > 0 ? `${x.quranCount}×${x.firstRef ? ` · <a href="${quranUrl(x.firstRef)}" rel="noopener">${esc(x.firstRef)}</a>` : ''}` : '—'}</td></tr>`).join('\n');

  const faq = [
    [`What does the Arabic root ${r.compact} (${r.translit}) mean?`, `It carries the core idea of ${r.core}. Words built from it, such as ${topList.map((x) => `${x.translit} (${x.meaning})`).join(', ')}, all share that idea.`],
    [`How many times does ${r.compact} appear in the Qur’an?`, `Words from the root ${r.compact} occur ${r.quranCount} times, across ${plural(ayahs, 'ayah', 'ayahs')}.`],
    [`Which surah uses ${r.compact} the most?`, c.surahs > 1 ? `${andList(c.bySurah.filter(([, n]) => n === topSurah[1]).map(([sn]) => `Surah ${SURAHS[sn - 1]} (${sn})`))}, with ${topSurah[1]} of its ${c.words} occurrences${c.bySurah[1][1] === topSurah[1] ? ' each' : ''}. In total the root appears in ${c.surahs} of the 114 surahs, ${mp}% of the time in Meccan surahs.` : `It appears only in Surah ${SURAHS[topSurah[0] - 1]} (${topSurah[0]}), at ${c.first}.`],
    [`What kind of root is ${r.compact}?`, `${rt ? `A ${rt[0]} root: ${rt[1]}. ` : ''}In the Qur’an it is used as ${kindTxt.replace(/<[^>]+>/g, '')}.`],
    [`How do I learn the words from ${r.compact}?`, `Learn the root first, then the patterns around it. The Arabic Roots app has flashcards, quizzes and a build-the-word game for ${r.compact} and the other ${roots.length - 1} core Quranic roots.`],
  ];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', headline: title.replace(' | QariAI', ''), description: desc, inLanguage: 'en', url: `${SITE}${path}`, mainEntityOfPage: `${SITE}${path}`, image: `${SITE}/screenshots/og-image.png`, datePublished: '2026-12-01', dateModified: TODAY, author: { '@type': 'Organization', name: 'QariAI', url: SITE }, publisher: { '@type': 'Organization', name: 'QariAI', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/logo.png` } } },
    crumbsLd(r.letters, path),
    { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ] };

  return head({ title, desc, path, ld }) + `<article class="article">
<p class="crumbs"><a href="/arabic-roots">Arabic Roots</a> › <a href="/arabic-roots/roots">All roots</a> › ${esc(r.letters)}</p>
<div class="eyebrow">${esc(titleCase(r.group ?? 'Quranic'))} · Root #${r.rank} of ${roots.length} by frequency</div>
<h1>Arabic root ${esc(r.compact)} (${esc(r.translit)}): ${esc(r.core)}</h1>
<div class="root-big" lang="ar" dir="rtl" aria-hidden="true">${esc(r.letters)}</div>
<p class="lead">${intro}</p>
<ul class="stats"><li><strong>${r.quranCount}×</strong><span>in the Qur’an</span></li><li><strong>${ayahs}</strong><span>${ayahs === 1 ? 'ayah' : 'ayahs'}</span></li><li><strong>${w.length}</strong><span>words listed</span></li></ul>

<h2>Words from ${esc(r.letters)}</h2>
<div class="tw"><table><caption class="sr" style="position:absolute;left:-9999px">Words built from the Arabic root ${esc(r.compact)}</caption><thead><tr><th>Word</th><th>Reading</th><th>Pattern</th><th>Type</th><th>Meaning</th><th>In the Qur’an</th></tr></thead><tbody>
${rows}
</tbody></table></div>
${w.some((x) => !(x.quranCount > 0)) ? '<p style="font-size:14px;color:#57534e;margin-top:10px">A dash in the last column means the word belongs to the root’s wider family but is not used in the Qur’an in this form.</p>' : ''}
${examples.length ? `<h2>Examples</h2>\n${examples.map((x) => `<div class="ex"><span class="ar" lang="ar" dir="rtl">${esc(x.example.ar)}</span>${esc(x.example.en)}</div>`).join('\n')}` : ''}
<h2>Where it appears in the Qur’an</h2>
${spread}
${surahTable}
${r.firstRefs.length > 1 ? `<h3>First ayahs with ${esc(r.compact)}</h3>
<ul class="refs">${r.firstRefs.map((ref) => `<li><a href="${quranUrl(ref)}" rel="noopener">${ref}</a></li>`).join('')}</ul>` : ''}

<h2>How the Qur’an uses ${esc(r.compact)}</h2>
${usage}
${patterns}
${letters}
${together}
${sameGroup.length ? `<h2>Related roots: ${esc(titleCase(r.group))}</h2>\n<div class="chips">${sameGroup.map((x) => `<a href="/arabic-roots/root/${x.slug}"><span lang="ar" dir="rtl">${esc(x.letters)}</span> · ${esc(shortCore(x.core, 24))}</a>`).join('')}</div>` : ''}

<h2>Questions</h2>
<div class="faq">${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}</div>

<div class="cta"><p><strong>Practise ${esc(r.compact)} instead of just reading about it.</strong> Flashcards, quizzes and a build-the-word game for all ${roots.length} Quranic roots, free.</p><a class="btn" href="/arabic-roots/app">Open the app</a> <a href="/get" style="margin-inline-start:12px">Get QariAI on Android</a></div>
<div class="pn"><span>${prev ? `← <a href="/arabic-roots/root/${prev.slug}"><span lang="ar" dir="rtl">${esc(prev.letters)}</span> (${esc(prev.translit)})</a>` : ''}</span><span>${next ? `<a href="/arabic-roots/root/${next.slug}"><span lang="ar" dir="rtl">${esc(next.letters)}</span> (${esc(next.translit)})</a> →` : ''}</span></div>
</article>
` + foot;
};

const indexPage = () => {
  const path = '/arabic-roots/roots';
  const title = `All ${roots.length} Quranic Arabic Roots by Meaning (A–Z Guide) | QariAI`;
  const desc = `Browse all ${roots.length} core Quranic Arabic roots with their meanings, derived words and where they appear in the Qur’an. Search by root or meaning.`;
  const groups = [...new Set(roots.map((r) => r.group))];
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: title, description: desc, url: `${SITE}${path}`, inLanguage: 'en' }, crumbsLd('All roots')] };
  return head({ title, desc, path, ld }) + `<article class="article">
<p class="crumbs"><a href="/arabic-roots">Arabic Roots</a> › All roots</p>
<div class="eyebrow">Quranic Arabic · Vocabulary</div>
<h1>All ${roots.length} Quranic Arabic roots</h1>
<p class="lead">Each page lists the words built from the root, their patterns and meanings, and where they appear in the Qur’an. Grouped by meaning, most frequent first.</p>
<label for="q" style="font-size:14px;font-weight:700">Find a root</label>
<input id="q" type="search" placeholder="Type a meaning (mercy) or letters (رحم)" autocomplete="off">
<p id="none" style="display:none;font-size:15px;color:#57534e">No root matches that.</p>
${groups.map((g) => `<section class="g"><h2>${esc(titleCase(g))}</h2>\n<ul class="az">${roots.filter((r) => r.group === g).sort((a, b) => a.rank - b.rank).map((r) => `<li data-t="${esc((r.compact + ' ' + r.translit + ' ' + r.core).toLowerCase())}"><a href="/arabic-roots/root/${r.slug}"><span lang="ar" dir="rtl">${esc(r.letters)}</span></a> · ${esc(r.core)}</li>`).join('')}</ul></section>`).join('\n')}
<div class="cta"><p><strong>Learn them in five minutes a day.</strong></p><a class="btn" href="/arabic-roots/app">Open the app</a></div>
</article>
<script>(function(){var q=document.getElementById('q'),none=document.getElementById('none'),lis=[].slice.call(document.querySelectorAll('li[data-t]')),gs=[].slice.call(document.querySelectorAll('.g'));q.addEventListener('input',function(){var v=q.value.trim().toLowerCase().replace(/\\s+/g,''),shown=0;lis.forEach(function(li){var ok=!v||li.getAttribute('data-t').replace(/\\s+/g,'').indexOf(v)>-1;li.style.display=ok?'':'none';if(ok)shown++;});gs.forEach(function(g){g.style.display=g.querySelector('li[data-t]:not([style*="none"])')?'':'none';});none.style.display=shown?'none':'block';});})();</script>
` + foot;
};

// ---- write pages ----
const dir = join(ROOT, 'arabic-roots', 'root');
mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) if (f.endsWith('.html')) rmSync(join(dir, f));
byRank.forEach((r, i) => writeFileSync(join(dir, `${r.slug}.html`), rootPage(r, i)));
writeFileSync(join(ROOT, 'arabic-roots', 'roots.html'), indexPage());
writeFileSync(join(ROOT, 'arabic-roots', 'roots.css'), CSS + '\n');

// ---- keep routing in step (own entries only) ----
const OWN = (s) => s.startsWith('/arabic-roots/root/') || s === '/arabic-roots/roots';
const vpath = join(ROOT, 'vercel.json');
const vercel = JSON.parse(readFileSync(vpath, 'utf8'));
vercel.rewrites = (vercel.rewrites ?? []).filter((r) => !OWN(r.source));
vercel.rewrites.push({ source: '/arabic-roots/roots', destination: '/arabic-roots/roots.html' }, ...roots.map((r) => ({ source: `/arabic-roots/root/${r.slug}`, destination: `/arabic-roots/root/${r.slug}.html` })));
writeFileSync(vpath, JSON.stringify(vercel, null, 2) + '\n');

const spath = join(ROOT, 'sitemap.xml');
let sm = readFileSync(spath, 'utf8').split('\n').filter((l) => !/<loc>https:\/\/qariai\.app\/arabic-roots\/(root\/|roots<)/.test(l)).join('\n');
const entry = (p, pr) => `<url><loc>${SITE}${p}</loc><lastmod>${TODAY}</lastmod><changefreq>monthly</changefreq><priority>${pr}</priority></url>`;
sm = sm.replace('</urlset>', [entry('/arabic-roots/roots', '0.7'), ...roots.map((r) => entry(`/arabic-roots/root/${r.slug}`, '0.5'))].join('\n') + '\n</urlset>');
writeFileSync(spath, sm);

const lpath = join(ROOT, 'llms.txt');
let llms = readFileSync(lpath, 'utf8');
const line = `- Arabic Roots A to Z (all ${roots.length} Quranic roots, each with its derived words, patterns, meanings and where it appears in the Qur'an): ${SITE}/arabic-roots/roots`;
llms = llms.split('\n').filter((l) => !l.includes('/arabic-roots/roots')).join('\n');
llms = llms.replace(/(- Arabic Roots \(learn[^\n]*\n)/, `$1${line}\n`);
writeFileSync(lpath, llms);

console.log(`pages ${roots.length}, slugs unique ${used.size === roots.length}`);
