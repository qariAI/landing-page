const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const groups = [
  {
    "id": "tajweed-noon",
    "heading": "أحكام النون الساكنة والتنوين",
    "example": "مِنْ <span class=\"highlight\">عِ</span>لْمٍ"
  },
  {
    "id": "tajweed-meem",
    "heading": "أحكام الميم الساكنة",
    "example": "تَرْمِيهِمْ <span class=\"highlight\">بِ</span>حِجَارَةٍ"
  },
  {
    "id": "tajweed-madd",
    "heading": "أحكام المدود",
    "example": "قَالَ"
  },
  {
    "id": "tajweed-qalqalah",
    "heading": "القلقلة",
    "example": "يَ<span class=\"highlight\">ق</span>ْطَعُونَ"
  },
  {
    "id": "tajweed-tafkhim",
    "heading": "التفخيم والترقيق",
    "example": null
  },
  {
    "id": "tajweed-idgham",
    "heading": "إدغام المتماثلين والمتجانسين والمتقاربين",
    "example": null
  },
  {
    "id": "tajweed-other",
    "heading": "أحكام أخرى",
    "example": null
  }
];
let checks=0;
function check(v,d){assert.ok(v,d);checks++;}
function equal(a,b,d){assert.equal(a,b,d);checks++;}
function verify(html,vercel){
  check(vercel.rewrites.some(r=>r.source==='/ar/tajweed-rules'&&r.destination==='/ar/tajweed-rules.html'),'Arabic public route preserved');
  check(/<html\b[^>]*lang="ar"[^>]*dir="rtl"/.test(html),'RTL Arabic document preserved');
  check(html.includes('<link rel="canonical" href="https://qariai.app/ar/tajweed-rules">'),'Canonical preserved');
  const chart=html.match(/<section class="tajweed-quick" dir="rtl" aria-labelledby="tajweed-quick-heading">([\s\S]*?)<\/section>/);
  check(chart,'RTL quick-reference section exists');
  const section=chart[0];
  check(chart.index<html.indexOf('<h2>ما هو التجويد ولماذا يهمّك؟</h2>'),'Chart precedes detailed guide');
  check(section.includes('id="tajweed-quick-heading"'),'Chart accessible heading');
  check(section.includes('<caption>أقسام التجويد والأحكام الواردة في الدليل</caption>'),'Table caption');
  equal([...section.matchAll(/<th scope="col">/g)].length,2,'Two column headers');
  equal([...section.matchAll(/<th scope="row">/g)].length,groups.length,'Every family has a row header');
  equal([...section.matchAll(/<tbody>[\s\S]*?<\/tbody>/g)].length,1,'One semantic tbody');
  for(const group of groups){
    check(section.includes('href="#'+group.id+'">'+group.heading+'</a>'),'Descriptive link '+group.id);
    equal([...html.matchAll(new RegExp('id="'+group.id+'"','g'))].length,1,'Unique target '+group.id);
    check(html.includes('<h2 id="'+group.id+'">'+group.heading+' <span class="rule-count">'),'Target is existing section '+group.id);
    if(group.example){
      check(section.includes(group.example),'Existing example in chart '+group.id);
      check(html.slice(chart.index+section.length).includes(group.example),'Exact example retained in detailed guide '+group.id);
    }
  }
  equal([...section.matchAll(/<a\b[^>]*href="/g)].length,groups.length,'Only existing section jump links added');
  check(!/<(?:input|form|audio|video|script|button|iframe|img)\b/i.test(section),'Static no sign-in, mic, controls or generated media');
  check(!/الذكاء الاصطناعي|سجّل|ميكروفون|ألف ثانية|وَقَ<span class="highlight">بْ/i.test(section),'No AI/audio promise or unresolved legacy examples repeated');
  check(section.includes('لا يغني عن الشرح والتدرّب مع معلّم'),'Teacher complement');
  check(html.includes('table-layout:fixed')&&html.includes('overflow-wrap:anywhere'),'Small-screen wrapping');
  check(html.includes('@media(max-width:480px)')&&html.includes('width:38%'),'Responsive two-column chart');
  check(html.includes('min-height:44px')&&html.includes('.tajweed-quick__table a:focus-visible'),'Tap targets and keyboard outline');
  check(html.includes('scroll-margin-top:112px'),'Sticky-nav anchor offset');
  check(html.includes('@media print')&&html.includes('break-inside:avoid'),'Scoped print styles without hiding original article');
}
module.exports={verify,count:()=>checks};
if(require.main===module){
  const root=path.resolve(__dirname,'..');
  verify(fs.readFileSync(path.join(root,'ar/tajweed-rules.html'),'utf8'),JSON.parse(fs.readFileSync(path.join(root,'vercel.json'),'utf8')));
  console.log(checks+' Arabic Tajweed quick chart checks passed');
}
