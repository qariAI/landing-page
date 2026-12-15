// Renders the 4 Teacher Classroom phone screens for each language to images/teachers/<lang>-<n>.webp
// (via ImageMagick) and a 1200x630 share image og-<lang>.png,
// based on the Teacher Classroom mockup. Needs Playwright + Chrome:
//   node scripts/teacher-classroom/screens.mjs [outDir]
import { createRequire } from 'module';
import { mkdirSync, readFileSync, rmSync } from 'fs';
import { execFileSync } from 'child_process';
import { tmpdir } from 'os';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { LANGS, SCREENS, PAGES } from './strings.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'); // set NODE_PATH=$(npm root -g) for a global install
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(process.argv[2] || `${root}/images/teachers`);
mkdirSync(out, { recursive: true });

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');
:root{--ink:#15201B;--muted:#57615A;--green:#0B6E52;--sand:#EAE1D0;--page:#F7F4EC;--amber:#B7791F}
*{box-sizing:border-box}body{margin:0;background:transparent;font-family:Inter,'Noto Naskh Arabic',sans-serif;color:var(--ink);padding:0;display:flex;gap:20px;align-items:flex-start}
.ph{width:360px;height:760px;background:var(--page);overflow:hidden;display:flex;flex-direction:column}
.top{display:flex;align-items:center;gap:10px;padding:44px 16px 10px}.back{width:34px;height:34px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:18px;flex:none}
.t{font-weight:700;font-size:18px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.badge{font-size:11px;font-weight:600;background:var(--sand);padding:4px 8px;border-radius:99px}
.body{padding:4px 16px 16px;display:flex;flex-direction:column;gap:12px;overflow:hidden}
.card{background:#fff;border-radius:18px;padding:14px}
.code{background:var(--green);color:#fff;border-radius:20px;padding:16px}
.code .l{font-size:12px;opacity:.85}.code .c{font:700 30px/1.1 'Inter';letter-spacing:4px;margin:6px 0 10px;direction:ltr;text-align:start}
.row{display:flex;gap:8px}.btn{flex:1;text-align:center;font-weight:600;font-size:13px;padding:10px;border-radius:12px;background:rgba(255,255,255,.16)}
.btn.w{background:#fff;color:var(--green)}.btn.g{background:var(--green);color:#fff}.btn.o{background:#fff;border:1.5px solid var(--sand);color:var(--ink)}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.st{background:#fff;border-radius:14px;padding:10px 6px;text-align:center}
.st b{display:block;font-size:20px}.st span{font-size:11px;color:var(--muted);line-height:1.3;display:block}
.h{font-weight:700;font-size:14px;display:flex;justify-content:space-between;gap:8px;align-items:baseline}.h span{font-weight:500;color:var(--muted);font-size:12px;white-space:nowrap}
.stu{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #F0EBE0}.stu:first-of-type{border-top:0}
.av{width:34px;height:34px;border-radius:50%;background:var(--sand);display:grid;place-items:center;font-weight:700;font-size:13px;flex:none}
.nm{flex:1;min-width:0}.nm b{font-size:14px;display:block}.nm small{color:var(--muted);font-size:11px}
.sc{font-weight:700;font-size:14px;text-align:end}.sc small{display:block;font-weight:500;font-size:10px;color:var(--muted)}
.dot{width:8px;height:8px;border-radius:50%;display:inline-block;margin-inline-end:4px}
.bar{height:6px;background:var(--sand);border-radius:6px;overflow:hidden;margin-top:6px}.bar i{display:block;height:100%;background:var(--green)}
.week{display:flex;gap:5px;justify-content:space-between;margin-top:8px}.d{flex:1;text-align:center;font-size:10px;color:var(--muted);white-space:nowrap}
.d i{display:block;height:28px;border-radius:8px;background:var(--sand);margin-bottom:4px}.d i.on{background:var(--green)}
.ses{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-top:1px solid #F0EBE0;font-size:13px}
.ar{font-family:'Noto Naskh Arabic';font-size:15px}
.pill{font-size:11px;font-weight:600;padding:3px 8px;border-radius:99px;background:#E3F1EB;color:var(--green);white-space:nowrap}.pill.a{background:#FBEFD9;color:var(--amber)}
.inp{border:1.5px solid var(--sand);border-radius:12px;padding:11px;font-size:14px;background:#fff}
.lbl{font-size:12px;color:var(--muted);margin-bottom:4px}
.seg{display:flex;background:var(--sand);border-radius:12px;padding:3px}.seg div{flex:1;text-align:center;font-size:12px;font-weight:600;padding:8px;border-radius:9px}.seg .on{background:#fff}
.codebox{display:flex;gap:6px;justify-content:center}.codebox div{width:36px;height:46px;border:1.5px solid var(--sand);background:#fff;border-radius:10px;display:grid;place-items:center;font-weight:700;font-size:20px}
[dir=rtl] body,[dir=rtl] .ph{font-family:'Noto Naskh Arabic',Inter,sans-serif}
[dir=rtl] .ph{line-height:1.3}[dir=rtl] .stu{padding:6px 0}[dir=rtl] .body{gap:10px}[dir=rtl] .card{padding:12px 14px}
[dir=rtl] .st span,[dir=rtl] .nm small,[dir=rtl] .lbl{font-size:12px}
`;

function page(L) {
  const s = SCREENS[L];
  const rtl = s.dir === 'rtl';
  const back = rtl ? '›' : '‹';
  const dot = ['var(--green)', 'var(--green)', 'var(--amber)', '#C9C2B3'];
  const initial = (n) => [...n][0].replace(/[إأآ]/, 'ا');
  const sesPill = (v, i) => `<span class="pill${i === 0 ? ' a' : ''}">${v}</span>`;
  return `<!DOCTYPE html><html dir="${s.dir}" lang="${L}"><head><meta charset="utf-8"><style>${CSS}</style></head><body>
<div class="ph" id="s1">
 <div class="top"><div class="back">${back}</div><div class="t">${s.className}</div><div class="badge">${s.teacher}</div></div>
 <div class="body">
  <div class="code"><div class="l">${s.codeLabel}</div><div class="c">QF7K-2M9X</div>
   <div class="row"><div class="btn w">${s.share}</div><div class="btn">${s.qr}</div></div></div>
  <div class="stats">${[s.st1, s.st2, s.st3].map(([b, t]) => `<div class="st"><b>${b}</b><span>${t}</span></div>`).join('')}</div>
  <div class="card"><div class="h">${s.taskTitle} <span>${s.due}</span></div>
   <div style="font-size:13px;margin-top:6px">${s.task}</div>
   <div class="bar"><i style="width:62%"></i></div><div style="font-size:11px;color:var(--muted);margin-top:5px">${s.taskDone}</div></div>
  <div class="card"><div class="h">${s.students} <span>${s.byActive}</span></div>
   ${s.rows.map(([n, m, sc], i) => `<div class="stu"><div class="av">${initial(n)}</div><div class="nm"><b>${n}</b><small><span class="dot" style="background:${dot[i]}"></span>${m}</small></div><div class="sc">${sc}<small>${s.tajweed}</small></div></div>`).join('')}
  </div>
 </div></div>

<div class="ph" id="s2">
 <div class="top"><div class="back">${back}</div><div class="t">${s.stuName}</div><div class="badge">${s.student}</div></div>
 <div class="body">
  <div class="card"><div class="h">${s.practice} <span>${s.days7}</span></div>
   <div class="week">${s.days.map((d, i) => `<div class="d"><i${i === 1 ? ' class="on"' : ''}></i>${d}</div>`).join('')}</div></div>
  <div class="stats">${s.s2.map(([b, t]) => `<div class="st"><b>${b}</b><span>${t}</span></div>`).join('')}</div>
  <div class="card"><div class="h">${s.stuTask} <span class="pill a">${s.oneOf3}</span></div></div>
  <div class="card"><div class="h">${s.recent}</div>
   ${s.ses.map(([a, m, v], i) => `<div class="ses"><div><span class="ar">${a}</span><br><small style="color:var(--muted)">${m}</small></div>${sesPill(v, i)}</div>`).join('')}
  </div>
  <div class="card"><div class="h">${s.mistakes}</div><div style="font-size:13px;margin-top:6px;color:var(--muted)">${s.mistakesTxt}</div></div>
  <div class="row"><div class="btn g">${s.nudge}</div><div class="btn o">${s.remove}</div></div>
 </div></div>

<div class="ph" id="s3">
 <div class="top"><div class="back">${back}</div><div class="t">${s.newTask}</div></div>
 <div class="body">
  <div><div class="lbl">${s.what}</div><div class="seg">${s.kinds.map((k, i) => `<div${i === 0 ? ' class="on"' : ''}>${k}</div>`).join('')}</div></div>
  <div><div class="lbl">${s.surahAyahs}</div><div class="inp">${s.surahVal}</div></div>
  <div><div class="lbl">${s.times}</div><div class="seg">${s.timesOpts.map((k, i) => `<div${i === 2 ? ' class="on"' : ''}>${k}</div>`).join('')}</div></div>
  <div><div class="lbl">${s.dueL}</div><div class="inp">${s.dueVal}</div></div>
  <div><div class="lbl">${s.note}</div><div class="inp" style="height:70px;color:var(--muted)">${s.noteVal}</div></div>
  <div class="btn g" style="flex:none;padding:14px;font-size:15px">${s.assign}</div>
 </div></div>

<div class="ph" id="s4">
 <div class="top"><div class="back">${back}</div><div class="t">${s.myClass}</div></div>
 <div class="body">
  <div class="card" style="text-align:center"><div style="font-weight:700;font-size:16px">${s.join}</div>
   <div style="font-size:13px;color:var(--muted);margin:6px 0 12px">${s.joinSub}</div>
   <div class="codebox" dir="ltr">${'QF7K2M9X'.split('').map((c) => `<div>${c}</div>`).join('')}</div></div>
  <div class="card"><div class="h">${s.className} <span>${s.teacherName}</span></div>
   <div style="font-size:14px;margin-top:10px">${s.myTask}</div>
   <div class="bar"><i style="width:33%"></i></div><div style="font-size:12px;color:var(--muted);margin-top:5px">${s.myProg}</div>
   <div class="btn g" style="margin-top:12px;padding:12px">${s.start}</div></div>
  <div class="card"><div class="h">${s.ranking}</div>
   ${s.rank.map(([r, n, x], i) => `<div class="stu"${i === 2 ? ' style="background:#E3F1EB;border-radius:12px;padding-inline:8px"' : ''}><div class="av">${r}</div><div class="nm"><b>${n}</b></div><div class="sc">${x}</div></div>`).join('')}
  </div>
 </div></div>
</body></html>`;
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
const ctx1 = await browser.newContext({ viewport: { width: 1200, height: 630 } });
const pg = await ctx.newPage();
for (const L of process.argv[3] ? process.argv[3].split(',') : LANGS) {
  await pg.setContent(page(L), { waitUntil: 'networkidle' });
  await pg.evaluate(() => document.fonts.ready);
  for (let n = 1; n <= 4; n++) {
    const tmp = `${tmpdir()}/tc-${L}-${n}.png`;
    await pg.locator(`#s${n}`).screenshot({ path: tmp });
    execFileSync('convert', [tmp, '-quality', '82', `${out}/${L}-${n}.webp`]);
    rmSync(tmp);
  }
  // share image: headline + two screens
  const p = PAGES[L], rtl = SCREENS[L].dir === 'rtl';
  const b64 = (n) => 'data:image/webp;base64,' + readFileSync(`${out}/${L}-${n}.webp`).toString('base64');
  const og = await ctx1.newPage();
  await og.setContent(`<!DOCTYPE html><html dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Spectral:wght@700;800&family=Inter:wght@700;800&family=Noto+Naskh+Arabic:wght@700&display=swap');
body{margin:0;width:1200px;height:630px;overflow:hidden;background:#f4efe4;display:flex;align-items:center;gap:40px;padding:0 70px;box-sizing:border-box;font-family:${rtl ? "'Noto Naskh Arabic'" : 'Inter'},sans-serif}
.c{flex:1}.k{color:#0b6e52;font-weight:800;font-size:20px;margin-bottom:18px;${rtl ? '' : 'letter-spacing:.08em;text-transform:uppercase'}}
h1{font-family:${rtl ? "'Noto Naskh Arabic'" : 'Spectral'},serif;color:#123829;font-size:${rtl ? 52 : 64}px;line-height:${rtl ? 1.4 : 1};margin:0;${rtl ? '' : 'letter-spacing:-.04em'}}h1 em{display:block;color:#be8a2c;font-style:normal}
.l{display:flex;align-items:center;gap:12px;margin-top:30px;font:800 24px Inter;color:#123829}.l i{width:40px;height:40px;border-radius:10px;background:#0b6e52;display:block}
.p{display:flex;gap:18px;align-items:flex-start}.p div{width:236px;padding:7px;border-radius:32px;background:#111a16;box-shadow:0 24px 50px rgba(18,56,41,.25)}.p div+div{margin-top:60px}
.p img{width:100%;display:block;border-radius:26px}</style></head><body>
<div class="c"><div class="k">${p.eyebrow}</div><h1>${p.h1} <em>${p.h1em}</em></h1><div class="l" dir="ltr"><i></i>QariAI</div></div>
<div class="p"><div><img src="${b64(1)}"></div><div><img src="${b64(4)}"></div></div></body></html>`, { waitUntil: 'networkidle' });
  await og.evaluate(() => document.fonts.ready);
  await og.screenshot({ path: `${out}/og-${L}.png` });
  await og.close();
  console.log('rendered', L);
}
await browser.close();
