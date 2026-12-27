'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {KEY, localDate, parseDate, addDays, formatDate, normalize, distribute, buildPlan, cleanState, storageRead, storageWrite} = require('../academy/hifz-ramadan-planner.js');
const input = (patch = {}) => ({start:'2027-02-08',days:'30',unit:'pages',mode:'total',goal:'604',pace:'3.5',budget:'90',revision:'20',portions:'Al-Mulk 1–10\nAl-Fātiḥah',...patch});
test('29 and 30-day total plans preserve the exact integer total and final date',()=>{
  for (const days of [29,30]) {
    const plan=buildPlan(input({days}));
    assert.equal(plan.rows.length,days);
    assert.equal(plan.rows.reduce((s,r)=>s+r.amount,0),604);
    assert.equal(plan.rows[days-1].date,days===29?'2027-03-08':'2027-03-09');
    assert.ok(plan.rows.every(r=>Number.isInteger(r.amount)));
    assert.ok(Math.max(...plan.rows.map(r=>r.amount))-Math.min(...plan.rows.map(r=>r.amount))<=1);
  }
});
test('7-day daily personal goal multiplies exactly; revision separately rotates',()=>{
  const plan=buildPlan(input({days:7,mode:'daily',goal:'2',unit:'ayahs',pace:'2',budget:'30',revision:'10'}));
  assert.equal(plan.total,14); assert.equal(plan.rows.length,7);
  assert.ok(plan.rows.every(r=>r.amount===2&&r.readingMinutes===4&&r.revisionMinutes===10&&r.minutes===14));
  assert.equal(plan.rows[0].revisionPortion,'Al-Mulk 1–10');assert.equal(plan.rows[1].revisionPortion,'Al-Fātiḥah');assert.equal(plan.rows[2].revisionPortion,'Al-Mulk 1–10');
});
test('whole targets from zero through 1,000 split exactly, with low-goal rest days',()=>{
  for(const days of [7,29,30]) for(let total=0; total<=1000; total+=1) {
    const a=distribute(total,days);
    assert.equal(a.length,days);assert.equal(a.reduce((s,x)=>s+x,0),total);
    assert.ok(a.every(Number.isSafeInteger));assert.ok(Math.max(...a)-Math.min(...a)<=1);
  }
  const low=buildPlan(input({days:29,goal:'1',revision:'0',portions:''}));
  assert.equal(low.rows.filter(r=>r.amount===1).length,1);
  assert.equal(low.rows.filter(r=>r.amount===0).length,28);
});
test('revision-only plan permits zero reading and blank pace; no mastery claim implied',()=>{
  const plan=buildPlan(input({goal:'0',pace:'',revision:'10',portions:''}));
  assert.equal(plan.total,0);assert.ok(plan.rows.every(r=>r.readingMinutes===0&&r.revisionMinutes===10));
});
test('time budget flags only rows above budget, and estimates whole minutes',()=>{
  const plan=buildPlan(input({days:7,goal:'5',pace:'2.5',budget:'4',revision:'2'}));
  assert.equal(plan.rows.filter(r=>r.overBudget).length,5);
  assert.ok(plan.rows.filter(r=>r.amount>0).every(r=>r.minutes===5));
});
test('leap, month rollover, year rollover and DST boundaries stay date-only',()=>{
  for (const [date,offset,expected] of [
    ['2024-02-28',1,'2024-02-29'],['2024-02-28',2,'2024-03-01'],
    ['2027-03-13',2,'2027-03-15'],['2027-03-27',2,'2027-03-29'],
    ['2027-10-30',2,'2027-11-01'],['2026-12-31',1,'2027-01-01']
  ]) assert.equal(addDays(date,offset),expected);
  assert.equal(localDate(new Date(2027,0,1,0,1)),'2027-01-01');
  assert.equal(localDate(new Date(2026,11,31,23,59)),'2026-12-31');
  assert.equal(formatDate('2024-02-29'),'Thu, 29 Feb 2024');
  assert.throws(()=>parseDate('2027-02-29'));
});
test('invalid/empty input rejected; zero alone not a plan',()=>{
  for (const patch of [
    {start:''},{start:'2027-02-30'},{start:'2027-13-03'},{start:'9999-12-31'},
    {days:28},{days:'abc'},{unit:'unknown'},{mode:'weekly'},
    {goal:''},{goal:'1.5'},{goal:'-1'},{goal:'Infinity'},{goal:'100001'},
    {budget:''},{budget:'0'},{pace:''},{pace:'abc'},{pace:'0'},{pace:'Infinity'},
    {revision:''},{revision:'1.5'},{revision:'-1'},
    {goal:'0',revision:'0',portions:''},{revision:'0',portions:'Al-Mulk'},
    {portions:Array.from({length:31},()=> 'A').join('\n')},{portions:'x'.repeat(61)}
  ]) assert.throws(()=>normalize(input(patch)),JSON.stringify(patch));
});
test('corrupt storage, unavailable storage, sanitized progress and independent key',()=>{
  const existing='qariai_hifz_portions_v1';
  const data=new Map([[existing,JSON.stringify([{name:'Al-Mulk',id:'original'}])]]);
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const saved=cleanState({version:1,settings:input({days:7,goal:1,revision:10}),read:[0,6,6,99,'6'],revised:[1,1,9]});
  assert.deepEqual(saved.read,[6]);assert.deepEqual(saved.revised,[1]);
  assert.equal(storageWrite(storage,saved),true);
  assert.deepEqual(storageRead(storage).state,saved);
  assert.equal(storageWrite(storage,null),true);assert.equal(data.has(KEY),false);
  assert.deepEqual(JSON.parse(data.get(existing)),[{name:'Al-Mulk',id:'original'}]);
  data.set(KEY,'broken JSON');assert.equal(storageRead(storage).error,true);
  assert.equal(storageRead(null).error,true);assert.equal(storageWrite(null,saved),false);
});
