const assert=require('node:assert/strict');
const fs=require('node:fs');
for (const file of ['index','ar','fr','ms','tr','ur','ru']) {
 const html=fs.readFileSync(file+'.html','utf8');
 const panel=html.match(/<div class="hh" role="tabpanel"[\s\S]*?<button type="button" class="hh-pause"[\s\S]*?<\/button>/)[0];
 assert.match(panel,/data-phase="you"/);
 assert.match(panel,/data-pause="[^"]+" data-unit="[^"]+"/);
 assert.match(panel,/class="hh-caught">0\/4/);
 assert.match(panel,/class="hh-eg">[^<]+<\/span>/);
 assert.equal([...panel.matchAll(/class="hh-line(?: is-now)?"/g)].length,4);
 assert.doesNotMatch(panel,/data-(?:qari|hint)|hh-line--qari|<audio\b|<video\b|<input\b/i);
 assert.match(html,/hero-hifz\.js\?v=20261230-accurate/);
 assert.match(html,/hero-hifz\.css\?v=20261230-accurate/);
 assert.doesNotMatch(html,/The qari helps if you pause|hear a hint when you pause|بلا شاشة|تسمع تلميحًا|vous entendez la suite|anda dengar sambungannya|devamını duyarsınız|آگے کا حصہ سنائی دیتا ہے|прозвучит продолжение/);
}
const js=fs.readFileSync('hero-hifz.js','utf8');
assert.match(js,/add\(a,'pause',i,800,j\*\.8\)/);
assert.doesNotMatch(js,/is-hint|HINTED|\bgetUserMedia\b|\bspeechSynthesis\b|\bAudio\(/);
assert.doesNotMatch(fs.readFileSync('idris-phase1/home.js','utf8'),/The qari helps if you pause/);
console.log('Seven localized homepage Hifz previews verified: no spoken-hint claims, visual pause data, silent illustration, current assets.');
