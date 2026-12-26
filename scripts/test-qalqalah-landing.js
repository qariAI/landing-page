const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const entries = [
  { file: 'qalqalah-explained.html', route: '/learn/qalqalah-explained', campaign: 'seo_qalqalah_explained', section: 'What are the qalqalah letters?', title: 'Qalqalah Letters Chart: Qutb Jadd Trick, Bounce Levels and Mistakes | QariAI' },
  { file: 'what-is-qalqalah.html', route: '/learn/what-is-qalqalah', campaign: 'seo_what_is_qalqalah', section: 'Qalqalah in one minute', title: 'What Is Qalqalah? Meaning, Rules and Types in Tajweed | QariAI' },
];
const play = 'https://play.google.com/store/apps/details?id=app.qari.ai';
const browserPath = '/tajweed-mistakes-checker';
const faqEnding = 'Record yourself and compare, or use the QariAI Android app for AI recitation feedback.';
let checks = 0;
function check(value, description) { assert.ok(value, description); checks++; }
function equal(actual, expected, description) { assert.equal(actual, expected, description); checks++; }

function verifyQalqalahLanding(html, entry, vercel) {
  const { file, route, campaign, section, title } = entry;
  const label = file + ': ';
  equal(html.match(/<title>([^<]+)<\/title>/)[1], title, label + 'SEO title retained');
  check(html.includes('<link rel="canonical" href="https://qariai.app' + route + '">'), label + 'canonical retained');
  check(vercel.rewrites.some(r => r.source === route && r.destination === '/' + file), label + 'public route retained');

  const cta = html.match(/<div class="qalqalah-practice">([\s\S]*?)<\/div>\s*<\/div>/);
  check(cta, label + 'early contextual CTA exists');
  const lead = html.indexOf('<p class="lead">');
  const firstSection = html.indexOf('<h2>' + section + '</h2>');
  check(lead > html.indexOf('<h1>') && cta.index > lead && firstSection > cta.index, label + 'CTA below answer, before first guide section');
  check(cta[0].includes('it does not listen to your recitation'), label + 'browser limitation explicit');
  const ctaLinks = [...cta[0].matchAll(/<a class="([^"]+)" href="([^"]+)"[^>]*>([^<]+)<\/a>/g)];
  equal(ctaLinks.length, 2, label + 'two distinct choices');
  equal(ctaLinks[0][1], 'qalqalah-practice__browse', label + 'browser choice primary');
  equal(ctaLinks[0][2], browserPath, label + 'free tool destination');
  equal(ctaLinks[0][3], 'Browse common mistakes (free)', label + 'browser action describes the tool');
  equal(ctaLinks[1][1], 'qalqalah-practice__app', label + 'Android choice separate');
  equal(ctaLinks[1][3], 'Get recitation feedback on Android', label + 'Android platform explicit');
  check(!/<script|data-ga-event=/i.test(cta[0]), label + 'no new tracking scripts or explicit analytics events');

  const links = [...html.matchAll(/href="(https:\/\/play\.google\.com\/store\/apps\/details\?[^"]+)"/g)];
  const positions = ['nav', 'body_early', 'body_end', 'footer'];
  equal(links.length, positions.length, label + 'one Play link per CTA');
  for (const [i, placement] of positions.entries()) {
    const expectedRef = 'utm_source=qariai_web&utm_medium=qalqalah_guide&utm_campaign=' + campaign + '&utm_content=' + placement;
    equal(links[i][1], play + '&amp;referrer=' + encodeURIComponent(expectedRef), label + placement + ': exact tagged href');
    // Decode HTML separator, then URLSearchParams once: no double encoding or extra identifiers.
    const params = new URL(links[i][1].replace('&amp;', '&')).searchParams;
    equal(params.get('id'), 'app.qari.ai', label + placement + ': Play package');
    equal(params.get('referrer'), expectedRef, label + placement + ': decoded campaign/placement');
    equal([...params.keys()].join(','), 'id,referrer', label + placement + ': no extra query keys');
  }
  const navStart = html.indexOf('<nav class="sn"');
  const navEnd = html.indexOf('</nav>', navStart);
  const bodyEnd = html.indexOf('<div class="cta-box">');
  const footer = html.indexOf('<footer');
  check(navStart >= 0 && navStart < links[0].index && links[0].index < navEnd, label + 'original nav position');
  check(cta.index < links[1].index && links[1].index < firstSection, label + 'new early position');
  check(bodyEnd < links[2].index && links[2].index < footer && footer < links[3].index, label + 'original end and footer positions');
  check(html.includes('min-height:48px;max-width:100%'), label + 'tap target');
  check(html.includes('white-space:normal;overflow-wrap:anywhere;line-height:1.4'), label + 'long label can wrap');
  check(html.includes('@media(max-width:600px){.qalqalah-practice__links a{width:100%}}'), label + 'full-width narrow-screen buttons');
  check(html.includes('.qalqalah-practice__links a:focus-visible{outline:3px solid var(--emerald3);outline-offset:3px}'), label + 'keyboard focus outline');

  check(!/Our free checker detects|free tajweed mistakes checker<\/a> to hear|use the QariAI tajweed checker for feedback|using a tajweed checker helps you hear/i.test(html), label + 'known misleading browser microphone claims removed');
  check(html.includes('Practise Qalqalah on Android'), label + 'bottom app CTA clarified');
  const faqs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(m => JSON.parse(m[1])).find(schema => schema['@type'] === 'FAQPage');
  check(faqs, label + 'valid FAQPage JSON-LD');
  const practice = faqs.mainEntity.find(q => /How do I practise/i.test(q.name));
  check(practice && practice.acceptedAnswer.text.endsWith(faqEnding), label + 'schema practice answer corrected');
  check(html.includes('<p>' + practice.acceptedAnswer.text + '</p></details>'), label + 'visible FAQ matches structured answer');
}
function verifyShared(vercel, checkerHtml) {
  check(vercel.rewrites.some(r => r.source === browserPath && r.destination === '/tajweed-mistakes-checker.html'), 'Browser checker route retained');
  check(checkerHtml.includes('This page does not listen to your recitation.'), 'Browser checker microphone limitation confirmed');
  check(checkerHtml.includes('Qalqalah — الدَّال'), 'Browser checker has a real Al-Ikhlas Qalqalah example');
}
function count() { return checks; }
module.exports = { entries, verifyQalqalahLanding, verifyShared, count };

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  for (const entry of entries) verifyQalqalahLanding(fs.readFileSync(path.join(root, entry.file), 'utf8'), entry, vercel);
  verifyShared(vercel, fs.readFileSync(path.join(root, 'tajweed-mistakes-checker.html'), 'utf8'));
  console.log(checks + ' Qalqalah landing truthfulness, CTA and attribution checks passed');
}
