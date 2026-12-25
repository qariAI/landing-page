import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
const read = path => readFileSync(path,'utf8');
const json = path => JSON.parse(read(path));
function bundle(path) {
  const source = read(path);
  const start = source.indexOf('JSON.parse(`[{"id":"r:');
  assert.ok(start >= 0);
  const body = source.slice(start + 'JSON.parse(`'.length).match(/^(?:\\.|[^`\\])*/s)[0];
  return JSON.parse(body.replace(/\\([\\`$nrt])/g, (_, c) => ({n:'\n',r:'\r',t:'\t'}[c] ?? c)));
}
const catalogue = bundle('arabic-roots-app.html');
test('nonverbs never point at verb templates and verbs agree with their numbered forms', () => {
  for (const root of catalogue) for (const entry of root.derivations) {
    const id = entry.patternId?.match(/^p:f(\d+)$/);
    if (entry.pos === 'verb') assert.equal(Number(id?.[1]), entry.form, entry.vocalized);
    else assert.ok(!id, entry.vocalized);
  }
});
test('keep salam distinct from ladder and the verb', () => {
  const item = catalogue.find(r=>r.id==='r:سلم').derivations.find(w=>w.vocalized==='سَلَم');
  assert.deepEqual([item.pos,item.wazn,item.meaning,item.quranCount,item.firstRef,item.example],
    ['noun','فَعَل','submission, advance payment',5,'4:90',undefined]);
});

test('static root rows and data agree with the interactive app', () => {
  const data=json('data/arabic-roots.json');
  const dir='arabic-roots/root/';
  const pages=readdirSync(dir).filter(x=>x.endsWith('.html')).map(x=>read(dir+x)).join('\n');
  assert.ok(!pages.includes('advance payment, ladder'));
  assert.doesNotMatch(pages,/<td>(?!verb \(form )[^<]*\(form \d+\)<\/td>/);
  assert.match(pages,/submission, advance payment<\/strong><\/td><td>5×/);
  for(const r of catalogue){
    const other=data.find(x=>x.id===r.id);
    assert.deepEqual(other.derivations,r.derivations.map(({id,...fields})=>fields),r.id);
  }
});
