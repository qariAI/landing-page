const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function verifyQalqalahLanding(html, vercel) {
  const links = [...html.matchAll(/href="(https:\/\/play\.google\.com\/store\/apps\/details\?[^"]+)"/g)];
  const positions = ['nav', 'body_early', 'body_end', 'footer'];
  assert.equal(links.length, positions.length, 'One tagged link per intended CTA');
  links.forEach((match, i) => {
    const expectedReferrer = 'utm_source=qariai.app&utm_medium=web&utm_campaign=seo_qalqalah_explained&utm_content=' + positions[i];
    const expectedHref = 'https://play.google.com/store/apps/details?id=app.qari.ai&amp;referrer=' + encodeURIComponent(expectedReferrer);
    assert.equal(match[1], expectedHref, positions[i] + ': preserve store package and fixed campaign labels');
    assert.equal(decodeURIComponent(match[1].split('&amp;referrer=')[1]), expectedReferrer, 'Exactly one decoding pass');
  });
  const hero = html.indexOf('<h1>');
  const lead = html.indexOf('<p class="lead">');
  const early = html.indexOf('<div class="qalqalah-practice">');
  const definition = html.indexOf('<h2>What are the qalqalah letters?</h2>');
  const nav = html.indexOf('<nav class="sn"');
  const navEnd = html.indexOf('</nav>', nav);
  const bodyEnd = html.indexOf('<div class="cta-box">');
  const footer = html.indexOf('<footer');
  assert.ok(nav >= 0 && nav < links[0].index && links[0].index < navEnd, 'Existing nav CTA remains in nav');
  assert.ok(hero >= 0 && hero < lead && lead < early, 'New CTA follows the educational opening');
  assert.ok(early < links[1].index && links[1].index < definition, 'New CTA precedes first section');
  assert.ok(bodyEnd < links[2].index && links[2].index < footer && footer < links[3].index, 'End and footer CTA positions remain intact');
  assert.ok(html.includes('Try QariAI on Android</a>') && html.includes('Free to start; practice alongside a qualified teacher.'), 'Clear platform, free start, teacher complement');
  assert.ok(html.includes('.qalqalah-practice .cta-primary{min-height:48px;max-width:100%;') && html.includes('@media(max-width:600px){.qalqalah-practice .cta-primary{width:100%}}'), 'Mobile style has full-width tap target');
  assert.ok(vercel.rewrites.some(r => r.source === '/learn/qalqalah-explained' && r.destination === '/qalqalah-explained.html'), 'Public route still maps to this file');
}

const root = path.resolve(__dirname, '..');
verifyQalqalahLanding(
  fs.readFileSync(path.join(root, 'qalqalah-explained.html'), 'utf8'),
  JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')),
);
console.log('Qalqalah landing CTA and attribution checks passed');
