const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const entries = [
  {file:'hifz.html', route:'/hifz', label:'Hands-free Hifz', copy:'QariAI follows word by word and displays how long you have paused.', duration:'4 seconds', caption:'Illustrative example, not an app screenshot.'},
  {file:'ar/hifz-al-quran.html', route:'/ar/hifz-al-quran', label:'الحفظ دون لمس', copy:'يتابعك QariAI كلمةً كلمة ويعرض مدة توقّفك عن التلاوة.', duration:'٤ ثوانٍ', caption:'مثال توضيحي، وليس لقطة شاشة من التطبيق.'}
];
let checks=0;
function check(v,d){assert.ok(v,d);checks++;}
function equal(a,b,d){assert.equal(a,b,d);checks++;}
function verify(html,e,vercel){
  const {file,route,label,copy,duration,caption}=e;
  const p=file+': ';
  check(vercel.rewrites.some(x=>x.source===route&&x.destination==='/'+file),p+'route retained');
  check(html.includes('<link rel="canonical" href="https://qariai.app'+route+'">'),p+'canonical retained');
  check(html.match(/<p class="hero__soon">([^<]+)<\/p>/)[1].includes(copy),p+'owner-confirmed pause-duration behaviour');
  check(!/hint|تلميح|بلا شاشة|هكذا تكمل الآية|تسمع كيف تكمل الآية|Here is how it goes on|you hear how it goes on/i.test(html),p+'no false hint claims or old label');
  check(!/hifz-live\.(?:js|css)|id="hifz-live"|data-phase="qari"/.test(html),p+'obsolete demo disabled on this page');
  const illustration=html.match(/<div class="hifz-pause-example">([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/);
  check(illustration,p+'illustrative example exists');
  check(illustration[0].includes(label),p+'correct feature label');
  check(illustration[0].includes('<strong class="hifz-pause-example__duration">'+duration+'</strong>'),p+'pause duration shown');
  check(illustration[0].includes(caption),p+'visible example disclaimer');
  check(!/<(?:button|audio|video|img|input|script)\b/i.test(illustration[0]),p+'no false interactive controls, screenshot, or audio');
  check(html.includes('width:min(100%,335px)')&&html.includes('font-size:clamp(2rem,8vw,3rem)'),p+'responsive illustration');
  check(html.includes('src="/hifz-play-attribution.js"'),p+'existing attribution script retained');
  equal([...html.matchAll(/href="https:\/\/play\.google\.com\/store\/apps\/details\?id=app\.qari\.ai[^"]*"/g)].length,3,p+'all three existing Play CTA destinations retained');
  check(html.includes('href="#how-it-works"'),p+'existing guide link retained');
  check(html.includes('id="how-it-works"'),p+'existing Hifz guide retained');
  const schema=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  check(schema.length>0,p+'schema valid');
  if(file.startsWith('ar/'))check(html.includes('جديد: الحفظ دون لمس'),p+'exact Arabic app label in hero');
}
module.exports={entries,verify,count:()=>checks};
if(require.main===module){
  const root=path.resolve(__dirname,'..');
  const vercel=JSON.parse(fs.readFileSync(path.join(root,'vercel.json'),'utf8'));
  for(const e of entries)verify(fs.readFileSync(path.join(root,e.file),'utf8'),e,vercel);
  console.log(checks+' Hifz pause-copy assertions passed');
}
