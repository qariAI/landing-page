'use strict';
// Regression for the standalone Roots browser app, whose JSX runtime is bundled into HTML.
// Evaluate ONLY the exact, bounded static legend expression with a local JSX record stub.
const fs = require('node:fs');
const path = require('node:path');

function validate(html) {
 const check=(ok,msg)=>{if(!ok)throw new Error(msg)};
 const anchor='(0,k.jsxs)(`div`,{className:`flex gap-4 text-[11px] text-mute mt-2`';
 const start=html.indexOf(anchor);
 check(start>=0&&start===html.lastIndexOf(anchor),'Expected a unique quiz legend');
 const after=html.indexOf(']})]}),(0,k.jsxs)(`div`,{children:[(0,k.jsx)(`div`,{className:`font-bold mb-2`,children:`Another way to practise`}',start);
 check(after>start,'Expected quiz legend before practice section');
 const fragment=html.slice(start,after+3);
 const k={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
 const legend=Function('k','return '+fragment)(k);
 const labels=[' passed',' below 6/10',' up next'], colors=['#059669','#ea580c','#dc2626'];
 check(legend.props.children.length===3,'Keep all 3 legend entries');
 for (let i=0;i<3;i++) {
   const span=legend.props.children[i];
   check(span.type==='span'&&Array.isArray(span.props.children),'Legend entry must not contain raw markup text');
   const [icon,...label]=span.props.children;
   check(icon.type==='svg'&&icon.props.viewBox==='0 0 24 24','Use SVG element');
   check(icon.props.children.type==='use'&&icon.props.children.props.href==='/icons/qa-icons.svg#qi-dot','Preserve established dot asset');
   check(icon.props['aria-hidden']===true&&icon.props.width==='1em'&&icon.props.height==='1em','Decorative icon size/accessibility');
   check(icon.props.style.color===colors[i]&&label.join('')===labels[i],'Retain status label and color');
 }
 const match=html.match(/<a href="([^"]+)"[^>]*>Get the QariAI app<\/a>/g);
 check(match&&match.length===1,'Exactly one browser app header CTA');
 const href=match[0].match(/href="([^"]+)"/)[1];
 check(href.startsWith('https://play.google.com/store/apps/details?id=app.qari.ai&amp;referrer='),'Exact Android destination and correctly escaped HTML query separator');
 const raw=href.slice('https://play.google.com/store/apps/details?id=app.qari.ai&amp;referrer='.length);
 check(!raw.includes('&')&&!raw.includes('#'),'No extra URL query parameters');
 check(decodeURIComponent(raw)==='utm_source=qariai_web&utm_medium=arabic_roots_app&utm_campaign=roots_web_to_android&utm_content=header','Distinct decoded browser-tool referrer');
 return 'PASS: quiz legend SVG element structure, labels, colors, decorative accessibility, Play app ID and complete decoded campaign';
}

console.log(validate(fs.readFileSync(path.join(__dirname, '../arabic-roots-app.html'), 'utf8')));
