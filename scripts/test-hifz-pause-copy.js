const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const entries = [
  {file:'hifz.html', route:'/hifz', label:'Hands-free Hifz', copy:'QariAI follows word by word and displays how long you have paused.', duration:'4 seconds', caption:'Illustrative example, not an app screenshot.'},
  {file:'ar/hifz-al-quran.html', route:'/ar/hifz-al-quran', label:'الحفظ دون لمس', copy:'يتابعك QariAI كلمةً كلمة ويعرض مدة توقّفك عن التلاوة.', duration:'٤ ثوانٍ', caption:'مثال توضيحي، وليس لقطة شاشة من التطبيق.'}
  ,{"file":"fr/memoriser-le-coran.html","label":"Hifz mains libres","desc":"Durée de la pause","duration":"4 secondes","caption":"Exemple illustratif, pas une capture d’écran de l’application.","copy":"Récitez de mémoire, téléphone posé. QariAI suit votre récitation mot à mot et affiche la durée de votre pause.","bad":["Le qari et vous récitez à tour de rôle","vous entendez la suite","Avec indice","Les versets avec un indice","Voici la suite."],"route":"/fr/memoriser-le-coran","attribution":false},
  {"file":"ms/hafazan-al-quran.html","label":"Hifz bebas tangan","desc":"Tempoh berhenti","duration":"4 saat","caption":"Contoh ilustrasi, bukan tangkapan skrin aplikasi.","copy":"Letakkan telefon di sisi dan baca daripada hafalan. QariAI mengikuti bacaan anda perkataan demi perkataan dan memaparkan tempoh anda berhenti.","bad":["Anda dan qari membaca bergilir","anda dengar sambungannya","Dengan bantuan","Ayat yang perlu bantuan","Beginilah sambungannya."],"route":"/ms/hafazan-al-quran","attribution":false},
  {"file":"tr/hafizlik.html","label":"Eller Serbest Hıfz","desc":"Duraklama süresi","duration":"4 saniye","caption":"Temsili örnek; uygulamanın ekran görüntüsü değildir.","copy":"Telefonunuzu bir kenara koyarak ezberden okuyun. QariAI okumanızı kelime kelime takip eder ve ne kadar süre durakladığınızı gösterir.","bad":["Kârî ile sırayla okursunuz","devamını duyarsınız","İpuçlu","İpucu gereken","Devamı böyle."],"route":"/tr/hafizlik","attribution":false},
  {"file":"ur/hifz-e-quran.html","label":"ہینڈز فری حفظ","desc":"وقفے کا دورانیہ","duration":"۴ سیکنڈ","caption":"یہ صرف ایک وضاحتی مثال ہے، ایپ کا اسکرین شاٹ نہیں۔","copy":"فون ایک طرف رکھ کر زبانی تلاوت کریں۔ QariAI آپ کی تلاوت کے ہر لفظ کے ساتھ چلتا ہے اور دکھاتا ہے کہ آپ کتنی دیر رکے ہیں۔","bad":["آپ اور قاری باری باری پڑھتے ہیں","آگے کا حصہ سنائی دیتا ہے","اشارے کے ساتھ","جن آیات میں اشارہ لگا","آیت یوں آگے چلتی ہے۔"],"route":"/ur/hifz-e-quran","attribution":false},
  {"file":"ru/zauchivanie-korana.html","label":"Хифз без рук","desc":"Длительность паузы","duration":"4 секунды","caption":"Иллюстративный пример, не скриншот приложения.","copy":"Читайте наизусть, отложив телефон. QariAI отслеживает чтение слово за словом и показывает, сколько времени длится пауза.","bad":["Вы читаете по очереди с чтецом","прозвучит продолжение","С подсказкой","Аяты с подсказкой","Дальше аят звучит так."],"route":"/ru/zauchivanie-korana","attribution":false}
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
  if(file==='hifz.html'||file==='ar/hifz-al-quran.html'){
    // The approved December 27 walkthrough replaced the static timer mockup.
    const figure=html.match(/<figure class="hf-hero-shot" data-hf-demo[\s\S]*?<\/figure>/);
    check(figure,p+'current illustrative walkthrough exists');
    check(figure[0].includes('data-pause-status=')&&figure[0].includes('3.2'),p+'visual pause duration shown');
    check(figure[0].includes('data-hf-fallback')&&figure[0].includes('data-hf-screen'),p+'static fallback and illustration retained');
    check(figure[0].includes('data-hf-toggle')&&figure[0].includes('data-hf-step'),p+'explicit demo controls retained');
    check(figure[0].includes(file==='hifz.html'?'Illustrative demo · no microphone':'عرض توضيحي · دون ميكروفون'),p+'visible no-microphone disclosure');
    check(!/<(?:audio|video|input)\b/i.test(figure[0]),p+'no audio or recording controls');
  }else{
    const illustration=html.match(/<div class="hifz-pause-example">([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/);
    check(illustration,p+'illustrative example exists');
    check(illustration[0].includes(label),p+'correct feature label');
    check(illustration[0].includes('<strong class="hifz-pause-example__duration">'+duration+'</strong>'),p+'pause duration shown');
    check(illustration[0].includes(caption),p+'visible example disclaimer');
    check(!/<(?:button|audio|video|img|input|script)\b/i.test(illustration[0]),p+'no false interactive controls, screenshot, or audio');
    check(html.includes('width:min(100%,335px)')&&html.includes('font-size:clamp(2rem,8vw,3rem)'),p+'responsive illustration');
  }
  if(e.attribution !== false) check(html.includes('src="/hifz-play-attribution.js"'),p+'existing attribution script retained');
  if(e.bad){for(const phrase of e.bad) check(!html.includes(phrase),p+'outdated translated claim removed: '+phrase);}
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
