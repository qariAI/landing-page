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
const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const quranUrl = (ref) => `https://quran.com/${ref.replace(':', '/')}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const clip = (s, max) => (s.length <= max ? s : s.slice(0, max - 1).replace(/[\s,;:.]+\S*$/, '') + '…');

// "covering, disbelief, ingratitude" -> "covering, disbelief" ; keeps titles short enough to show in full on Google
const shortCore = (core, room) => { const parts = core.split(/[;,]\s*/); let out = parts[0]; for (const p of parts.slice(1)) { if ((out + ', ' + p).length > room) break; out += ', ' + p; } return out; };

const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,-apple-system,sans-serif;color:#1c1917;background:#fafaf9;line-height:1.7;-webkit-font-smoothing:antialiased}nav{padding:14px 0;border-bottom:1px solid rgba(0,0,0,.04);background:#fff;position:sticky;top:0;z-index:50}.nav-inner{max-width:800px;margin:0 auto;padding:0 24px;display:flex;align-items:center;justify-content:space-between}.nav-brand img{width:76px;height:76px;object-fit:contain;mix-blend-mode:multiply}.nav-cta,.btn{background:#059669;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;display:inline-block}.nav-cta:hover,.btn:hover{background:#047857}.article{max-width:800px;margin:0 auto;padding:40px 24px 80px}.crumbs{font-size:13px;color:#78716c;margin-bottom:18px}.crumbs a{color:#047857}.eyebrow{font-size:13px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px}h1{font-size:34px;font-weight:800;line-height:1.2;margin-bottom:14px;letter-spacing:-.02em}h2{font-size:23px;font-weight:800;margin:40px 0 14px}h3{font-size:17px;font-weight:700;margin:20px 0 6px}p{margin-bottom:14px;font-size:16.5px;color:#292524}.lead{font-size:18px;color:#44403c}.root-big{font-family:Amiri,serif;font-size:64px;line-height:1.2;color:#064e3b;margin:6px 0 10px}.stats{display:flex;gap:28px;list-style:none;margin:18px 0 8px;flex-wrap:wrap}.stats strong{display:block;font-size:24px;color:#047857}.stats span{font-size:13px;color:#57534e}.tw{overflow-x:auto;border:1px solid #e7e5e4;border-radius:12px;background:#fff}table{border-collapse:collapse;width:100%;font-size:15px}th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #f5f5f4;vertical-align:top}th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#78716c;background:#fafaf9}.ar{font-family:Amiri,serif;font-size:24px;direction:rtl;white-space:nowrap}.refs{list-style:none;display:flex;flex-wrap:wrap;gap:8px;margin:0}.refs a,.chips a{display:inline-block;padding:4px 12px;border:1px solid #d6d3d1;border-radius:999px;font-size:14px;color:#047857;text-decoration:none;background:#fff}.chips{display:flex;flex-wrap:wrap;gap:8px}.ex{background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:12px 16px;margin-bottom:10px}.ex .ar{display:block;font-size:22px}.cta{background:#ecfdf5;border:1px solid #a7f3d0;border-radius:14px;padding:22px;margin-top:40px}.cta p{margin-bottom:12px}a{color:#047857}.pn{display:flex;justify-content:space-between;gap:12px;margin-top:36px;font-size:15px;flex-wrap:wrap}.faq p{margin-bottom:8px}footer{max-width:800px;margin:0 auto;padding:0 24px 48px;font-size:13px;color:#78716c}footer a{color:#57534e}.az{columns:2;list-style:none;margin:0}.az li{break-inside:avoid;margin-bottom:6px;font-size:16px}#q{width:100%;padding:12px 14px;border:1px solid #d6d3d1;border-radius:10px;font-size:16px;margin:6px 0 4px;font-family:inherit}@media(max-width:600px){h1{font-size:28px}.az{columns:1}}`;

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
<style>${CSS}</style>
</head>
<body>
<nav><div class="nav-inner"><a href="/" class="nav-brand"><img src="/logo.png?v=20260923" alt="QariAI logo"></a><a href="/arabic-roots/app" class="nav-cta">Open the app</a></div></nav>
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

  // Title: root + reading + short meaning, under ~62 characters so it shows in full.
  let title = `Arabic root ${r.compact} (${r.translit}): ${shortCore(r.core, 26)} | QariAI`;
  if (title.length > 66) title = `Arabic root ${r.compact} (${r.translit}): ${shortCore(r.core, 14)} | QariAI`;
  // Description: unique per root (real words and counts), 150-160 characters.
  const mk = (n) => `${r.compact} (${r.translit}) means ${r.core}. Words from this root: ${topList.slice(0, n).map((x) => `${x.translit} = ${shortCore(x.meaning, 28)}`).join('; ')}. Used ${r.quranCount} times in ${plural(ayahs, 'ayah', 'ayahs')} of the Qur’an.`;
  const desc = [3, 2, 1].map(mk).find((d) => d.length <= 158) ?? clip(mk(1), 158);

  const intro = `The Arabic root <span lang="ar" dir="rtl">${esc(r.letters)}</span> (${esc(r.translit)}) is about <em>${esc(r.core)}</em>. In the Qur’an it shows up as ${topList.map((x) => `<span lang="ar" dir="rtl">${esc(x.vocalized)}</span> (${esc(x.translit)}, ${esc(x.meaning)})`).join(', ').replace(/, ([^,]*)$/, ' and $1')}. All of them keep the same three letters; the pattern around the letters changes the meaning.`;

  const examples = w.filter((x) => x.example?.ar && x.example?.en).slice(0, 3);
  const sameGroup = roots.filter((x) => x.group === r.group && x.slug !== r.slug).sort((a, b) => Math.abs(a.rank - r.rank) - Math.abs(b.rank - r.rank)).slice(0, 8);
  const prev = byRank[i - 1], next = byRank[i + 1];
  const rows = w.map((x) => `<tr><td class="ar" lang="ar" dir="rtl">${esc(x.vocalized)}</td><td>${esc(x.translit)}</td><td class="ar" lang="ar" dir="rtl" style="font-size:20px">${x.patternId ? esc(x.wazn ?? '') : '—'}</td><td>${esc(x.pos ?? '')}${x.form ? ` (form ${esc(x.form)})` : ''}</td><td><strong>${esc(x.meaning)}</strong></td><td>${x.quranCount > 0 ? `${x.quranCount}×${x.firstRef ? ` · <a href="${quranUrl(x.firstRef)}" rel="noopener">${esc(x.firstRef)}</a>` : ''}` : '—'}</td></tr>`).join('\n');

  const faq = [
    [`What does the Arabic root ${r.compact} (${r.translit}) mean?`, `It carries the core idea of ${r.core}. Words built from it, such as ${topList.map((x) => `${x.translit} (${x.meaning})`).join(', ')}, all share that idea.`],
    [`How many times does ${r.compact} appear in the Qur’an?`, `Words from the root ${r.compact} occur ${r.quranCount} times, across ${plural(ayahs, 'ayah', 'ayahs')}.`],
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
${r.firstRefs.length ? `<h2>Where it appears in the Qur’an</h2>
<p>${esc(r.compact)} occurs in ${plural(ayahs, 'ayah', 'ayahs')}. The first ${r.firstRefs.length < ayahs ? r.firstRefs.length : 'ones'}:</p>
<ul class="refs">${r.firstRefs.map((ref) => `<li><a href="${quranUrl(ref)}" rel="noopener">${ref}</a></li>`).join('')}</ul>` : ''}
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
