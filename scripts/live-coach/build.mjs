// Live coach homepage: hero 10-second Tajweed check, trust strip, 3-step daily loop.
//   node scripts/live-coach/build.mjs
// First run migrates the 6 homepages (moves the existing, already-translated feature cards
// and the Idris / Build-a-word demo into the loop). Later runs only refresh the generated
// parts between <!-- lc:NAME --> markers plus the inlined lc.css / lc.js.
import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { FILES, S } from './strings.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const CSS = readFileSync(resolve(here, 'lc.css'), 'utf8');
const JS = readFileSync(resolve(here, 'lc.js'), 'utf8');
const AYAH = ['ٱهْدِنَا', 'ٱلصِّرَٰطَ', 'ٱلْمُسْتَقِيمَ']; // Al-Fātiḥah 1:6, same text as the existing demo
const PLAY = 'https://play.google.com/store/apps/details?id=app.qari.ai';

const fail = (L, what) => { throw new Error(`${L}: ${what} not found`); };
const strip = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/\s+/g, ' ').trim();

// Index just past the </div> that closes the <div ...> starting at `start`.
function divEnd(html, start) {
  const re = /<div\b|<\/div>/g; re.lastIndex = start; let d = 0, m;
  while ((m = re.exec(html))) { d += m[0] === '</div>' ? -1 : 1; if (!d) return re.lastIndex; }
  throw new Error('unbalanced div');
}
function cut(html, startStr, L) { const s = html.indexOf(startStr); if (s < 0) fail(L, startStr); return [s, divEnd(html, s)]; }
const mark = (n, body) => `<!-- lc:${n} -->${body}<!-- /lc:${n} -->`;
function putMark(html, n, body) {
  const a = `<!-- lc:${n} -->`, b = `<!-- /lc:${n} -->`, i = html.indexOf(a), j = html.indexOf(b);
  if (i < 0 || j < 0) throw new Error(`marker ${n} missing`);
  return html.slice(0, i) + mark(n, body) + html.slice(j + b.length);
}

const ICON = {
  mic: '<svg class="lc-mi" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0014 0M12 17v5"/></svg>',
  stop: '<svg class="lc-stop" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>',
  ring: '<svg class="lc-ring" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="44"/></svg>',
  play: '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
  star: '<svg class="lc-star" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2l-5.9 3.3 1.4-6.6-5-4.5 6.6-.7z" fill="currentColor"/></svg>',
  lock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10.5" rx="2.5"/><path d="M8 10.5V7a4 4 0 018 0v3.5"/></svg>',
  arrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

function trust(t, d) {
  return `
          <ul class="lc-trust">
            <li>${ICON.star}<span>${d.rating}</span></li>
            <li>${d.qfSvg}<span>${d.qf}</span></li>
            <li>${ICON.lock}<span>${t.privacy}</span></li>
          </ul>
          <p class="lc-plat">${d.plat}</p>
          `;
}

function check(t, d) {
  const wave = '<span></span>'.repeat(28);
  const w = AYAH.map((x, i) => `<button type="button" class="lc-w" data-i="${i}" disabled>${x}</button>`).join(' ');
  return `<div id="demo" class="lx-device lc" data-state="idle" aria-label="${t.top}">
          <div class="lx-screen">
            <div class="lx-screen__top"><span class="lx-pill lc-pill">${t.pill}</span><span>${t.top}</span></div>
            <div class="lc-body">
              <div class="lx-rc lc-stage">
                <span class="lx-rc__ref">${t.ref}</span>
                <p class="lx-ar lc-ayah" lang="ar" dir="rtl">${w}</p>
                <div class="lx-wave lc-wave" id="lc-wave" aria-hidden="true">${wave}</div>
                <button type="button" class="lx-mic lc-mic" id="lc-mic" aria-pressed="false" aria-label="${t.micLabel}">${ICON.ring}${ICON.mic}${ICON.stop}</button>
                <p class="lx-rc__hint" id="lc-hint" aria-live="polite">${t.hint0}</p>
              </div>
              <button type="button" class="lc-sample" id="lc-sample"><span class="lc-play">${ICON.play}</span>${t.sample}</button>
              <div class="lx-card lc-res" id="lc-res" hidden>
                <div class="lx-res__head"><b>${t.resHead}</b><span>${t.badge}</span></div>
                <div id="lc-detail" aria-live="polite"></div>
              </div>
              <div class="lc-after" id="lc-after" hidden>
                <a class="lx-btn lx-btn--primary" href="${PLAY}&amp;referrer=utm_source%3Dqariai.app%26utm_medium%3Dhomepage_${d.lang}%26utm_content%3Dhero_check" data-ga-event="hero_check_play_store_click">${t.cta}</a>
                <button type="button" class="lx-link" id="lc-again">${t.again}</button>
              </div>
              <p class="lx-note">${t.note}</p>
            </div>
          </div>
        </div>`;
}

function loopHead(t, d) {
  const step = (n) => `<button type="button" class="lc-step" role="tab" id="lc-s${n}" aria-controls="lc-p${n}" aria-selected="${n === 1}"${n === 1 ? '' : ' tabindex="-1"'}><b>${n}</b><span><strong>${t['s' + n]}</strong><small>${t['d' + n]}</small></span></button>`;
  return `
      <div class="lx-head">
        <span class="lx-eyebrow">${t.loopEyebrow}</span>
        <h2 id="new-title" class="lx-h2">${t.loopH2}</h2>
        <p class="lx-sub">${t.loopSub}</p>
      </div>
      <div class="lc-steps" id="features" role="tablist" aria-label="${t.loopAria}">${[1, 2, 3].map(step).join('')}</div>
      `;
}
const nextBtn = (t, n) => mark(`next${n}`, `<button type="button" class="lc-next" data-go="lc-s${n}">${t.next.replace('{s}', t['s' + n])}${ICON.arrow}</button>`);

function migrate(L, html) {
  const t = S[L], d = { lang: L };
  d.lang = (html.match(/utm_medium%3Dhomepage_(\w+)%26utm_content%3Dhero/) || fail(L, 'hero utm'))[1];

  // Hero copy: eyebrow, lede, trust strip
  const copyAt = html.indexOf('<div class="lx-hero__copy">'); if (copyAt < 0) fail(L, 'hero copy');
  const eb = /<span class="lx-eyebrow">[^<]*<\/span>/g; eb.lastIndex = copyAt; const em = eb.exec(html) || fail(L, 'eyebrow');
  html = html.slice(0, em.index) + mark('eyebrow', `<span class="lx-eyebrow">${t.eyebrow}</span>`) + html.slice(em.index + em[0].length);
  const lede = html.match(/<p class="lx-lede">[\s\S]*?<\/p>/) || fail(L, 'lede');
  d.idris = (lede[0].match(/<b class="lx-who">[^<]*<\/b>/) || fail(L, 'idris'))[0];
  html = html.replace(lede[0], () => mark('lede', `<p class="lx-lede">${t.lede.replace('{idris}', d.idris)}</p>`));
  const micro = html.match(/<ul class="lx-micro">([\s\S]*?)<\/ul>/) || fail(L, 'micro');
  const lis = [...micro[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => strip(m[1]));
  if (lis.length < 3) fail(L, 'micro items');
  d.plat = `${lis[0]} · ${lis[1]}`; d.rating = lis[2];
  const qf = html.match(/<p class="lx-qf">(<svg[\s\S]*?<\/svg>)<span>([\s\S]*?)<\/span><\/p>/) || fail(L, 'quran.com badge');
  d.qfSvg = qf[1]; d.qf = qf[2];
  const a = html.indexOf(micro[0]), b = html.indexOf(qf[0]) + qf[0].length;
  html = html.slice(0, a) + mark('trust', trust(t, d)) + html.slice(b);

  // Hero device -> 10-second check; keep the Idris + Build-a-word tabs for step 2
  const [ds, de] = cut(html, '<div id="demo" class="lx-device"', L);
  const dev = html.slice(ds, de);
  d.pill = strip((dev.match(/<span class="lx-pill"><i><\/i>([^<]*)<\/span>/) || fail(L, 'pill'))[1]);
  const tabBtn = (id) => (dev.match(new RegExp(`<button class="lx-tab"[^>]*id="${id}"[\\s\\S]*?</button>`)) || fail(L, id))[0];
  const panel = (id) => { const [s, e] = cut(dev, `<div class="lx-panel" role="tabpanel" id="${id}"`, L); return dev.slice(s, e); };
  const t2 = tabBtn('lx-t2').replace('aria-selected="false" tabindex="-1"', 'aria-selected="true"');
  const t3 = tabBtn('lx-t3'), p2 = panel('lx-p2').replace(/(id="lx-p2" aria-labelledby="lx-t2") hidden/, '$1'), p3 = panel('lx-p3');
  const tablistLabel = (dev.match(/<div class="lx-tabs" role="tablist" aria-label="([^"]*)"/) || fail(L, 'tablist'))[1];
  html = html.slice(0, ds) + mark('check', check(t, d)) + html.slice(de);

  // What's new + How it works -> daily loop
  const ws = html.indexOf("<!-- ══ WHAT'S NEW ══ -->"), we = html.indexOf('<!-- ══ TESTIMONIALS ══ -->');
  if (ws < 0 || we < 0) fail(L, 'features sections');
  const old = html.slice(ws, we);
  const art = (cls) => [...old.matchAll(new RegExp(`<article class="lx-b ${cls}">[\\s\\S]*?</article>`, 'g'))].map((m) => m[0]);
  const hero = art('lx-b--hero'), side = art('lx-b--side'), wide = art('lx-b--wide'), sm = art('lx-b--sm');
  if (hero.length !== 1 || side.length !== 2 || wide.length !== 2 || sm.length !== 3) fail(L, 'feature cards');
  const tabsMini = `<div class="lc-mini"><div class="lx-device"><div class="lx-screen">
              <div class="lx-tabs" role="tablist" aria-label="${tablistLabel}">
              ${t2}
              ${t3}
              </div>
            ${p2}
            ${p3}
          </div></div></div>`;
  const moreTabs = sm.map((x, i) => {
    const h3 = strip((x.match(/<h3>([\s\S]*?)<\/h3>/) || fail(L, 'h3'))[1]);
    const tag = (x.match(/<span class="lx-tag">([^<]*)<\/span>/) || [])[1];
    return `<button type="button" class="lc-mt" role="tab" id="lc-mt${i + 1}" aria-controls="lc-m${i + 1}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${h3}${tag ? ` <i>${tag}</i>` : ''}</button>`;
  }).join('');
  const morePanels = sm.map((x, i) => `<div class="lc-mp" role="tabpanel" id="lc-m${i + 1}" aria-labelledby="lc-mt${i + 1}"${i ? ' hidden' : ''}>${x}</div>`).join('\n        ');
  const loop = `<!-- ══ DAILY LOOP (live coach, 2026-12-15) ══ -->
  <section id="whats-new" class="lx lx-sec lx-pattern lc-loop" aria-labelledby="new-title">
    <div class="lx-wrap">
      ${mark('loophead', loopHead(t, d))}
      <div class="lc-panel lc-panel--1" role="tabpanel" id="lc-p1" aria-labelledby="lc-s1" tabindex="0">
        <div class="lc-g1">
        ${hero[0]}
        <div class="lc-col">
        ${side[0]}
        ${side[1]}
        </div>
        </div>
        ${nextBtn(t, 2)}
      </div>
      <div class="lc-panel lc-panel--2" role="tabpanel" id="lc-p2" aria-labelledby="lc-s2" tabindex="0" hidden>
        <div class="lc-g2">
        ${wide[0]}
        ${tabsMini}
        </div>
        ${nextBtn(t, 3)}
      </div>
      <div class="lc-panel lc-panel--3" role="tabpanel" id="lc-p3" aria-labelledby="lc-s3" tabindex="0" hidden>
        ${wide[1]}
      </div>
      <div class="lc-more">
        ${mark('more', `<h3 class="lc-more__t">${t.more}</h3>`)}
        <div class="lc-more__tabs" role="tablist" aria-label="${t.moreAria}">${moreTabs}</div>
        ${morePanels}
      </div>
    </div>
  </section>

  `;
  html = html.slice(0, ws) + loop + html.slice(we);

  // Old Recite tab JS goes (its elements are gone); Idris / Build-a-word JS stays.
  const js1 = html.indexOf('  /* ---- Tab 1: analysis result (example) ---- */'), js2 = html.indexOf('  /* ---- Roots catalogue');
  if (js1 < 0 || js2 < js1) fail(L, 'tab 1 js');
  html = html.slice(0, js1) + html.slice(js2);

  html = html.replace('</head>', () => `<style id="lc-css"></style>\n<!-- lc:data ${JSON.stringify(d).replace(/--/g, '\\u002d\\u002d')} -->\n</head>`);
  html = html.replace('<div class="lx-sb" id="lx-sb"', () => '<script id="lc-js"></script>\n<div class="lx-sb" id="lx-sb"');
  return html;
}

function refresh(L, html) {
  const t = S[L];
  const d = JSON.parse((html.match(/<!-- lc:data (\{[\s\S]*?\}) -->/) || fail(L, 'lc:data'))[1]);
  html = putMark(html, 'eyebrow', `<span class="lx-eyebrow">${t.eyebrow}</span>`);
  html = putMark(html, 'lede', `<p class="lx-lede">${t.lede.replace('{idris}', d.idris)}</p>`);
  html = putMark(html, 'trust', trust(t, d));
  html = putMark(html, 'check', check(t, d));
  html = putMark(html, 'loophead', loopHead(t, d));
  html = putMark(html, 'more', `<h3 class="lc-more__t">${t.more}</h3>`);
  for (const n of [2, 3]) html = putMark(html, `next${n}`, nextBtn(t, n).replace(/^<!-- lc:next\d -->|<!-- \/lc:next\d -->$/g, ''));
  const strs = Object.fromEntries(Object.entries(t).filter(([k]) => !/^(pill|eyebrow|lede|privacy|loop|s\d|d\d|next|more)/.test(k)));
  html = html.replace(/<style id="lc-css">[\s\S]*?<\/style>/, () => `<style id="lc-css">\n${CSS}</style>`);
  html = html.replace(/<script id="lc-js">[\s\S]*?<\/script>/, () => `<script id="lc-js">\nwindow.LC_T=${JSON.stringify(strs)};\n${JS}</script>`);
  return html;
}

for (const [L, f] of Object.entries(FILES)) {
  const p = resolve(root, f);
  let html = readFileSync(p, 'utf8');
  if (!html.includes('<!-- lc:data ')) html = migrate(L, html);
  html = refresh(L, html);
  writeFileSync(p, html);
  console.log('built', f);
}
