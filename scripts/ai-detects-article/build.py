#!/usr/bin/env python3
"""Builds the "How AI detects Tajweed mistakes" article in all six languages from one template.

    python3 scripts/ai-detects-article/build.py

Text lives in content.json (one block per language). Edit the text there, the layout here, then re-run.
Outputs (served by the existing vercel.json routes):
    academy/how-ai-detects-tajweed-mistakes.html  fr/comment-ia-detecte-erreurs-tajwid.html
    ms/bagaimana-ai-mengesan-kesilapan-tajwid.html  tr/yapay-zeka-tecvid-hatalarini-nasil-bulur.html
    ar/kashf-akhta-al-tajweed.html  ur/ai-tajweed-ki-ghaltiyan-kaise-pakarta-hai.html
"""
import html
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SITE = 'https://qariai.app'
PLAY = 'https://play.google.com/store/apps/details?id=app.qari.ai'
REVIEWED = '2026-12-14'
LANGS = ['en', 'fr', 'ms', 'tr', 'ar', 'ur']
PATHS = {
    'en': '/academy/how-ai-detects-tajweed-mistakes',
    'fr': '/fr/comment-ia-detecte-erreurs-tajwid',
    'ms': '/ms/bagaimana-ai-mengesan-kesilapan-tajwid',
    'tr': '/tr/yapay-zeka-tecvid-hatalarini-nasil-bulur',
    'ar': '/ar/kashf-akhta-al-tajweed',
    'ur': '/ur/ai-tajweed-ki-ghaltiyan-kaise-pakarta-hai',
}
NATIVE = {'en': 'English', 'fr': 'Français', 'ms': 'Melayu', 'tr': 'Türkçe', 'ar': 'العربية', 'ur': 'اردو'}
RTL = {'ar', 'ur'}
# Category colours match the app (components/mistakeCategoryStyle.ts): Makharij red, Timing blue, Sifaat purple, Memory amber.
CAT_COLORS = ['#dc2626', '#2563eb', '#7c3aed', '#d97706']
SCORE_POINTS = [30, 20, 15, 10, 10, 10, 5]  # services/scoreAxes.ts MAX

ICONS = {
    'mic': '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"/><path d="M19 11a7 7 0 0 1-14 0"/><path d="M12 18v3"/>',
    'check': '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
    'ear': '<path d="M2 12h2"/><path d="M6 8v8"/><path d="M10 5v14"/><path d="M14 9v6"/><path d="M18 7v10"/><path d="M22 12h-2"/>',
    'layers': '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
    'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    'tick': '<path d="m5 12 4 4 10-10"/>',
    'alert': '<circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16.5v.01"/>',
    'info': '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5v.01"/>',
    'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18Z"/>',
}


def icon(name, size=20):
    return (f'<svg class="ic" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>')


def e(s):
    return html.escape(s, quote=True)


def build(lang, c):
    rtl = lang in RTL
    canonical = SITE + PATHS[lang]
    home = SITE + '/' if lang == 'en' else f'{SITE}/{lang}'
    academy = f'{SITE}/academy' if lang == 'en' else f'{SITE}/{lang}/academy'
    about = f'{SITE}/about' if lang == 'en' else f'{SITE}/{lang}/about'
    toc_ids = ['two-approaches', 'steps', 'works-well', 'misses', 'use-it-well', 'faq']

    hreflang = '\n'.join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{PATHS[l]}">' for l in LANGS)
    hreflang += f'\n<link rel="alternate" hreflang="x-default" href="{SITE}{PATHS["en"]}">'

    article_ld = {
        '@context': 'https://schema.org', '@type': 'Article', 'inLanguage': lang,
        'headline': f"{c['h1a']} {c['h1b']}".strip(), 'description': c['meta_desc'],
        'image': f'{SITE}/screenshots/og-image.png', 'url': canonical,
        'datePublished': c['published'], 'dateModified': REVIEWED,
        'author': {'@type': 'Organization', 'name': 'QariAI', 'url': SITE},
        'publisher': {'@type': 'Organization', 'name': 'QariAI', 'url': SITE},
    }
    crumbs_ld = {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': c['footer'][0], 'item': home},
            {'@type': 'ListItem', 'position': 2, 'name': c['crumb_academy'], 'item': academy},
            {'@type': 'ListItem', 'position': 3, 'name': c['crumb_here'], 'item': canonical},
        ]}
    faq_ld = {
        '@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in c['faq']]}
    ld = '\n'.join('<script type="application/ld+json">\n' + json.dumps(x, ensure_ascii=False) + '\n</script>'
                   for x in (article_ld, crumbs_ld, faq_ld))

    if rtl:
        fonts = ('family=Inter:wght@400;500;600;700;800&family=Noto+Naskh+Arabic:wght@400;500;600;700'
                 '&family=Amiri:wght@400;700')
    else:
        fonts = ('family=Inter:wght@400;500;600;700;800&family=Merriweather:ital,wght@0,700;0,900;1,700'
                 '&family=Amiri:wght@400;700')

    langs = ''.join(
        f'<a href="{SITE}{PATHS[l]}" hreflang="{l}" lang="{l}"' + (' aria-current="page"' if l == lang else '') +
        f'>{NATIVE[l]}</a>' for l in LANGS)

    cmp_cards = ''
    for i, card in enumerate(c['compare']):
        badge = f'<span class="cmp-badge">{e(card["badge"])}</span>' if card.get('badge') else ''
        cmp_cards += f'''
    <div class="cmp{' cmp--ours' if i == 1 else ''}">
      {badge}<h3>{e(card['title'])}</h3>
      <p class="cmp-flow">{e(card['flow'])}</p>
      <p class="cmp-row cmp-plus">{icon('tick', 16)}<span>{e(card['plus'])}</span></p>
      <p class="cmp-row cmp-minus">{icon('alert', 16)}<span>{e(card['minus'])}</span></p>
    </div>'''

    step_icons = ['mic', 'check', 'ear', 'layers']
    steps = ''.join(f'''
    <li class="pipe-step"><span class="pipe-ic">{icon(step_icons[i], 22)}</span><span class="pipe-num">{i + 1}</span>
      <span class="pipe-label">{e(t)}</span><span class="pipe-sub">{e(s)}</span></li>''' for i, (t, s) in enumerate(c['steps']))

    returns = ''.join(f'<li>{e(x)}</li>' for x in c['st3_list'])
    bars = ''.join(f'''
      <div class="bar"><span class="bar-name">{e(name)}</span><span class="bar-track"><span class="bar-fill" style="width:{pts / 30 * 100:.1f}%"></span></span><span class="bar-pts">{pts}</span></div>'''
                   for name, pts in zip(c['score_items'], SCORE_POINTS))
    cats = ''.join(f'''
      <div class="cat" style="--cat:{CAT_COLORS[i]}"><span class="cat-dot"></span><div><strong>{e(n)}</strong><p>{e(d)}</p></div></div>'''
                   for i, (n, d) in enumerate(c['cats']))
    well = ''.join(f'<li>{icon("tick", 18)}<span>{e(x)}</span></li>' for x in c['well_list'])
    # miss_list items carry one <strong> lead-in written in content.json, so they are trusted markup.
    miss = ''.join(f'<li>{icon("alert", 18)}<span>{x}</span></li>' for x in c['miss_list'])
    use = ''.join(f'<li>{e(x)}</li>' for x in c['use_list'])
    faq = ''.join(f'''
    <details class="faq-item"><summary>{e(q)}</summary><p>{e(a)}</p></details>''' for q, a in c['faq'])
    toc = ''.join(f'<li><a href="#{i}">{e(t)}</a></li>' for i, t in zip(toc_ids, c['toc']))
    related = ''.join(f'<a href="{SITE}{u}">{e(t)}</a>' for t, u in c['related'])
    flinks = [home, academy, about, 'mailto:salam@qariai.app', f'{SITE}/privacy', f'{SITE}/terms']
    footer_links = ''.join(f'<a href="{u}">{e(t)}</a>' for t, u in zip(c['footer'], flinks))

    # Heart from the site icon set (no emoji), same markup as main's 341cbd3.
    heart = ('<svg class="qi" width="1em" height="1em" style="display:inline-block;vertical-align:-0.14em;flex:none;color:#be123c" '
             'aria-hidden="true"><use href="/icons/qa-icons.svg#qi-heart"/></svg>')
    ex = c['example']
    word = ex['word_html']  # Quran text with one <mark>, from content.json

    return f'''<!DOCTYPE html>
<html lang="{lang}"{' dir="rtl"' if rtl else ''}>
<head>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-D55KK2YBKH"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}gtag('js',new Date());gtag('config','G-D55KK2YBKH');</script>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<link rel="icon" type="image/png" sizes="64x64" href="/favicon.png?v=2">
<!-- Generated by scripts/ai-detects-article/build.py. Edit content.json there and re-run, not this file. -->
<title>{e(c['meta_title'])}</title>
<meta name="description" content="{e(c['meta_desc'])}"/>
<meta property="og:title" content="{e(c['h1a'])} {e(c['h1b'])}"/>
<meta property="og:url" content="{canonical}"/>
<meta property="og:type" content="article"/>
<meta property="og:locale" content="{c['og_locale']}"/>
<meta property="og:description" content="{e(c['meta_desc'])}"/>
<meta property="og:image" content="{SITE}/screenshots/og-image.png"/>
<meta property="article:modified_time" content="{REVIEWED}"/>
<meta name="twitter:image" content="{SITE}/screenshots/og-image.png"/>
<meta name="twitter:card" content="summary_large_image"/>
{hreflang}
<link rel="canonical" href="{canonical}"/>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?{fonts}&display=swap" rel="stylesheet"/>
{ld}
<style>
  :root{{--mint:#ecfdf5;--green:#059669;--green-dark:#065f46;--accent:#34d399;--text:#0f172a;--text-mid:#334155;--text-light:#64748b;--line:rgba(5,150,105,.16);--white:#fff;--radius:16px;--prose-max:720px;
    --body:{'"Noto Naskh Arabic","Inter",sans-serif' if rtl else '"Inter",sans-serif'};--display:{'"Noto Naskh Arabic",serif' if rtl else '"Merriweather",serif'};}}
  *,*::before,*::after{{box-sizing:border-box;margin:0;padding:0;}}
  html{{scroll-behavior:smooth;}}
  body{{font-family:var(--body);background:var(--mint);color:var(--text);overflow-x:hidden;{'line-height:1.9;' if rtl else ''}}}
  .ic{{flex-shrink:0;display:block;}}
  nav.site{{position:fixed;top:0;left:0;right:0;z-index:100;display:flex;align-items:center;justify-content:space-between;padding:0 5vw;height:68px;background:rgba(232,247,240,.92);backdrop-filter:blur(14px);border-bottom:1px solid var(--line);}}
  .nav-links{{display:flex;align-items:center;gap:2rem;list-style:none;}}
  .nav-links a{{font-size:.9rem;font-weight:500;color:var(--text-mid);text-decoration:none;transition:color .2s;}}
  .nav-links a:hover,.nav-links a.active{{color:var(--green);}}
  .btn-primary{{display:inline-flex;align-items:center;gap:8px;padding:10px 22px;border-radius:50px;background:var(--green);color:var(--white);font-size:.875rem;font-weight:600;text-decoration:none;transition:all .2s;white-space:nowrap;}}
  .btn-primary:hover{{background:var(--green-dark);transform:translateY(-1px);}}

  .article-hero{{padding:116px 5vw 56px;background:radial-gradient(900px 380px at 85% 0%,rgba(52,211,153,.22),transparent 70%),linear-gradient(160deg,#ecfdf5 0%,#d1fae5 60%,#ecfdf5 100%);border-bottom:1px solid var(--line);}}
  .article-hero-inner{{max-width:var(--prose-max);margin:0 auto;}}
  .breadcrumb{{display:flex;align-items:center;gap:8px;font-size:.8rem;color:var(--text-light);margin-bottom:20px;flex-wrap:wrap;}}
  .breadcrumb a{{color:var(--green);text-decoration:none;}}.breadcrumb span{{opacity:.5;}}
  .article-tag{{display:inline-block;font-size:.72rem;font-weight:700;letter-spacing:{'0' if rtl else '.07em'};text-transform:uppercase;padding:5px 12px;border-radius:50px;margin-bottom:16px;background:rgba(5,150,105,.1);color:var(--green-dark);}}
  .article-hero h1{{font-family:var(--display);font-size:clamp(1.75rem,3.6vw,2.6rem);line-height:{'1.55' if rtl else '1.25'};color:var(--text);margin-bottom:18px;letter-spacing:{'0' if rtl else '-.01em'};}}
  .article-hero h1 em{{display:block;color:var(--green);font-style:normal;}}
  .article-meta{{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;font-size:.82rem;color:var(--text-light);margin-bottom:22px;}}
  .article-meta .m{{display:inline-flex;align-items:center;gap:6px;}}
  .article-lede{{font-size:1.06rem;color:var(--text-mid);line-height:1.8;border-inline-start:3px solid var(--accent);padding-inline-start:20px;}}
  .langs{{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:26px;color:var(--text-light);font-size:.8rem;}}
  .langs .ic{{margin-inline-end:2px;}}
  .langs a{{padding:5px 12px;border-radius:50px;border:1px solid var(--line);background:rgba(255,255,255,.65);color:var(--text-mid);text-decoration:none;font-weight:600;font-size:.8rem;line-height:1.4;transition:all .15s;}}
  .langs a:hover{{border-color:var(--green);color:var(--green);}}
  .langs a[aria-current]{{background:var(--green-dark);border-color:var(--green-dark);color:#fff;}}

  .article-body{{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:48px;max-width:1100px;margin:0 auto;padding:56px 5vw 100px;align-items:start;}}
  .prose{{max-width:var(--prose-max);min-width:0;}}
  .prose h2{{font-family:var(--display);font-size:1.45rem;line-height:1.4;color:var(--text);margin:56px 0 16px;padding-top:28px;border-top:1px solid var(--line);scroll-margin-top:90px;}}
  .prose h2:first-child{{margin-top:0;border-top:none;padding-top:0;}}
  .prose h3{{font-size:1.04rem;font-weight:700;color:var(--text);margin:30px 0 10px;scroll-margin-top:90px;}}
  .prose p{{font-size:1rem;color:var(--text-mid);line-height:1.8;margin-bottom:18px;}}
  .prose ul,.prose ol{{margin:0 0 20px;padding-inline-start:22px;}}
  .prose li{{font-size:1rem;color:var(--text-mid);line-height:1.75;margin-bottom:8px;}}
  .prose strong{{color:var(--text);font-weight:700;}}
  .prose a{{color:var(--green);text-decoration:underline;text-underline-offset:3px;}}

  .cmp-grid{{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:24px 0 8px;}}
  .cmp{{position:relative;background:var(--white);border:1px solid var(--line);border-radius:var(--radius);padding:22px 22px 18px;}}
  .cmp--ours{{border:1.5px solid var(--green);box-shadow:0 8px 24px rgba(5,150,105,.10);}}
  .cmp-badge{{position:absolute;top:-11px;inset-inline-start:18px;background:var(--green);color:#fff;font-size:.68rem;font-weight:700;letter-spacing:{'0' if rtl else '.05em'};text-transform:uppercase;padding:3px 10px;border-radius:50px;}}
  .cmp h3{{margin:0 0 6px;font-size:1rem;}}
  .prose .cmp-flow{{font-size:.84rem;color:var(--green-dark);font-weight:600;margin-bottom:14px;}}
  .prose .cmp-row{{display:flex;gap:8px;font-size:.88rem;line-height:1.6;margin-bottom:8px;}}
  .cmp-plus .ic{{color:var(--green);margin-top:3px;}}.cmp-minus .ic{{color:#b45309;margin-top:3px;}}

  .pipeline{{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:26px 0 8px!important;padding:0!important;counter-reset:none;}}
  .pipe-step{{position:relative;background:var(--white);border:1px solid var(--line);border-radius:14px;padding:18px 16px 16px;display:flex;flex-direction:column;gap:4px;margin:0!important;}}
  .pipe-ic{{width:40px;height:40px;border-radius:12px;background:var(--mint);color:var(--green);display:grid;place-items:center;margin-bottom:8px;}}
  .pipe-num{{position:absolute;top:14px;inset-inline-end:14px;font-size:.72rem;font-weight:800;color:var(--green);opacity:.55;}}
  .pipe-label{{font-size:.92rem;font-weight:700;color:var(--text);}}
  .pipe-sub{{font-size:.78rem;color:var(--text-light);line-height:1.45;}}

  .callout{{border-radius:var(--radius);padding:18px 22px;margin:24px 0;display:flex;gap:14px;}}
  .callout .ic{{margin-top:2px;}}
  .callout.note{{background:rgba(251,191,36,.1);border-inline-start:4px solid #f59e0b;}}.callout.note .ic{{color:#b45309;}}
  .callout.key{{background:rgba(5,150,105,.08);border-inline-start:4px solid var(--green);}}.callout.key .ic{{color:var(--green);}}
  .callout-label{{font-size:.72rem;font-weight:800;letter-spacing:{'0' if rtl else '.08em'};text-transform:uppercase;margin-bottom:6px;color:var(--text);}}
  .prose .callout p{{margin-bottom:0;font-size:.95rem;}}

  .finding{{background:var(--white);border:1px solid var(--line);border-radius:18px;overflow:hidden;margin:24px 0;box-shadow:0 10px 30px rgba(15,23,42,.05);}}
  .finding-head{{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 20px;background:#f8fafc;border-bottom:1px solid var(--line);font-size:.72rem;font-weight:700;letter-spacing:{'0' if rtl else '.06em'};text-transform:uppercase;color:var(--text-light);}}
  .finding-main{{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:18px 20px 6px;}}
  .quran{{font-family:"Amiri",serif;font-size:2.1rem;line-height:1.6;color:var(--text);direction:rtl;}}
  .quran mark{{background:rgba(124,58,237,.14);color:#6d28d9;border-radius:6px;padding:0 3px;}}
  .chips{{display:flex;gap:6px;flex-wrap:wrap;}}
  .chip{{font-size:.76rem;font-weight:700;padding:4px 10px;border-radius:50px;background:rgba(124,58,237,.1);color:#6d28d9;}}
  .chip.rule{{background:var(--mint);color:var(--green-dark);}}
  .finding dl{{display:grid;grid-template-columns:auto 1fr;gap:10px 18px;padding:12px 20px 20px;font-size:.9rem;}}
  .finding dt{{font-weight:700;color:var(--text-light);font-size:.78rem;text-transform:uppercase;letter-spacing:{'0' if rtl else '.05em'};padding-top:2px;}}
  .finding dd{{color:var(--text-mid);line-height:1.6;}}

  .scores{{background:var(--white);border:1px solid var(--line);border-radius:18px;padding:20px 22px;margin:20px 0 8px;}}
  .scores h4{{font-size:.95rem;margin-bottom:4px;}}
  .prose .scores p{{font-size:.86rem;color:var(--text-light);margin-bottom:14px;}}
  .bar{{display:grid;grid-template-columns:minmax(120px,190px) 1fr 28px;align-items:center;gap:12px;margin:9px 0;font-size:.85rem;}}
  .bar-name{{color:var(--text-mid);}}
  .bar-track{{height:8px;border-radius:8px;background:var(--mint);overflow:hidden;}}
  .bar-fill{{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,var(--accent),var(--green));}}
  [dir=rtl] .bar-fill{{background:linear-gradient(270deg,var(--accent),var(--green));}}
  .bar-pts{{font-weight:700;color:var(--text);text-align:end;font-variant-numeric:tabular-nums;}}

  .cats{{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0;}}
  .cat{{display:flex;gap:12px;background:var(--white);border:1px solid var(--line);border-radius:14px;padding:16px;}}
  .cat-dot{{width:10px;height:10px;border-radius:50%;background:var(--cat);margin-top:7px;flex-shrink:0;box-shadow:0 0 0 4px color-mix(in srgb,var(--cat) 15%,transparent);}}
  .cat strong{{display:block;font-size:.92rem;margin-bottom:2px;}}
  .prose .cat p{{font-size:.84rem;line-height:1.55;margin:0;}}

  [dir=rtl] .article-tag,[dir=rtl] .cmp-badge,[dir=rtl] .callout-label,[dir=rtl] .finding-head,[dir=rtl] .finding dt,[dir=rtl] .toc h4,[dir=rtl] .related-links h4{{text-transform:none;}}
  .ticks{{list-style:none;padding:0!important;}}
  .ticks li{{display:flex;gap:10px;}}
  .ticks .ic{{margin-top:4px;}}
  .ticks.good .ic{{color:var(--green);}}.ticks.limit .ic{{color:#b45309;}}

  .faq-item{{background:var(--white);border:1px solid var(--line);border-radius:14px;margin:10px 0;}}
  .faq-item summary{{cursor:pointer;list-style:none;padding:16px 20px;font-weight:700;font-size:.96rem;display:flex;justify-content:space-between;gap:12px;}}
  .faq-item summary::-webkit-details-marker{{display:none;}}
  .faq-item summary::after{{content:"+";color:var(--green);font-weight:800;font-size:1.1rem;line-height:1;}}
  .faq-item[open] summary::after{{content:"−";}}
  .prose .faq-item p{{padding:0 20px 18px;margin:0;font-size:.94rem;}}

  .sidebar{{position:sticky;top:88px;}}
  .toc{{background:var(--white);border:1px solid var(--line);border-radius:var(--radius);padding:20px 22px;margin-bottom:20px;}}
  .toc h4{{font-size:.75rem;font-weight:800;letter-spacing:{'0' if rtl else '.08em'};text-transform:uppercase;color:var(--green);margin-bottom:12px;}}
  .toc ol{{margin:0;padding:0;list-style:none;counter-reset:toc;}}
  .toc li{{counter-increment:toc;display:flex;align-items:baseline;gap:8px;margin-bottom:9px;font-size:.84rem;color:var(--text-mid);line-height:1.45;}}
  .toc li::before{{content:counter(toc);min-width:16px;font-size:.7rem;font-weight:700;color:var(--green);opacity:.7;}}
  .toc a{{color:inherit;text-decoration:none;}}.toc a:hover{{color:var(--green);}}
  .sidebar-cta{{background:linear-gradient(145deg,var(--green-dark),var(--green));border-radius:var(--radius);padding:22px 20px;text-align:center;margin-bottom:20px;}}
  .sidebar-cta p{{font-size:.86rem;color:rgba(255,255,255,.88);line-height:1.6;margin-bottom:14px;}}
  .sidebar-cta a{{display:block;padding:10px 18px;background:var(--white);color:var(--green-dark);font-weight:700;font-size:.875rem;border-radius:50px;text-decoration:none;}}
  .related-links{{background:var(--white);border:1px solid var(--line);border-radius:var(--radius);padding:18px 20px;}}
  .related-links h4{{font-size:.72rem;font-weight:800;letter-spacing:{'0' if rtl else '.08em'};text-transform:uppercase;color:var(--text-light);margin-bottom:10px;}}
  .related-links a{{display:block;font-size:.84rem;color:var(--text-mid);text-decoration:none;padding:8px 0;border-bottom:1px solid var(--line);line-height:1.45;transition:color .15s;}}
  .related-links a:last-child{{border-bottom:none;}}.related-links a:hover{{color:var(--green);}}

  .article-cta{{background:radial-gradient(500px 200px at 100% 0%,rgba(52,211,153,.35),transparent 70%),linear-gradient(135deg,var(--green-dark),#047857);border-radius:22px;padding:40px 44px;margin-top:56px;display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;}}
  .article-cta h3{{font-family:var(--display);font-size:1.35rem;color:var(--white);margin:0 0 8px;}}
  .prose .article-cta p{{font-size:.94rem;color:rgba(255,255,255,.85);max-width:380px;margin:0;}}
  .cta-btns{{display:flex;gap:12px;flex-wrap:wrap;}}
  .prose .cta-btn-solid,.prose .cta-btn-ghost{{padding:12px 24px;border-radius:50px;font-weight:700;font-size:.875rem;text-decoration:none;}}
  .prose .cta-btn-solid{{background:var(--white);color:var(--green-dark);}}
  .prose .cta-btn-ghost{{border:1.5px solid rgba(255,255,255,.45);color:var(--white);}}

  footer{{background:var(--green-dark);color:rgba(255,255,255,.75);text-align:center;padding:28px 5vw;font-size:.82rem;}}
  footer a{{color:rgba(255,255,255,.9);text-decoration:none;}}
  .footer-links{{display:flex;justify-content:center;gap:20px;margin-bottom:10px;flex-wrap:wrap;}}
  @media(max-width:900px){{.article-body{{grid-template-columns:1fr;}}.sidebar{{position:static;}}.toc{{display:none;}}.pipeline{{grid-template-columns:1fr 1fr;}}}}
  @media(max-width:640px){{.nav-links{{display:none;}}.article-cta{{padding:28px 22px;}}.cmp-grid,.cats{{grid-template-columns:1fr;}}.cmp--ours{{margin-top:8px;}}
    .bar{{grid-template-columns:1fr 28px;}}.bar-track{{grid-column:1/-1;grid-row:2;}}.finding dl{{grid-template-columns:1fr;gap:2px;}}.finding dd{{margin-bottom:10px;}}.quran{{font-size:1.8rem;}}}}
</style>
<link rel="stylesheet" href="/site-brand.css?v=1"/>
</head>
<body>
<nav class="site">
  <a class="qa-brand" href="{home}" aria-label="QariAI"><img src="/qariai-logo-mark.webp" alt="" width="40" height="40"><span class="qa-brand__word">QariAI</span></a>
  <ul class="nav-links">
    <li><a href="{home}#features">{e(c['nav'][0])}</a></li>
    <li><a href="{academy}" class="active">{e(c['nav'][1])}</a></li>
    <li><a href="{about}">{e(c['nav'][2])}</a></li>
  </ul>
  <div><a href="{PLAY}" class="btn-primary" target="_blank" rel="noopener">{e(c['nav'][3])}</a></div>
</nav>
<header class="article-hero">
  <div class="article-hero-inner">
    <nav class="breadcrumb" aria-label="Breadcrumb"><a href="{academy}">{e(c['crumb_academy'])}</a><span>{'‹' if rtl else '›'}</span><a href="{canonical}" aria-current="page">{e(c['crumb_here'])}</a></nav>
    <span class="article-tag">{e(c['tag'])}</span>
    <h1>{e(c['h1a'])}<em>{e(c['h1b'])}</em></h1>
    <div class="article-meta"><span class="m">{icon('clock', 15)}{e(c['read'])}</span><span>·</span><span class="m"><time datetime="{REVIEWED}">{e(c['reviewed'])}</time></span><span>·</span><span class="m">{e(c['by'])}</span></div>
    <p class="article-lede">{e(c['lede'])}</p>
    <div class="langs" aria-label="{e(c['lang_label'])}">{icon('globe', 16)}{langs}</div>
  </div>
</header>
<div class="article-body">
<article class="prose">

<h2 id="two-approaches">{e(c['s1_h'])}</h2>
<p>{e(c['s1_p'])}</p>
<div class="cmp-grid">{cmp_cards}
</div>

<h2 id="steps">{e(c['s2_h'])}</h2>
<p>{e(c['s2_intro'])}</p>
<ol class="pipeline">{steps}
</ol>

<h3 id="step-record">{e(c['st1_h'])}</h3>
<p>{e(c['st1_p'])}</p>
<div class="callout note">{icon('info')}<div><div class="callout-label">{e(c['noise_label'])}</div><p>{e(c['noise_p'])}</p></div></div>

<h3 id="step-check">{e(c['st2_h'])}</h3>
<p>{e(c['st2_p'])}</p>

<h3 id="step-listen">{e(c['st3_h'])}</h3>
<p>{e(c['st3_p1'])}</p>
<ul>{returns}</ul>

<figure class="finding" aria-label="{e(ex['label'])}">
  <div class="finding-head"><span>{e(ex['label'])}</span></div>
  <div class="finding-main"><span class="quran" lang="ar">{word}</span><span class="chips"><span class="chip rule">{e(ex['rule'])}</span><span class="chip">{e(ex['cat'])}</span></span></div>
  <dl>
    <dt>{e(ex['expected_k'])}</dt><dd>{e(ex['expected_v'])}</dd>
    <dt>{e(ex['heard_k'])}</dt><dd>{e(ex['heard_v'])}</dd>
    <dt>{e(ex['tip_k'])}</dt><dd>{e(ex['tip_v'])}</dd>
  </dl>
</figure>

<div class="scores">
  <h4>{e(c['score_h'])}</h4>
  <p>{e(c['score_note'])}</p>{bars}
</div>

<h3 id="step-coach">{e(c['st4_h'])}</h3>
<p>{e(c['st4_p'])}</p>
<div class="cats">{cats}
</div>
<p>{e(c['st4_p2'])}</p>

<h2 id="works-well">{e(c['well_h'])}</h2>
<p>{e(c['well_intro'])}</p>
<ul class="ticks good">{well}</ul>

<h2 id="misses">{e(c['miss_h'])}</h2>
<p>{e(c['miss_intro'])}</p>
<ul class="ticks limit">{miss}</ul>
<div class="callout key">{icon('info')}<div><div class="callout-label">{e(c['claim_label'])}</div><p>{e(c['claim_p'])}</p></div></div>

<h2 id="use-it-well">{e(c['use_h'])}</h2>
<ol>{use}</ol>

<h2 id="faq">{e(c['faq_h'])}</h2>{faq}

<div class="article-cta">
  <div>
    <h3>{e(c['cta_h'])}</h3>
    <p>{e(c['cta_p'])}</p>
  </div>
  <div class="cta-btns">
    <a href="{PLAY}" class="cta-btn-solid" target="_blank" rel="noopener">{e(c['cta_btn'])}</a>
    <a href="{academy}" class="cta-btn-ghost">{e(c['cta_btn2'])}</a>
  </div>
</div>
</article>
<aside class="sidebar">
  <div class="toc">
    <h4>{e(c['toc_title'])}</h4>
    <ol>{toc}</ol>
  </div>
  <div class="sidebar-cta">
    <p>{e(c['side_p'])}</p>
    <a href="{PLAY}" target="_blank" rel="noopener">{e(c['side_btn'])}</a>
  </div>
  <div class="related-links">
    <h4>{e(c['related_h'])}</h4>
    {related}
  </div>
</aside>
</div>
<footer>
  <div class="footer-links">{footer_links}</div>
  <p>{heart.join(e(x) for x in c['footer_line'].split('❤️'))}</p>
</footer>
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
'''


def main():
    with open(os.path.join(HERE, 'content.json'), encoding='utf-8') as f:
        content = json.load(f)
    for lang in LANGS:
        out = os.path.join(ROOT, PATHS[lang].lstrip('/') + '.html')
        with open(out, 'w', encoding='utf-8') as f:
            f.write(build(lang, content[lang]))
        print('wrote', os.path.relpath(out, ROOT))


if __name__ == '__main__':
    main()
