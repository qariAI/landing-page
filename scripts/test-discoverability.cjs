// Run from any directory with node scripts/test-discoverability.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const sitemap = read('sitemap.xml');
const pages = [
  'index', 'ar', 'faq', 'ar/faq', 'open-methodology', 'best-ai-quran-app',
  'ar/afdal-tatbiq-quran-bil-dhakaa-al-istinai', 'quran-app-comparison-2026',
  'qalqalah-explained', 'what-is-qalqalah', 'ar/ma-hiya-al-qalqala'
];
const visible = s => s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
let count = 0;
for (const file of pages) {
  const html = read(file + '.html');
  const body = html.slice(html.indexOf('<body')).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  for (const pattern of [/<title>/g, /<h1\b/g, /<meta name="description"/g, /<link rel="canonical"/g]) {
    assert.equal(html.match(pattern)?.length, 1, file + ' ' + pattern);
  }
  const url = html.match(/rel="canonical" href="([^"]+)"/)[1];
  assert.equal(sitemap.split('<loc>' + url + '</loc>').length, 2, url);
  assert.doesNotMatch(html, /(?:£|\b)(?:2\.69|19\.99|71\.99)\b|no signup needed/i, file);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length, file);
  for (const [, raw] of blocks) {
    const data = JSON.parse(raw);
    for (const item of data['@graph'] || [data]) {
      assert.ok(item['@type'], file);
      if (item['@type'] === 'FAQPage') {
        for (const q of item.mainEntity) {
          assert.ok(visible(body).includes(visible(q.name)), q.name);
          assert.ok(visible(body).includes(visible(q.acceptedAnswer.text)), q.name);
          count++;
        }
      }
    }
  }
  if (/qalqal|best-ai|afdal/.test(file)) {
    const prefix = file.startsWith('ar/') ? '/ar' : '';
    assert.ok(body.includes('href="' + prefix + '/tajweed-challenge"'), file);
    assert.ok(body.includes('https://play.google.com/store/apps/details?id=app.qari.ai'), file);
  }
  if (/best-ai|afdal/.test(file)) {
    for (const key of ['id="android-access"', 'www.qurancast.co/pricing', 'support.tarteel.ai', 'com.tajweedmate.androidapp', '/open-methodology']) {
      assert.ok(body.includes(key), file + ' missing ' + key);
    }
  }
}
console.log('PASS', pages.length, 'pages and', count, 'visible FAQ pairs');
