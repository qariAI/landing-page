// Builds the "For teachers" pages (6 languages) from strings.mjs.
//   node scripts/teacher-classroom/build.mjs
import { writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { LANGS, SLUGS, HOMES, LANG_NAMES, PAGES, SCREENS } from './strings.mjs';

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
.hero__grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(360px,.95fr);gap:clamp(48px,8vw,104px);align-items:center}
.eyebrow{display:inline-flex;align-items:center;gap:9px;padding:8px 13px;border:1px solid rgba(11,110,82,.14);border-radius:999px;background:rgba(11,110,82,.08);color:var(--green);font-size:11px;font-weight:850;letter-spacing:.09em;text-transform:uppercase;margin-bottom:22px}
.eyebrow::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 5px rgba(190,138,44,.13)}
h1,h2,h3{font-family:'Spectral',serif;color:var(--deep)}
h1{font-size:clamp(3rem,5.2vw,5.3rem);line-height:.93;letter-spacing:-.05em;max-width:760px;margin-bottom:25px}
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
.hb{list-style:none;display:grid;gap:12px;margin:0 0 32px}
.hb li{display:flex;align-items:center;gap:12px;font-size:17px;font-weight:700;color:var(--deep)}
.hb li::before{content:"✓";display:grid;place-items:center;width:26px;height:26px;flex:0 0 26px;border-radius:50%;background:var(--green);color:#fff;font-size:13px;font-weight:900}
.flow{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(20px,3vw,40px)}
.flow__step{text-align:center}
.flow__step .screen-card{width:min(250px,80%);margin:0 auto 26px;border-radius:34px;padding:7px}
.flow__step .screen-card img{border-radius:28px}
.flow__step .step__number{margin:0 auto 14px}
.flow__step h3{font-size:1.45rem;line-height:1.2;margin-bottom:8px}
.flow__step p{color:var(--muted);font-size:14.5px;line-height:1.62;max-width:300px;margin:0 auto}
/* hero scene */
.scene{position:relative;width:100%;max-width:560px;margin:0 auto;aspect-ratio:1/1.08;border-radius:36px;background:var(--deep);overflow:hidden;box-shadow:0 40px 90px rgba(18,56,41,.28);isolation:isolate}
.scene::before{content:"";position:absolute;inset:0;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'%3E%3Cg fill='none' stroke='%23f1d692' stroke-opacity='.10' stroke-width='1.2'%3E%3Cpath d='M36 6l9 21 21 9-21 9-9 21-9-21-21-9 21-9z'/%3E%3Crect x='21' y='21' width='30' height='30' transform='rotate(45 36 36)'/%3E%3Ccircle cx='36' cy='36' r='6'/%3E%3C/g%3E%3C/svg%3E");background-size:72px 72px;z-index:-1}
.scene::after{content:"";position:absolute;width:70%;height:70%;left:15%;top:15%;border-radius:50%;background:radial-gradient(circle,rgba(190,138,44,.28),transparent 65%);z-index:-1}
.scene svg.links{position:absolute;inset:0;width:100%;height:100%}
.ticket{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#fbf6ea;border-radius:18px;padding:16px 22px 14px;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.25);min-width:52%;max-width:62%}
.ticket::before,.ticket::after{content:"";position:absolute;top:50%;width:18px;height:18px;margin-top:-9px;border-radius:50%;background:var(--deep)}
.ticket::before{left:-9px}.ticket::after{right:-9px}
.ticket small{display:block;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--green);margin-bottom:6px}
.ticket b{display:block;white-space:nowrap;font:800 clamp(1.25rem,3.2vw,1.9rem)/1 'Inter',sans-serif;letter-spacing:.1em;color:var(--deep);direction:ltr}
.ticket i{display:block;margin-top:9px;font-style:normal;font-size:12px;color:var(--muted);border-top:1.5px dashed rgba(18,56,41,.18);padding-top:8px}
.av{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:5px}
.av span{display:grid;place-items:center;width:clamp(40px,9vw,52px);height:clamp(40px,9vw,52px);border-radius:50%;background:#f6ecd6;color:var(--deep);font-weight:800;font-size:16px;box-shadow:0 0 0 3px var(--ring,#6fbf9a),0 10px 22px rgba(0,0,0,.25)}
.av em{font-style:normal;font-size:11px;font-weight:800;color:#fff;background:rgba(255,255,255,.14);border-radius:99px;padding:2px 8px;backdrop-filter:blur(4px)}
.chip{position:absolute;background:#fff;border-radius:16px;padding:11px 13px;box-shadow:0 16px 36px rgba(0,0,0,.22);font-size:12.5px;line-height:1.35;color:var(--ink);max-width:46%}
.chip strong{display:block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--green);margin-bottom:4px}
.chip .bar{height:6px;border-radius:6px;background:#efe6d3;margin-top:8px;overflow:hidden}.chip .bar i{display:block;height:100%;width:62%;background:var(--green);border-radius:6px}
.chip .sub{display:block;margin-top:5px;font-size:11px;color:var(--muted)}
.chip--task{top:6%;inset-inline-end:5%}
.chip--mistake{bottom:7%;inset-inline-start:5%}
.chip--mistake strong{color:#a16207}
.chip--live{bottom:9%;inset-inline-end:5%;display:flex;align-items:center;gap:10px;max-width:50%}
.chip--live .score{display:grid;place-items:center;width:38px;height:38px;flex:0 0 38px;border-radius:50%;background:conic-gradient(var(--green) 87%,#e7dfcf 0);font-weight:800;font-size:12px}
.chip--live .score span{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#fff}
.chip--live .ar,.vig .ayah{font-family:'Noto Naskh Arabic',serif}
.float{animation:float 6s ease-in-out infinite}.float.d2{animation-delay:-2s}.float.d3{animation-delay:-4s}
@keyframes float{0%,100%{translate:0 0}50%{translate:0 -6px}}
@media(prefers-reduced-motion:reduce){.float{animation:none}}
[dir=rtl] .ticket small,[dir=rtl] .chip strong{letter-spacing:0;text-transform:none;font-size:12px}
/* step vignettes */
.vig{position:relative;height:230px;border-radius:28px;margin-bottom:26px;overflow:hidden;display:grid;place-items:center;padding:22px;background:linear-gradient(160deg,#fbf6ea,#efe5d1);border:1px solid var(--line)}
.vig--dark{background:var(--deep)}
.vig--dark::before{content:"";position:absolute;inset:0;background-image:inherit}
.codes{display:flex;gap:6px;direction:ltr}.codes b{display:grid;place-items:center;width:30px;height:40px;border-radius:9px;background:#fff;font:800 18px Inter;color:var(--deep);box-shadow:0 6px 14px rgba(18,56,41,.12)}
.codes b:nth-child(-n+3){background:var(--green);color:#fff}
.joins{display:flex;justify-content:center;margin-top:18px}.joins span{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#f6ecd6;font-weight:800;color:var(--deep);border:3px solid #fbf6ea;margin-inline-start:-10px;box-shadow:0 6px 12px rgba(18,56,41,.12)}
.joins span:first-child{margin-inline-start:0}.joins span.more{background:var(--deep);color:#f1d692;font-size:12px}
.vig .ayah{font-size:clamp(1.35rem,2.4vw,1.6rem);line-height:2;color:var(--deep);text-align:center;direction:rtl}
.vig--mis{padding-top:46px}.vig--mis .ayah{font-size:clamp(1.15rem,2vw,1.35rem);line-height:2.1}
.vig .pills{display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap}
.vig .pills span{font-size:12px;font-weight:800;padding:6px 11px;border-radius:99px;background:#fff;color:var(--deep);box-shadow:0 4px 10px rgba(18,56,41,.08)}
.vig .pills span:first-child{background:var(--green);color:#fff}
.vig mark{background:rgba(213,154,42,.16);color:inherit;border-radius:8px;padding:0 4px;text-decoration:underline 3px #d59a2a;text-underline-offset:10px}
.vig .tag{display:inline-block;margin-top:10px;font-size:12px;font-weight:800;color:#a16207;background:#fbefd9;border-radius:99px;padding:6px 12px}
.vig .ring{position:absolute;top:14px;inset-inline-end:16px;width:46px;height:46px;border-radius:50%;background:conic-gradient(#d59a2a 68%,#e7dfcf 0);display:grid;place-items:center;font-weight:800;font-size:13px}
.vig .ring span{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#fbf6ea}
@media(max-width:400px){.av--5{display:none}.codes{gap:4px}.codes b{width:25px;height:34px;font-size:15px}.vig{padding:16px}}
@media(max-width:580px){.scene{border-radius:28px;aspect-ratio:1/1.24}.chip--task .sub{display:none}.chip--task{top:4%}.chip--mistake{bottom:4%}.chip--live{bottom:5%}.hb li{text-align:start}.chip{font-size:11.5px;padding:9px 10px;border-radius:13px}.chip strong{font-size:10px}.ticket{padding:12px 16px 10px}.ticket i{font-size:11px}.av em{font-size:10px}}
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
@media(max-width:900px){.scene{max-width:440px}.hero__grid,.feature,.pilot,.ben,.flow{grid-template-columns:1fr}.hb{justify-items:center}.flow{gap:56px}.hero__grid,.feature{text-align:center}.hero__lede{margin-inline:auto}.hero__actions,.hero__proof{justify-content:center}.phone-wrap{margin-top:25px}.truth-grid,.steps,.safe{grid-template-columns:1fr}.truth-grid{gap:0}.truth{border-bottom:1px solid rgba(255,255,255,.1)}.feature-copy>p{margin-inline:auto}.checks{text-align:start}.feature--flip .screen-card{order:0}.teacher{grid-template-columns:1fr;text-align:center}.nav__links a:not(.button){display:none}}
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
  const faq = [0, 1, 3, 4].map((i) => p.faq[i]);
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  const pageLd = { '@context': 'https://schema.org', '@type': 'WebPage', name: p.title, description: p.desc, url, inLanguage: L, publisher: { '@type': 'Organization', name: 'QariAI', url: SITE } };
  const S = SCREENS[L];
  const codeWord = S.codeLabel.split('·')[0].trim();
  const [mis1, mis2] = S.mistakesTxt.split('·').map((x) => x.trim());
  const people = [[S.rows[0][0], S.rows[0][2], '#6fbf9a', 14, 19], [S.rows[1][0], S.rows[1][2], '#6fbf9a', 36, 11], [S.rows[2][0], S.rows[2][2], '#e0a43a', 89, 49], [S.rows[3][0], '–', '#9aa79f', 11, 52], [rtl ? 'ز' : 'Z', '', '#6fbf9a', 50, 72]];
  const initial = (n) => [...n][0].replace(/[إأآ]/, 'ا');
  const sceneHtml = `<div class="scene" role="img" aria-label="${esc(p.alt[0])}">
            <svg class="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${people.map(([, , , x, y]) => `<path d="M50 50 Q ${(x + 50) / 2 + (y < 50 ? 8 : -8)} ${(y + 50) / 2} ${x} ${y}" stroke="#f1d692" stroke-opacity=".35" stroke-width=".35" stroke-dasharray="1.2 1.2" fill="none"/>`).join('')}</svg>
            ${people.map(([n, sc, ring, x, y], i) => `<div class="av av--${i + 1} float d${(i % 3) + 1}" style="left:${rtl ? 100 - x : x}%;top:${y}%;--ring:${ring}"><span>${initial(n)}</span>${sc && sc !== '–' ? `<em>${sc}</em>` : ''}</div>`).join('')}
            <div class="ticket"><small>${codeWord}</small><b>QF7K-2M9X</b><i>${S.className}</i></div>
            <div class="chip chip--task float d2"><strong>${S.taskTitle}</strong>${S.task}<div class="bar"><i></i></div><span class="sub">${S.taskDone}</span></div>
            <div class="chip chip--mistake float d3"><strong>${S.mistakes}</strong>${mis1}</div>
            <div class="chip chip--live float"><span class="score"><span>${S.rows[1][2]}</span></span><div><b>${S.rows[1][0]}</b><span class="sub"><span class="ar">${S.ses[0][0]}</span> · ${S.rows[1][1].split('·')[0].trim()}</span></div></div>
          </div>`;
  const ayah = 'تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ <mark>عَلَىٰ</mark> كُلِّ شَيْءٍ قَدِيرٌ';
  const vig = [
    `<div class="vig"><div><div class="codes">${'QF7K2M9X'.split('').map((c) => `<b>${c}</b>`).join('')}</div><div class="joins">${S.rows.slice(0, 4).map(([n]) => `<span>${initial(n)}</span>`).join('')}<span class="more">+20</span></div></div></div>`,
    `<div class="vig"><div><div class="ayah">تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ</div><div class="pills"><span>${S.kinds[0]}</span><span>×3</span><span>${S.dueVal}</span></div></div></div>`,
    `<div class="vig vig--mis"><span class="ring"><span>${S.s2[0][0]}</span></span><div style="text-align:center"><div class="ayah">${ayah}</div><span class="tag">${mis2}</span></div></div>`,
  ];
  const langRow = LANGS.filter((x) => x !== L).map((x) => `<a href="${SLUGS[x]}" hreflang="${x}">${LANG_NAMES[x]}</a>`).join(' · ');
  const arabicFont = `<link href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">` + (rtl ? `
<style>html[lang="${L}"] body,html[lang="${L}"] h1,html[lang="${L}"] h2,html[lang="${L}"] h3,html[lang="${L}"] p,html[lang="${L}"] li,html[lang="${L}"] a,html[lang="${L}"] span,html[lang="${L}"] button,html[lang="${L}"] summary,html[lang="${L}"] label,html[lang="${L}"] input,html[lang="${L}"] select,html[lang="${L}"] textarea{font-family:'Noto Naskh Arabic','Inter',sans-serif}</style>` : '');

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
          <ul class="hb">${p.hb.map((x) => `<li>${x}</li>`).join('')}</ul>
          <div class="hero__actions">
            <a class="button button--solid" href="#pilot" data-ga="teacher_hero_pilot">${p.ctaPilot}</a>
            <a class="button button--ghost" href="#how-it-works">${p.ctaHow}</a>
          </div>
          <div class="hero__proof">${p.proof.map((x) => `<span>${x}</span>`).join('')}</div>
        </div>
        <div>
          ${sceneHtml}
        </div>
      </div>
    </section>

    <section id="how-it-works" class="section section--paper">
      <div class="shell">
        <div class="section-head">
          <span class="kicker">${p.howK}</span>
          <h2>${p.howH}</h2>
        </div>
        <div class="flow">
          ${p.steps.map(([h, t], i) => `<article class="flow__step">${vig[i]}<span class="step__number">${rtl ? (L === 'ar' ? '١٢٣' : '۱۲۳')[i] : i + 1}</span><h3>${h}</h3><p>${t}</p></article>`).join('\n          ')}
        </div>
      </div>
    </section>

    <section class="section section--soft">
      <div class="shell">
        <div class="section-head">
          <span class="kicker">${p.safeK}</span>
          <h2>${p.safeH}</h2>
        </div>
        <div class="safe">
          ${p.safe.map(([h, t]) => `<article><h3>${h}</h3><p>${t}</p></article>`).join('\n          ')}
        </div>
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
          ${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n          ')}
        </div>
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
