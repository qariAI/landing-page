const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
let n = 0;
function check(value, description) { assert.ok(value, description); n++; }
function equal(actual, expected, description) { assert.equal(actual, expected, description); n++; }
for (const entry of [
  { lang: 'en', file: 'arabic-roots-quran.html', route: '/arabic-roots', browser: 'Practise free in browser', android: 'Tarakeeb on Android · Google Play' },
  { lang: 'ar', file: 'ar/arabic-roots.html', route: '/ar/arabic-roots', browser: 'تدرّب مجانًا في المتصفح', android: 'تراكيب على أندرويد · <bdi lang="en">Google Play</bdi>' },
]) {
  const html = fs.readFileSync(path.join(root, entry.file), 'utf8');
  const { lang, file, route, browser, android } = entry;
  const hero = html.match(/<header class="hero">([\s\S]*?)<\/header>/)[1];
  const row = hero.match(/<div class="cta-row">([\s\S]*?)<\/div>/)[1];
  const links = [...row.matchAll(/<a href="([^"]+)"(?: class="([^"]+)")?>(.*?)<\/a>/g)];
  equal(links[0][1], '/arabic-roots/app', lang + ': free browser remains first');
  equal(links[0][2], 'btn', lang + ': primary style');
  equal(links[0][3], browser, lang + ': browser destination clear');
  equal(links[1][2], 'btn-android', lang + ': distinct secondary style');
  equal(links[1][3], android, lang + ': Android destination clear');
  check(hero.includes('src="/images/arabic-roots-app-v2.webp" width="960" height="1358"'), lang + ': original hero image preserved');
  if (lang === 'en') equal(links[2][1], '/arabic-roots/roots', 'Browse all roots retained');
  else check(html.includes('<html lang="ar" dir="rtl">'), 'Arabic RTL and language retained');
  const plays = [...html.matchAll(/href="(https:\/\/play\.google\.com\/store\/apps\/details\?[^"]+)"/g)];
  equal(plays.length, 2, lang + ': new hero and existing contextual CTA');
  for (const [index, placement] of ['hero', 'context'].entries()) {
    const href = plays[index][1];
    const ref = 'utm_source=qariai_web&utm_medium=arabic_roots&utm_campaign=seo_arabic_roots&utm_content=' + lang + '_' + placement;
    equal(href, 'https://play.google.com/store/apps/details?id=app.qari.ai&amp;referrer=' + encodeURIComponent(ref), lang + ' ' + placement + ': one encoded referrer');
    const url = new URL(href.replaceAll('&amp;', '&'));
    equal(url.searchParams.get('referrer'), ref, 'Decoded campaign and position');
    equal(url.searchParams.size, 2, 'No extra query parameters or identifiers');
  }
  check(html.includes('<p class="ctx">') && html.indexOf(plays[1][1]) > html.indexOf('</header>'), lang + ': contextual link remains lower');
  check(html.includes('min-height:48px;max-width:100%') && html.includes('width:100%;padding:12px 16px'), 'Mobile full-width buttons and adequate touch size');
  check(html.includes('.hero .cta-row a:focus-visible{outline:3px solid #065f46;outline-offset:3px}'), 'Keyboard focus outline');
  check(!/data-ga-event=/.test(row) && !/<script/i.test(row), 'No new explicit analytics events or script in CTA');
  check(html.includes('<link rel="canonical" href="https://qariai.app' + route + '">'), 'Canonical retained');
  check(vercel.rewrites.some(r => r.source === route && r.destination === '/' + file), 'Public entry route retained');
  check(vercel.rewrites.some(r => r.source === '/arabic-roots/app' && r.destination === '/arabic-roots-app.html'), 'Free browser app route retained');
}
console.log(n + ' Arabic roots landing CTA and attribution checks passed');
