'use strict';
// Quranic Arabic Corpus (44:14:5), root Elm; the noun here is Form II passive,
// not the generic word مُعَلِّم (teacher). Keep the corrected attestation aligned.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const parse = p => JSON.parse(read(p));
const ar = 'مُعَلَّم', t = 'muʿallam', w = 'مُفَعَّل';
const canonical = {vocalized:ar,translit:t,wazn:w,patternId:null,pos:'passive participle',form:2,meaning:'one taught',quranCount:1,firstRef:'44:14'};
const data = parse('data/arabic-roots.json');
assert.equal(data.length, 139);
assert.equal(data.reduce((n,r)=>n+r.derivations.length,0),799);
const ilm = data.find(r => r.id==='r:علم');
assert.equal(ilm.quranCount,854);
assert.equal(ilm.ayahCount,728);
assert.equal(ilm.derivations.length,7);
assert.deepEqual(ilm.derivations.filter(d=>d.firstRef==='44:14'),[canonical]);
const detail = read('arabic-roots/root/e-l-m.html');
const rows = [...detail.matchAll(/<tr>(.*?)<\/tr>/gs)].map(m=>m[1]);
const row = rows.filter(r=>r.includes('https://quran.com/44/14'));
assert.equal(row.length,1);
for (const k of [ar,t,w,'passive participle (form 2)','one taught','1×']) assert.ok(row[0].includes(k),k);
assert.ok(!detail.includes('muʿallim'));
assert.ok(detail.includes('<link rel="canonical" href="https://qariai.app/arabic-roots/root/e-l-m">'));
const routes = parse('vercel.json').rewrites;
const locales = {
  en:['one taught','passive participle'],
  ar:['من تلقّى التعليم','اسم مفعول'],
  fr:['personne instruite','participe passif'],
  ms:['orang yang diajar','partisipel pasif'],
  tr:['kendisine öğretilen kişi',"edilgen ortaç (ism-i mef'ul)"],
  ur:['وہ شخص جسے سکھایا گیا','اسمِ مفعول'],
  ru:['тот, кого обучили','страдательное причастие'],
};
for (const [lang,[m,p]] of Object.entries(locales)) {
  const hub = lang==='en'?'arabic-roots-quran.html':lang+'/arabic-roots.html';
  const route = lang==='en'?'/arabic-roots':'/'+lang+'/arabic-roots';
  const html = read(hub);
  // Extract the assigned JSON array, ending at the next JS declaration.
  const tail = html.slice(html.indexOf('var D=')+6);
  const end = tail.indexOf(';');
  // A semicolon exists inside a translation; use a balanced JSON scan instead.
  let inString=false, escaped=false, depth=0, n=0;
  for (;n<tail.length;n++) {
    const c=tail[n];
    if(inString) { if(escaped) escaped=false; else if(c==='\\') escaped=true; else if(c==='"') inString=false; continue; }
    if(c==='"') inString=true;
    else if(c==='['||c==='{') depth++;
    else if(c===']'||c==='}') {depth--;if(depth===0)break;}
  }
  const rows = JSON.parse(tail.slice(0,n+1)).find(r=>r.rad==='علم').words;
  const linked = rows.filter(r=>r.ref==='44:14');
  assert.deepEqual(linked,[{ar,t,m,p,w,c:1,ref:'44:14'}],lang+' JS row');
  const card = html.match(/<div class="sb-ar" lang="ar" dir="rtl" data-ar="مُعَلَّم" data-r="علم">[^]*?44:14[^]*?<\/a>/);
  assert.ok(card,lang+' static card');
  for(const x of [ar,t,w,m,'https://quran.com/44/14']) assert.ok(card[0].includes(x),lang+' '+x);
  assert.ok(!html.includes('muʿallim'),lang+' old attribution absent');
  assert.ok(html.includes('<link rel="canonical" href="https://qariai.app'+route+'">'),lang+' canonical');
  assert.ok(routes.some(r=>r.source===route&&r.destination==='/'+hub),lang+' routed');
  const home = read(lang==='en'?'index.html':lang+'.html');
  assert.ok(home.includes("['"+ar+"','"+t+"','"+w+"','one taught']"),lang+' preview');
  assert.ok(home.includes("quiz:['"+ar+"','"+w+"'"),lang+' mini quiz');
  assert.ok(home.includes("['"+w+"','PASSIVE','"+ar+"','one taught']"),lang+' building round');
  assert.ok(!home.includes('muʿallim'),lang+' stale home derivation');
  if(lang!=='en') assert.ok(home.includes('"one taught": '+JSON.stringify(m)),lang+' translated gloss');
}
const app = read('arabic-roots-app.html');
const appEntry = app.match(/\{"id":"r:علم:6","vocalized":"مُعَلَّم"[^{}]*\}/);
assert.ok(appEntry,'browser app entry');
assert.deepEqual(JSON.parse(appEntry[0]),{id:'r:علم:6',...canonical});
assert.equal((app.match(/"firstRef":"44:14"/g)||[]).length,1);
assert.ok(app.includes('"word":"مُعَلِّم","meaning":"teacher"'),'Generic active participle pattern example preserved');
assert.ok(app.includes('"word":"مُعَلِّمُونَ"'),'Generic inflection example preserved');
console.log('PASS: canonical catalog, English detail, seven localized hub/preview data sets, browser app, count and route consistency');
