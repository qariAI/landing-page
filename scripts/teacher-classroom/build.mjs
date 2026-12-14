// Builds the "For teachers" pages (6 languages) from strings.mjs.
//   node scripts/teacher-classroom/build.mjs
import { writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { LANGS, SLUGS, HOMES, LANG_NAMES, PAGES } from './strings.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SITE = 'https://qariai.app';
const PLAY = 'https://play.google.com/store/apps/details?id=app.qari.ai';
const IMG_V = '20261214';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const file = (L) => `${SLUGS[L].slice(1)}.html`;

const CSS = `
:root{--green:#0b6e52;--deep:#123829;--gold:#be8a2c;--cream:#f4efe4;--paper:#fffdf8;--ink:#17251e;--muted:#59665e;--line:rgba(18,56,41,.11)}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{font-family:'Inter',sans-serif;background:var(--cream);color:var(--ink);-webkit-font-smoothing:antialiased}
a{color:inherit}img{display:block;max-width:100%}
.shell{width:min(1180px,calc(100% - 40px));margin:0 auto}
.nav{position:sticky;top:0;z-index:30;background:rgba(255,253,248,.94);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.nav__inner{height:72px;display:flex;align-items:center;justify-content:space-between;gap:24px}
.nav__links{display:flex;align-items:center;gap:24px;font-size:14px;font-weight:650;color:#4f5d54}
.nav__links a{text-decoration:none}
.button{display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:14px 22px;border-radius:999px;text-decoration:none;font-size:14px;font-weight:800;transition:.2s ease;border:0;cursor:pointer;font-family:inherit}
.button--solid{background:var(--green);color:#fff;box-shadow:0 13px 28px rgba(11,110,82,.23)}
.button--solid:hover{transform:translateY(-2px);background:#095e47}
.button--ghost{background:rgba(255,255,255,.65);border:1px solid rgba(18,56,41,.16);color:var(--deep)}
.hero{padding:88px 0 82px;overflow:hidden}
.hero__grid{display:grid;grid-template-columns:minmax(0,1.06fr) minmax(360px,.72fr);gap:clamp(48px,8vw,104px);align-items:center}
.eyebrow{display:inline-flex;align-items:center;gap:9px;padding:8px 13px;border:1px solid rgba(11,110,82,.14);border-radius:999px;background:rgba(11,110,82,.08);color:var(--green);font-size:11px;font-weight:850;letter-spacing:.09em;text-transform:uppercase;margin-bottom:22px}
.eyebrow::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 5px rgba(190,138,44,.13)}
h1,h2,h3{font-family:'Spectral',serif;color:var(--deep)}
h1{font-size:clamp(3.2rem,6vw,5.9rem);line-height:.93;letter-spacing:-.05em;max-width:760px;margin-bottom:25px}
h1 em{display:block;color:var(--gold);font-weight:700}
.hero__lede{max-width:620px;font-size:clamp(1.02rem,1.6vw,1.22rem);line-height:1.67;color:#48564d;margin-bottom:30px}
.hero__actions{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:25px}
.hero__proof{display:flex;flex-wrap:wrap;gap:10px 18px;color:#647168;font-size:12.5px;font-weight:700}
.hero__proof span{display:inline-flex;align-items:center;gap:8px}.hero__proof span::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--green);opacity:.55}
.phone-wrap{position:relative;display:flex;flex-direction:column;align-items:center}
.phone-wrap::before{content:"";position:absolute;width:480px;height:480px;border-radius:50%;background:radial-gradient(circle,rgba(190,138,44,.18),rgba(11,110,82,.08) 45%,transparent 70%);top:8%;left:50%;transform:translateX(-50%)}
.phone{position:relative;width:min(330px,86vw);padding:9px;border-radius:42px;background:#111a16;box-shadow:0 36px 80px rgba(18,56,41,.26);transform:rotate(1.2deg)}
.phone img,.screen-card img{width:100%;height:auto;aspect-ratio:360/760;object-fit:cover;object-position:top;border-radius:34px;background:#f7f4ec}
.preview{position:relative;margin-top:22px;font-size:11.5px;font-weight:650;color:#7a857d;text-align:center}
.truth-strip{background:var(--deep);color:#fffdf8;padding:28px 0}
.truth-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:rgba(255,255,255,.13)}
.truth{background:var(--deep);padding:9px 28px;display:flex;gap:14px;align-items:center}
.truth b{display:grid;place-items:center;width:36px;height:36px;flex:0 0 36px;border-radius:50%;background:rgba(255,255,255,.1);color:#f1d692}
.truth b svg{width:18px;height:18px}
.truth strong{display:block;font-size:14px;margin-bottom:3px}
.truth span{font-size:12px;color:rgba(255,253,248,.62)}
.section{padding:100px 0}.section--paper{background:var(--paper)}.section--soft{background:#ede6d7}
.section-head{max-width:780px;margin:0 auto 52px;text-align:center}
.kicker{display:block;color:var(--green);font-size:12px;font-weight:850;letter-spacing:.1em;text-transform:uppercase;margin-bottom:13px}
h2{font-size:clamp(2.35rem,4.5vw,4.1rem);line-height:1.02;letter-spacing:-.04em;margin-bottom:18px}
.section-head p{font-size:16px;line-height:1.7;color:var(--muted)}
.ben{display:grid;grid-template-columns:repeat(2,1fr);gap:18px}
.ben article{position:relative;background:#fff;border:1px solid var(--line);border-radius:26px;padding:32px 32px 30px;box-shadow:0 16px 42px rgba(18,56,41,.055);overflow:hidden}
.ben article:first-child{background:var(--deep);border-color:var(--deep)}
.ben article:first-child h3{color:#fffdf8}.ben article:first-child p{color:rgba(255,253,248,.72)}
.ben article:first-child .ben__ic{background:rgba(255,255,255,.1);color:#f1d692}
.ben__ic{display:grid;place-items:center;width:48px;height:48px;border-radius:15px;background:rgba(11,110,82,.09);color:var(--green);margin-bottom:22px}
.ben__ic svg{width:24px;height:24px}
.ben h3{font-size:1.6rem;line-height:1.15;margin-bottom:10px}
.ben p{color:var(--muted);font-size:15px;line-height:1.66;max-width:460px}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.step{background:#fff;border:1px solid var(--line);border-radius:24px;padding:28px;box-shadow:0 16px 42px rgba(18,56,41,.055)}
.step__number{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:var(--deep);color:#f1d692;font-weight:850;margin-bottom:24px}
.step h3{font-size:1.42rem;line-height:1.15;margin-bottom:10px}
.step p{color:var(--muted);font-size:14px;line-height:1.64}
.feature{display:grid;grid-template-columns:minmax(320px,.75fr) minmax(0,1.25fr);gap:clamp(48px,8vw,110px);align-items:center}
.feature--flip .screen-card{order:2}
.screen-card{position:relative;width:min(330px,88%);margin:0 auto;padding:9px;border-radius:42px;background:#111a16;box-shadow:0 28px 65px rgba(18,56,41,.22)}
.screen-card img{border-radius:33px}
.feature-copy h2{max-width:650px}
.feature-copy>p{font-size:17px;line-height:1.72;color:var(--muted);margin-bottom:26px;max-width:650px}
.checks{display:grid;gap:12px;list-style:none}
.checks li{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border:1px solid var(--line);border-radius:15px;background:rgba(255,255,255,.55);font-size:14px;line-height:1.5;color:#35463c}
.checks li::before{content:"✓";display:grid;place-items:center;width:23px;height:23px;flex:0 0 23px;border-radius:50%;background:var(--green);color:#fff;font-size:12px;font-weight:900}
.safe{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.safe article{border-radius:24px;padding:30px;border:1px solid var(--line);background:#fff}
.safe article:first-child{background:var(--deep);color:#fffdf8}
.safe h3{font-size:1.45rem;line-height:1.2;margin-bottom:12px}
.safe article:first-child h3{color:#fffdf8}
.safe p{font-size:14.5px;line-height:1.68;color:var(--muted)}
.safe article:first-child p{color:rgba(255,253,248,.72)}
.teacher{padding:42px;border-radius:28px;background:linear-gradient(135deg,#fffdf8,#f6eddc);border:1px solid var(--line);display:grid;grid-template-columns:1fr auto;gap:36px;align-items:center}
.teacher h2{font-size:clamp(2rem,3.8vw,3.3rem)}
.teacher p{max-width:790px;color:var(--muted);line-height:1.72;font-size:15px}
.pilot{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:clamp(36px,6vw,80px);align-items:start}
.pilot__copy p{font-size:17px;line-height:1.72;color:var(--muted)}
.pilot__mail{margin-top:22px;font-size:14px;color:var(--muted)}
.pilot__mail a{color:var(--green);font-weight:750}
.form{background:#fff;border:1px solid var(--line);border-radius:26px;padding:30px;box-shadow:0 20px 50px rgba(18,56,41,.07);display:grid;gap:16px}
.form .row{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.form label{display:block;font-size:12.5px;font-weight:750;color:var(--deep);margin-bottom:7px}
.form input,.form select,.form textarea{width:100%;font:inherit;font-size:15px;color:var(--ink);background:#fbf8f1;border:1px solid rgba(18,56,41,.16);border-radius:13px;padding:12px 14px;outline:none}
.form input:focus,.form select:focus,.form textarea:focus{border-color:var(--green);box-shadow:0 0 0 3px rgba(11,110,82,.14);background:#fff}
.form textarea{resize:vertical;min-height:96px}
.form .button{width:100%;padding:16px}
.form .button[disabled]{opacity:.6;cursor:default;transform:none}
.hp{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
.msg{font-size:14px;line-height:1.55;color:var(--muted);min-height:1px}
.msg.err{color:#9a3412}.msg.err a{color:#9a3412;font-weight:750}
.ok{display:none;background:#e3f1eb;border:1px solid rgba(11,110,82,.2);border-radius:20px;padding:28px;color:var(--deep);font-size:16px;line-height:1.6;font-weight:650}
.faq{max-width:860px;margin:0 auto;display:grid;gap:12px}
details{background:#fff;border:1px solid var(--line);border-radius:17px;padding:0 21px}
summary{cursor:pointer;list-style:none;padding:20px 0;padding-inline-end:34px;font-weight:750;color:var(--deep);position:relative}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";position:absolute;inset-inline-end:2px;top:15px;color:var(--green);font-size:25px;font-weight:500}
details[open] summary::after{content:"–"}
details p{padding:0 0 21px;color:var(--muted);font-size:14px;line-height:1.68}
.final{padding:94px 0;text-align:center;background:var(--deep);color:#fff;position:relative;overflow:hidden}
.final::before{content:"";position:absolute;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,rgba(190,138,44,.22),transparent 70%);top:-330px;right:-120px}
.final .shell{position:relative}
.final h2{color:#fffdf8;max-width:760px;margin:0 auto 17px}
.final p{color:rgba(255,253,248,.68);max-width:620px;margin:0 auto 28px;line-height:1.65}
.final .button{background:#fffdf8;color:var(--deep)}
footer{background:#0d1712;color:rgba(255,255,255,.54);padding:34px 0}
.footer-inner{display:flex;justify-content:space-between;align-items:center;gap:24px;font-size:12.5px;flex-wrap:wrap}
.footer-links{display:flex;gap:18px}.footer-links a,.lang-row a{text-decoration:none}
.lang-row{font-size:.8rem;color:#94a3b8}
[dir=rtl] .eyebrow,[dir=rtl] .kicker{letter-spacing:0;text-transform:none;font-size:13px}
[dir=rtl] h1,[dir=rtl] h2,[dir=rtl] h3{letter-spacing:0;line-height:1.45}
[dir=rtl] h1{font-size:clamp(2.6rem,5.2vw,4.6rem);line-height:1.3}
[dir=rtl] p,[dir=rtl] li{line-height:2}
[dir=rtl] .phone{transform:rotate(-1.2deg)}
@media(max-width:900px){.hero__grid,.feature,.pilot,.ben{grid-template-columns:1fr}.hero__grid,.feature{text-align:center}.hero__lede{margin-inline:auto}.hero__actions,.hero__proof{justify-content:center}.phone-wrap{margin-top:25px}.truth-grid,.steps,.safe{grid-template-columns:1fr}.truth-grid{gap:0}.truth{border-bottom:1px solid rgba(255,255,255,.1)}.feature-copy>p{margin-inline:auto}.checks{text-align:start}.feature--flip .screen-card{order:0}.teacher{grid-template-columns:1fr;text-align:center}.nav__links a:not(.button){display:none}}
@media(max-width:580px){.shell{width:min(100% - 28px,1180px)}.nav__links{gap:0}.nav__links .button{padding:11px 15px;font-size:12px;width:auto}.hero{padding:56px 0 64px}.hero__grid{gap:30px}h1{font-size:clamp(2.7rem,13vw,4rem)}[dir=rtl] h1{font-size:clamp(2.3rem,11vw,3.4rem)}h2{font-size:clamp(2rem,9vw,2.6rem)}.hero__actions{display:grid}.button{width:100%}.section{padding:72px 0}.steps{gap:12px}.step{padding:24px}.ben article{padding:26px 22px}.ben h3{font-size:1.4rem}.teacher{padding:28px 22px}.form{padding:22px}.form .row{grid-template-columns:1fr}.footer-inner{flex-direction:column;text-align:center}.footer-links{flex-wrap:wrap;justify-content:center}.hero__proof{display:grid;gap:6px}}
`;

const ICONS = {
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"/></svg>',
  wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h2M6 8v8M10 4v16M14 7v10M18 10v4M22 12h0"/></svg>',
  task: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  ear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 14v-2a9 9 0 0118 0v2"/><path d="M21 15a2 2 0 01-2 2h-1v-5h3zM3 15a2 2 0 002 2h1v-5H3z"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
  rise: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
};

function build(L) {
  const p = PAGES[L];
  const rtl = L === 'ar' || L === 'ur';
  const url = SITE + SLUGS[L];
  const img = (n) => `/images/teachers/${L}-${n}.webp?v=${IMG_V}`;
  const opts = (arr) => `<option value="">${esc(p.choose)}</option>` + arr.map((o) => `<option>${esc(o)}</option>`).join('');
  const feature = (n, k, h, para, checks, flip, soft) => `
    <section class="section ${soft ? 'section--soft' : 'section--paper'}">
      <div class="shell feature${flip ? ' feature--flip' : ''}">
        <div class="screen-card"><img src="${img(n)}" alt="${esc(p.alt[n - 1])}" width="720" height="1520" loading="lazy"></div>
        <div class="feature-copy">
          <span class="kicker">${k}</span>
          <h2>${h}</h2>
          <p>${para}</p>
          <ul class="checks">${checks.map((c) => `<li>${c}</li>`).join('')}</ul>
        </div>
      </div>
    </section>`;
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  const pageLd = { '@context': 'https://schema.org', '@type': 'WebPage', name: p.title, description: p.desc, url, inLanguage: L, publisher: { '@type': 'Organization', name: 'QariAI', url: SITE } };
  const langRow = LANGS.filter((x) => x !== L).map((x) => `<a href="${SLUGS[x]}" hreflang="${x}">${LANG_NAMES[x]}</a>`).join(' · ');
  const arabicFont = rtl ? `<link href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>html[lang="${L}"] body,html[lang="${L}"] h1,html[lang="${L}"] h2,html[lang="${L}"] h3,html[lang="${L}"] p,html[lang="${L}"] li,html[lang="${L}"] a,html[lang="${L}"] span,html[lang="${L}"] button,html[lang="${L}"] summary,html[lang="${L}"] label,html[lang="${L}"] input,html[lang="${L}"] select,html[lang="${L}"] textarea{font-family:'Noto Naskh Arabic','Inter',sans-serif}</style>` : '';

  return `<!DOCTYPE html>
<html lang="${L}" dir="${rtl ? 'rtl' : 'ltr'}">
<head>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-D55KK2YBKH"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-D55KK2YBKH');</script>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(p.title)}</title>
  <meta name="description" content="${esc(p.desc)}">
  <link rel="canonical" href="${url}">
${LANGS.map((x) => `  <link rel="alternate" hreflang="${x}" href="${SITE + SLUGS[x]}">`).join('\n')}
  <link rel="alternate" hreflang="x-default" href="${SITE + SLUGS.en}">
  <link rel="icon" type="image/png" href="/favicon.png?v=20260726d">
  <link rel="apple-touch-icon" href="/favicon.png?v=20260726d">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(p.title)}">
  <meta property="og:description" content="${esc(p.desc)}">
  <meta property="og:image" content="${SITE}/images/teachers/og-${L}.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${SITE}/images/teachers/og-${L}.png">
  <script type="application/ld+json">${JSON.stringify(pageLd)}</script>
  <script type="application/ld+json">${JSON.stringify(faqLd)}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,500;0,600;0,700;0,800;1,600;1,700&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>${CSS}</style>
${arabicFont}
<link rel="stylesheet" href="/site-brand.css?v=1"/>
</head>
<body>
  <nav class="nav" aria-label="Main navigation">
    <div class="shell nav__inner">
      <a class="qa-brand" href="${HOMES[L]}" aria-label="QariAI home"><img src="/qariai-logo-mark.webp" alt="" width="40" height="40"><span class="qa-brand__word">QariAI</span></a>
      <div class="nav__links">
        <a href="${p.learnHref}">${p.navLearn}</a>
        <a href="${p.gamesHref}">${p.navGames}</a>
        <a class="button button--solid" href="#pilot" data-ga="teacher_nav_pilot">${p.navCta}</a>
      </div>
    </div>
  </nav>

  <main>
    <section class="hero">
      <div class="shell hero__grid">
        <div>
          <span class="eyebrow">${p.eyebrow}</span>
          <h1>${p.h1} <em>${p.h1em}</em></h1>
          <p class="hero__lede">${p.lede}</p>
          <div class="hero__actions">
            <a class="button button--solid" href="#pilot" data-ga="teacher_hero_pilot">${p.ctaPilot}</a>
            <a class="button button--ghost" href="#how-it-works">${p.ctaHow}</a>
          </div>
          <div class="hero__proof">${p.proof.map((x) => `<span>${x}</span>`).join('')}</div>
        </div>
        <div class="phone-wrap">
          <div class="phone"><img src="${img(1)}" alt="${esc(p.alt[0])}" width="720" height="1520" fetchpriority="high"></div>
          <p class="preview">${p.preview}</p>
        </div>
      </div>
    </section>

    <aside class="truth-strip">
      <div class="shell truth-grid">
        ${p.truth.map(([s, t], i) => `<div class="truth"><b>${[ICONS.code, ICONS.wave, ICONS.task][i]}</b><div><strong>${s}</strong><span>${t}</span></div></div>`).join('\n        ')}
      </div>
    </aside>

    <section class="section section--paper">
      <div class="shell">
        <div class="section-head">
          <span class="kicker">${p.benK}</span>
          <h2>${p.benH}</h2>
          <p>${p.benP}</p>
        </div>
        <div class="ben">
          ${p.ben.map(([h, t], i) => `<article><span class="ben__ic">${[ICONS.clock, ICONS.ear, ICONS.target, ICONS.rise][i]}</span><h3>${h}</h3><p>${t}</p></article>`).join('\n          ')}
        </div>
      </div>
    </section>

    <section id="how-it-works" class="section section--soft">
      <div class="shell">
        <div class="section-head">
          <span class="kicker">${p.howK}</span>
          <h2>${p.howH}</h2>
          <p>${p.howP}</p>
        </div>
        <div class="steps">
          ${p.steps.map(([h, t], i) => `<article class="step"><span class="step__number">${rtl ? (L === 'ar' ? '١٢٣' : '۱۲۳')[i] : i + 1}</span><h3>${h}</h3><p>${t}</p></article>`).join('\n          ')}
        </div>
      </div>
    </section>
${feature(1, p.f1K, p.f1H, p.f1P, p.f1C, false, false)}
${feature(2, p.f2K, p.f2H, p.f2P, p.f2C, true, true)}
${feature(3, p.f3K, p.f3H, p.f3P, p.f3C, false, false)}
${feature(4, p.f4K, p.f4H, p.f4P, p.f4C, true, true)}

    <section class="section section--paper">
      <div class="shell">
        <div class="section-head">
          <span class="kicker">${p.safeK}</span>
          <h2>${p.safeH}</h2>
          <p>${p.safeP}</p>
        </div>
        <div class="safe">
          ${p.safe.map(([h, t]) => `<article><h3>${h}</h3><p>${t}</p></article>`).join('\n          ')}
        </div>
      </div>
    </section>

    <section class="section section--soft">
      <div class="shell teacher">
        <div>
          <span class="kicker">${p.tK}</span>
          <h2>${p.tH}</h2>
          <p>${p.tP}</p>
        </div>
        <a class="button button--ghost" href="${p.tHref}">${p.tLink}</a>
      </div>
    </section>

    <section id="pilot" class="section section--paper">
      <div class="shell pilot">
        <div class="pilot__copy">
          <span class="kicker">${p.formK}</span>
          <h2>${p.formH}</h2>
          <p>${p.formP}</p>
          <p class="pilot__mail">${p.fNote} <a href="mailto:salam@qariai.app?subject=${encodeURIComponent(p.mailSubject)}">salam@qariai.app</a></p>
        </div>
        <div>
          <form class="form" id="tf" novalidate>
            <div class="row">
              <div><label for="tf-n">${p.fName} *</label><input id="tf-n" name="name" type="text" autocomplete="name" required maxlength="120"></div>
              <div><label for="tf-e">${p.fEmail} *</label><input id="tf-e" name="email" type="email" autocomplete="email" required maxlength="160" dir="ltr"></div>
            </div>
            <div class="row">
              <div><label for="tf-c">${p.fCountry} *</label><input id="tf-c" name="country" type="text" autocomplete="country-name" required maxlength="80"></div>
              <div><label for="tf-o">${p.fOrg}</label><input id="tf-o" name="link" type="text" maxlength="300"></div>
            </div>
            <div class="row">
              <div><label for="tf-s">${p.fSize}</label><select id="tf-s" name="students">${opts(p.sizes)}</select></div>
              <div><label for="tf-a">${p.fAges}</label><select id="tf-a" name="ages">${opts(p.ages)}</select></div>
            </div>
            <div><label for="tf-x">${p.fNotes}</label><textarea id="tf-x" name="notes" rows="3" maxlength="1500"></textarea></div>
            <div class="hp" aria-hidden="true"><label>Company<input type="text" name="company" tabindex="-1" autocomplete="off"></label></div>
            <button class="button button--solid" type="submit" id="tf-go">${p.fSubmit}</button>
            <div class="msg" id="tf-msg" role="status"></div>
          </form>
          <div class="ok" id="tf-ok" role="status">${p.fOk}</div>
        </div>
      </div>
    </section>

    <section class="section section--soft">
      <div class="shell">
        <div class="section-head"><span class="kicker">${p.faqK}</span><h2>${p.faqH}</h2></div>
        <div class="faq">
          ${p.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n          ')}
        </div>
      </div>
    </section>

    <section class="final">
      <div class="shell">
        <h2>${p.finalH}</h2>
        <p>${p.finalP}</p>
        <a class="button" href="#pilot" data-ga="teacher_final_pilot">${p.ctaPilot}</a>
      </div>
    </section>
  </main>

  <footer>
    <div class="shell footer-inner">
      <span>${p.footer}</span>
      <div class="footer-links"><a href="${p.learnHref}">${p.fLearn}</a><a href="/about">${p.fAbout}</a><a href="/privacy">${p.fPrivacy}</a><a href="mailto:salam@qariai.app">${p.fContact}</a></div>
      <span class="lang-row">${langRow}</span>
    </div>
  </footer>
<script>(function(){
var T=${JSON.stringify({ sending: p.fSending, submit: p.fSubmit, required: p.fRequired || p.required, err: p.fErr, errLink: p.fErrLink, subject: p.mailSubject, lang: L })};
document.querySelectorAll('[data-ga]').forEach(function(a){a.addEventListener('click',function(){if(window.gtag)gtag('event','teacher_pilot_cta',{place:a.getAttribute('data-ga'),lang:T.lang})})});
var f=document.getElementById('tf'),b=document.getElementById('tf-go'),m=document.getElementById('tf-msg');
f.addEventListener('submit',function(ev){ev.preventDefault();
var d={track:'classroom',lang:T.lang};new FormData(f).forEach(function(v,k){d[k]=String(v).trim()});
if(!d.name||!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(d.email)||!d.country){m.className='msg err';m.textContent=T.required;return}
b.disabled=true;b.textContent=T.sending;m.className='msg';m.textContent='';
fetch('/api/partner',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().then(function(j){return r.ok&&j.ok})}).then(function(ok){
if(!ok)throw 0;f.style.display='none';document.getElementById('tf-ok').style.display='block';if(window.gtag)gtag('event','teacher_pilot_request',{lang:T.lang,students:d.students||'',ages:d.ages||''})}).catch(function(){
b.disabled=false;b.textContent=T.submit;m.className='msg err';
var body=encodeURIComponent('Name: '+d.name+'\\nCountry: '+d.country+'\\nSchool: '+(d.link||'')+'\\nStudents: '+(d.students||'')+'\\nAges: '+(d.ages||'')+'\\n\\n'+(d.notes||''));
m.innerHTML=T.err+' <a href="mailto:salam@qariai.app?subject='+encodeURIComponent(T.subject)+'&body='+body+'">'+T.errLink+'</a>'})});
})()</script>
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
`;
}

for (const L of LANGS) {
  const f = file(L);
  writeFileSync(`${root}/${f}`, build(L));
  console.log('wrote', f);
}
