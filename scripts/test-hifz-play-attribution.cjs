const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '../hifz-play-attribution.js'), 'utf8');
const tag = require('../hifz-play-attribution.js');
const play = 'https://play.google.com/store/apps/details?id=app.qari.ai';
const raw = '?utm_source=youtube&utm_medium=organic_video&utm_campaign=hands_free_hifz&utm_content=hook1&email=test%40example.invalid&uid=123';
const expected = 'utm_source=youtube&utm_medium=organic_video&utm_campaign=hands_free_hifz';
const check = (got) => {
  const u = new URL(got);
  assert.equal(u.origin, 'https://play.google.com');
  assert.equal(u.pathname, '/store/apps/details');
  assert.equal(u.searchParams.get('id'), 'app.qari.ai');
  assert.equal(u.searchParams.get('referrer'), expected);
  assert.deepEqual([...u.searchParams.keys()], ['id', 'referrer']);
};
check(tag(play, raw));
assert.equal(tag(play, ''), play);
assert.equal(tag(play, '?utm_source=youtube&utm_campaign=hands_free_hifz'), play);
assert.equal(tag(play, raw + '&utm_source=tiktok'), play);
assert.equal(tag(play, raw.replace('youtube', 'bad%40example.invalid')), play);
assert.equal(tag(play, raw.replace('organic_video', 'cpc')), play);
assert.equal(tag(play, raw.replace('hands_free_hifz', 'other_campaign')), play);
assert.equal(tag(play, raw.replace('hands_free_hifz', 'hifz%26uid%3D123')), play);
assert.equal(tag(play + '&referrer=existing', raw), play + '&referrer=existing');
for (const bad of [play.replace('app.qari.ai', 'com.example.app'), play.replace('play.google.com', 'play.google.com.evil.invalid'), play.replace('https:', 'http:'), 'https://qariai.app/', 'mailto:contact@example.invalid']) {
  assert.equal(tag(bad, raw), bad);
}
let links = [{href: play}, {href: play}, {href: play}, {href: 'https://qariai.app/privacy'}];
vm.runInNewContext(code, { URL, URLSearchParams, document: {querySelectorAll: (s) => {assert.equal(s, 'a[href]');return links;}}, window: {location: {search: raw}} });
links.slice(0,3).forEach(a => check(a.href));
assert.equal(links[3].href, 'https://qariai.app/privacy');
for (const file of ['hifz.html', 'ar/hifz-al-quran.html']) {
  const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const hrefs = [...html.matchAll(/<a\b[^>]*href="(https:\/\/play\.google\.com\/store\/apps\/details\?id=app\.qari\.ai&amp;listing=hands-free-hifz)"/g)].map(m => m[1].replace('&amp;', '&'));
  assert.equal(hrefs.length, 3, file + ': three custom listing CTA fallbacks');
  assert.equal((html.match(/"https:\/\/play\.google\.com\/store\/apps\/details\?id=app\.qari\.ai"/g) || []).length, 2, file + ': unchanged JSON-LD store URLs');
  for (const href of hrefs) {
    const target = new URL(href);
    assert.equal(target.searchParams.get('id'), 'app.qari.ai');
    assert.equal(target.searchParams.get('listing'), 'hands-free-hifz');
    assert.deepEqual([...target.searchParams.keys()], ['id', 'listing']);
    const tagged = new URL(tag(href, raw));
    assert.equal(tagged.searchParams.get('id'), 'app.qari.ai');
    assert.equal(tagged.searchParams.get('listing'), 'hands-free-hifz');
    assert.equal(tagged.searchParams.get('referrer'), expected);
    assert.deepEqual([...tagged.searchParams.keys()], ['id', 'listing', 'referrer']);
    assert.equal(tag(href, ''), href);
    assert.equal(tag(href, '?utm_source=youtube&utm_campaign=hands_free_hifz'), href);
    assert.equal(tag(href, raw.replace('youtube', 'invalid_source')), href);
    assert.equal(tag(href, raw + '&utm_source=tiktok'), href);
    assert.equal(tag(href + '&referrer=existing', raw), href + '&referrer=existing');
  }
  const pageLinks = hrefs.map(href => ({href}));
  vm.runInNewContext(code, { URL, URLSearchParams, document: {querySelectorAll: () => pageLinks}, window: {location: {search: raw}} });
  for (const link of pageLinks) {
    const target = new URL(link.href);
    assert.equal(target.searchParams.get('listing'), 'hands-free-hifz');
    assert.equal(target.searchParams.get('referrer'), expected);
  }
  assert.equal((html.match(/<script defer src="\/hifz-play-attribution\.js"><\/script>/g) || []).length, 1, file + ': helper included');
}
console.log('Passed Hifz campaign referrer tests (English/Arabic custom listing CTA wiring, encoded labels, fallback, validation, no new analytics dependency).');
