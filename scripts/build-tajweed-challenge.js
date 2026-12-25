#!/usr/bin/env node
// Builds /tajweed-challenge in all seven site languages from one template.
// Edit scripts/tajweed-challenge/template.html or strings.json, then run:
//   node scripts/build-tajweed-challenge.js
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dir = path.join(__dirname, 'tajweed-challenge');
const template = fs.readFileSync(path.join(dir, 'template.html'), 'utf8');
const strings = JSON.parse(fs.readFileSync(path.join(dir, 'strings.json'), 'utf8'));
const langs = ['en', 'ar', 'fr', 'ms', 'tr', 'ur', 'ru'];
const names = { en: 'English', ar: 'العربية', fr: 'Français', ms: 'Bahasa Melayu', tr: 'Türkçe', ur: 'اردو', ru: 'Русский' };
const langLabels = { en: 'Language', ar: 'اللغة', fr: 'Langue', ms: 'Bahasa', tr: 'Dil', ur: 'زبان', ru: 'Язык' };
// Languages shown grayed out as "soon" in the menus and left out of hreflang.
// Their pages are still built, but vercel.json redirects them to English.
const soon = new Set(['ru']);
const pagePath = (lang) => (lang === 'en' ? '' : '/' + lang) + '/tajweed-challenge';
const file = (lang) => (lang === 'en' ? '' : lang + '/') + 'tajweed-challenge.html';
const attr = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const hreflang = langs.filter((lang) => !soon.has(lang)).map((lang) =>
  `  <link rel="alternate" hreflang="${lang}" href="https://qariai.app${pagePath(lang)}">`)
  .concat(`  <link rel="alternate" hreflang="x-default" href="https://qariai.app${pagePath('en')}">`).join('\n');

for (const lang of langs) {
  const text = strings[lang];
  const rtl = lang === 'ar' || lang === 'ur';
  const values = {
    ...text,
    lang, dir: rtl ? 'rtl' : 'ltr', shots: rtl ? 'ar' : 'en', path: pagePath(lang), hreflang,
    home: lang === 'en' ? '/' : '/' + lang,
    academyHref: lang === 'en' ? '/academy' : '/' + lang + '/academy',
    fontExtra: rtl ? '&amp;family=Noto+Naskh+Arabic:wght@400;600;700' : '',
    i18n: JSON.stringify(text.js).replace(/</g, '\\u003c'),
    langLabel: langLabels[lang], langCode: lang.toUpperCase(),
    langMenu: langs.map((other) => soon.has(other) && other !== lang
      ? `<span class="lang-soon" lang="${other}">${names[other]} — soon</span>`
      : `<a href="${pagePath(other)}" hreflang="${other}" lang="${other}"${other === lang ? ' aria-current="page"' : ''}>${names[other]}</a>`).join(''),
    langRow: langs.map((other) => other === lang
      ? `<span aria-current="page" lang="${other}">${names[other]}</span>`
      : soon.has(other) ? `<span class="lang-soon" lang="${other}" style="opacity:.55;white-space:nowrap;align-self:center">${names[other]} — soon</span>`
      : `<a href="${pagePath(other)}" hreflang="${other}" lang="${other}">${names[other]}</a>`).join(' · '),
  };
  const html = template.replace(/(\w+="[^"]*)?\{\{(\w+)\}\}/g, (match, prefix, key) => {
    if (!(key in values)) throw new Error(`Missing ${key} for ${lang}`);
    // Values inside attributes are escaped; body text may carry inline <bdi> markup.
    return prefix ? prefix + attr(values[key]) : values[key];
  });
  fs.writeFileSync(path.join(root, file(lang)), html);
  console.log('wrote', file(lang));
}
