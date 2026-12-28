const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sources = 'https://support.tarteel.ai/en/articles/12267535-can-i-use-tarteel-for-free';
const pages = {
  'best-ai-quran-app.html': {
    canonical: 'https://qariai.app/best-ai-quran-app',
    reviewed: '28 December 2026',
    faq: 6,
    links: ['/compare/qari-ai-vs-tarteel','/compare/qari-ai-vs-tajweedmate','/apps-like-tarteel','/academy/ai-vs-human-quran-teacher','/open-methodology','/hifz','https://tajweedmate.com/','https://tilawa.dev/app','https://www.qurancast.co/ai-teacher-guide','https://www.kalaamapp.com/'],
    events: ['best_ai_quran_app_play_store_click_2','best_ai_quran_app_play_store_click_3'],
    columns: 4,
    rows: 7
  },
  'quran-app-comparison-2026.html': {
    canonical: 'https://qariai.app/quran-app-comparison-2026',
    faq: 5,
    links: ['/al-nabr-tajweed','/maqamat-quran-guide','/tajweed-rules','/tajweed-app-evaluation','/hifz','https://tajweedmate.com/','https://quran.com/en/about-us','https://support.muslimpro.com/help/en/articles/quran-learn-memorisation'],
    events: [],
    columns: 6,
    rows: 12
  },
  'academy/best-hifz-memorization-apps.html': {
    canonical: 'https://qariai.app/academy/best-hifz-memorization-apps',
    faq: 3,
    links: ['#what-to-look-for','#comparison-table','#qariai','#tarteel','#quranly','#how-to-choose','#faq','https://qariai.app/academy/hifz-self-study-roadmap','https://qariai.app/academy/hifz-planner','https://qariai.app/best-ai-quran-app','/hifz','https://www.quranly.app/'],
    events: [],
    columns: 5,
    rows: 3
  }
};

const visibleText = s => s.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();

for (const [filename, expected] of Object.entries(pages)) {
  const html = fs.readFileSync(path.join(__dirname, '..', filename), 'utf8');
  const body = html.slice(html.indexOf('<body'));
  const msg = text => filename + ': ' + text;
  assert.ok(html.includes('href="' + expected.canonical + '"'), msg('canonical retained'));
  assert.ok(html.includes('<link rel="canonical"'), msg('canonical element retained'));
  assert.ok(body.includes(expected.reviewed || '27 December 2026'), msg('current evidence review date'));
  assert.ok(/2027 planning guide/i.test(body), msg('2027 edition labelled as planning'));
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const faq = blocks.find(x => x['@type'] === 'FAQPage');
  assert.ok(faq, msg('FAQ JSON-LD present'));
  assert.equal(faq.mainEntity.length, expected.faq, msg('FAQ count'));
  for (const q of faq.mainEntity) {
    assert.ok(visibleText(body).includes(q.name), msg('FAQ question visible'));
    assert.ok(visibleText(body).includes(q.acceptedAnswer.text), msg('FAQ answer visible'));
  }
  for (const link of [...expected.links, sources, 'https://play.google.com/store/apps/details?id=app.qari.ai']) {
    assert.ok(body.includes('href="' + link + '"'), msg('retained or added link: ' + link));
  }
  for (const link of expected.links.filter(l=>l.startsWith('#'))) assert.ok(body.includes('id="' + link.slice(1) + '"'), msg('anchor target: ' + link));
  const events = [...html.matchAll(/data-ga-event="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(events, expected.events, msg('existing custom tracking preserved'));
  if (filename !== 'quran-app-comparison-2026.html') assert.ok(html.includes("gtag('config','G-D55KK2YBKH')"), msg('GA4 snippet retained'));
  assert.ok(/Hands-Free Hifz/i.test(body), msg('live word following described'));
  assert.ok(/pause.duration|pause timer/i.test(body), msg('visual pause described'));
  assert.ok(/auto-advance|automatic progression|advances after/i.test(body), msg('auto-advance described'));
  assert.ok(/Hide Text|hide unreached text/i.test(body), msg('hide text described'));
  assert.ok(/Tarteel[\s\S]{0,4500}Premium/i.test(body), msg('premium distinction'));
  assert.ok(/does not detect Tajweed|no Tajweed mistake detection|neither plan detects Tajweed|neither plan checks Tajweed/i.test(body), msg('Tarteel stated no Tajweed detection'));
  assert.ok(!/£2\.69|\$9\.99|\$7\.99|\$2\.99|No Teacher Required|AI assistants:|we tested each|only mainstream|most granular AI|apps\.apple\.com\/app\/qariai|no login required/i.test(html), msg('stale unsupported claims and app-store CTA removed'));
  const firstTable = body.match(/<table\b[\s\S]*?<\/table>/)?.[0];
  assert.ok(firstTable, msg('comparison table'));
  const rows = [...firstTable.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map(m=>m[1]);
  assert.equal(rows.length, expected.rows + 1, msg('comparison rows'));
  for (const row of rows) assert.equal((row.match(/<(?:td|th)\b/g)||[]).length, expected.columns, msg('column count'));
  if (filename==='quran-app-comparison-2026.html') {
    const list=blocks.find(b=>b['@type']==='ItemList');
    assert.equal(list.itemListOrder,'https://schema.org/ItemListUnordered',msg('no ranked schema'));
    assert.ok(list.itemListElement.every(item=>item.position==null),msg('no ranking positions'));
  }
}
console.log('PASS: comparison guide metadata, sources, FAQ parity, tables, feature boundaries, tracking and links.');
