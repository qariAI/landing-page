const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function verifyCheckerLanding(html, vercel) {
  const links = [...html.matchAll(/href="(https:\/\/play\.google\.com\/store\/apps\/details\?[^"]+)"/g)];
  const positions = ['nav', 'hero', 'note', 'result', 'footer'];
  assert.equal(links.length, positions.length, 'All five Play CTAs are tagged');
  links.forEach((match, i) => {
    const referrer = 'utm_source=qariai_web&utm_medium=tajweed_checker&utm_campaign=seo_tajweed_mistakes_checker&utm_content=' + positions[i];
    const expected = 'https://play.google.com/store/apps/details?id=app.qari.ai&amp;referrer=' + encodeURIComponent(referrer);
    assert.equal(match[1], expected, positions[i] + ': fixed app package and campaign labels');
    assert.equal(decodeURIComponent(match[1].split('&amp;referrer=')[1]), referrer, 'Exactly one decoding pass');
  });
  const nav = html.indexOf('<nav class="sn"');
  const navEnd = html.indexOf('</nav>', nav);
  const heroSub = html.indexOf('class="hero-sub"');
  const heroCta = html.indexOf('<div class="hero-practice">');
  const tool = html.indexOf('<!-- TOOL -->');
  const step3 = html.indexOf('id="step3"');
  const analyse = html.indexOf('id="analyse-btn"');
  const results = html.indexOf('<div id="results">');
  const cta = html.indexOf('<div class="cta-box">', results);
  const related = html.indexOf('<div class="internal-links">', results);
  const reset = html.indexOf('<button class="reset-btn"', results);
  const footer = html.indexOf('<footer');
  assert.ok(nav >= 0 && nav < links[0].index && links[0].index < navEnd, 'Preserve nav CTA');
  assert.ok(heroSub < heroCta && heroCta < links[1].index && links[1].index < tool, 'Early CTA follows example explanation and precedes free tool');
  assert.ok(step3 < links[2].index && links[2].index < analyse, 'Preserve original note CTA in the hidden step');
  assert.ok(results < cta && cta < links[3].index && links[3].index < related && related < reset, 'Result CTA precedes related links, reset remains after both');
  assert.ok(footer < links[4].index, 'Preserve footer CTA');
  assert.ok(html.includes('Check your recitation on Android</a>') && html.includes('Free to start. AI feedback complements a qualified teacher.'), 'Truthful Android CTA');
  assert.ok(html.includes('This page does not listen to your recitation.'), 'Example-only disclaimer remains');
  const eventNames = [...html.matchAll(/data-ga-event="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(eventNames.join(','), 'tajweed_checker_note_app_click,tajweed_mistakes_checker_play_store_click_2,tajweed_mistakes_checker_play_store_click_3', 'Existing GA events unchanged; no new event');
  assert.ok(html.includes('min-height: 48px; max-width: 100%;') && html.includes('.hero-practice a { width: 100%; }'), 'Mobile full-width tap target');
  assert.ok(vercel.rewrites.some(r=>r.source==='/tajweed-mistakes-checker' && r.destination==='/tajweed-mistakes-checker.html'), 'Existing public route unchanged');
}

const root = path.resolve(__dirname, '..');
verifyCheckerLanding(
  fs.readFileSync(path.join(root, 'tajweed-mistakes-checker.html'), 'utf8'),
  JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')),
);
console.log('Tajweed checker landing CTA and attribution checks passed');
