(function () {
  'use strict';
  const KEY = 'qariai_ramadan_plan_v1';
  const DAY_MS = 86400000;
  const DAYS = new Set([7, 29, 30]);
  const UNITS = { pages: 'page', ayahs: 'āyah', juz: 'juz' };

  function localDate(now = new Date()) {
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  }

  function parseDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Choose a valid start date.');
    const [year, month, day] = value.split('-').map(Number);
    if (year < 1900 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) throw new Error('Choose a valid start date.');
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) throw new Error('Choose a valid start date.');
    return date.getTime();
  }

  // Date-only arithmetic uses UTC midnight to avoid 23/25-hour DST days; today is still local.
  function addDays(date, offset) {
    const next = new Date(parseDate(date) + offset * DAY_MS);
    if (next.getUTCFullYear() > 9999) throw new Error('Choose an earlier start date.');
    return next.toISOString().slice(0, 10);
  }
  function formatDate(date) {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', weekday: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(parseDate(date)));
  }
  function whole(raw, min, max, label) {
    if (String(raw ?? '').trim() === '') throw new Error('Enter ' + label + '.');
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < min || value > max) throw new Error('Enter ' + label + ' as a whole number from ' + min + ' to ' + max + '.');
    return value;
  }

  function normalize(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Enter the details for your plan.');
    const start = String(raw.start ?? '').trim();
    parseDate(start);
    const days = Number(raw.days);
    if (!DAYS.has(days)) throw new Error('Choose a 7-, 29- or 30-day plan.');
    addDays(start, days - 1);
    const unit = String(raw.unit ?? '');
    if (!Object.prototype.hasOwnProperty.call(UNITS, unit)) throw new Error('Choose a reading unit.');
    const mode = String(raw.mode ?? '');
    if (mode !== 'total' && mode !== 'daily') throw new Error('Choose a reading goal type.');
    const goal = whole(raw.goal, 0, 100000, 'your reading goal');
    const budget = whole(raw.budget, 1, 1440, 'available minutes per day');
    const revision = whole(raw.revision, 0, 1440, 'revision minutes per day');
    let pace = 0;
    if (goal > 0) {
      if (String(raw.pace ?? '').trim() === '') throw new Error('Enter your estimate for minutes per ' + UNITS[unit] + '.');
      pace = Number(raw.pace);
      if (!Number.isFinite(pace) || pace < 0.1 || pace > 1440) throw new Error('Enter a reading pace between 0.1 and 1440 minutes per ' + UNITS[unit] + '.');
    }
    if (!goal && !revision) throw new Error('Choose a reading goal, revision time, or both.');
    let portions;
    if (Array.isArray(raw.portions)) portions = raw.portions;
    else if (typeof raw.portions === 'string') portions = raw.portions.split(/\r?\n/);
    else portions = [];
    portions = portions.map(x => String(x).trim()).filter(Boolean);
    if (portions.length > 30 || portions.some(x => x.length > 60) || portions.join('\n').length > 1500) throw new Error('Use up to 30 portion labels, at most 60 characters each.');
    if (!revision && portions.length) throw new Error('Add revision minutes to use your memorised portion labels, or clear the labels.');
    return {start, days, unit, mode, goal, pace, budget, revision, portions};
  }

  function distribute(total, days) {
    if (!Number.isSafeInteger(total) || total < 0 || !DAYS.has(days)) throw new Error('Invalid plan amount.');
    // Exact integer totals; spread remainders throughout the plan rather than front-loading.
    return Array.from({length:days}, (_, index) => Math.floor((index + 1) * total / days) - Math.floor(index * total / days));
  }
  function buildPlan(raw) {
    const settings = normalize(raw);
    const total = settings.mode === 'daily' ? settings.goal * settings.days : settings.goal;
    const amounts = distribute(total, settings.days);
    const rows = amounts.map((amount, index) => {
      const readingMinutes = amount ? Math.ceil(amount * settings.pace - 1e-8) : 0;
      const revisionPortion = settings.revision > 0
        ? (settings.portions.length ? settings.portions[index % settings.portions.length] : 'A memorised portion of your choice')
        : null;
      return { index, date:addDays(settings.start, index), amount, readingMinutes, revisionPortion,
        revisionMinutes:settings.revision, minutes:readingMinutes + settings.revision,
        overBudget:readingMinutes + settings.revision > settings.budget };
    });
    return { settings, total, rows };
  }

  function cleanState(raw) {
    if (!raw || raw.version !== 1) throw new Error('Invalid saved plan.');
    const plan = buildPlan(raw.settings);
    const sanitize = (values, predicate) => Array.isArray(values)
      ? [...new Set(values.filter(x => Number.isSafeInteger(x) && x >= 0 && x < plan.rows.length && predicate(plan.rows[x])))].sort((a,b)=>a-b)
      : [];
    return {version:1, settings:plan.settings,
      read:sanitize(raw.read, row => row.amount > 0),
      revised:sanitize(raw.revised, row => row.revisionMinutes > 0)};
  }
  function storageRead(storage) {
    try { const raw = storage.getItem(KEY); return {state:raw ? cleanState(JSON.parse(raw)) : null, error:false}; }
    catch (_) { return {state:null,error:true}; }
  }
  function storageWrite(storage, state) {
    try { if (state) storage.setItem(KEY,JSON.stringify(state)); else storage.removeItem(KEY); return true; }
    catch (_) { return false; }
  }

  if (typeof module === 'object' && module.exports) module.exports = {KEY, localDate, parseDate, addDays, formatDate, normalize, distribute, buildPlan, cleanState, storageRead, storageWrite};
  if (typeof document === 'undefined') return;
  const root = document.getElementById('ramadan-planner');
  if (!root) return;
  const $ = id => document.getElementById('rp-' + id);
  let storage;
  try { storage = window.localStorage; } catch (_) { storage = null; }
  const initial = storageRead(storage);
  let state = initial.state;
  let undoSnapshot;
  let hasUndo = false;
  let activeToday = localDate();

  const fields = ['start','days','unit','mode','goal','pace','budget','revision','portions'];
  function inputSettings() { return Object.fromEntries(fields.map(name => [name,$(name).value])); }
  function populate(settings) {
    for (const name of fields) {
      if (name === 'portions') $(name).value = settings.portions.join('\n');
      else if (name === 'pace' && settings.goal === 0) $(name).value = '5';
      else $(name).value = settings[name];
    }
    updateLabels();
  }
  function updateLabels() {
    const unit = $( 'unit').value;
    const mode = $('mode').value;
    $('goal-label').textContent = 'Reading goal (' + (unit === 'juz' ? 'juz' : unit) + (mode === 'daily' ? '/day)' : ' total)');
    $('pace-label').textContent = 'Your minutes per ' + UNITS[unit];
  }
  function say(message) { $('message').textContent = message; }
  function error(message) { $('error').textContent = message || ''; $('error').hidden = !message; }
  function clone(value) { return value ? JSON.parse(JSON.stringify(value)) : null; }
  function snapshot() { undoSnapshot = clone(state); hasUndo = true; $('undo').hidden = false; }
  function persist(message) {
    const saved = storageWrite(storage, state);
    say(saved ? message : message + ' Browser storage is unavailable; print or keep this page open to retain the plan.');
  }
  function quantity(amount, unit) { return amount + ' ' + (amount === 1 ? UNITS[unit] : unit === 'ayahs' ? 'āyahs' : unit); }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function task(row,key,main,detail,checked) {
    const label = element('label','rp-task');
    const input = element('input');
    input.type = 'checkbox';
    input.dataset.kind = key;
    input.dataset.day = String(row.index);
    input.checked = checked;
    input.setAttribute('aria-label', 'Day ' + (row.index + 1) + ', ' + main + (detail ? ', ' + detail : ''));
    const block = element('span','',main);
    if (detail) block.append(element('small','rp-day-detail',detail));
    label.append(input,block);
    return label;
  }
  function updateToday() {
    activeToday = localDate();
    for (const item of $('day-list').children) {
      const date = item.dataset.date;
      const marker = item.querySelector('.rp-today-marker');
      marker.textContent = date === activeToday ? 'Today' : '';
      if (date === activeToday) item.setAttribute('aria-current','date');
      else item.removeAttribute('aria-current');
    }
  }
  function progress(plan) {
    const unitsDone = state.read.reduce((sum, i) => sum + plan.rows[i].amount,0);
    const readingDays = plan.rows.filter(row => row.amount > 0).length;
    const parts = [];
    if (plan.total) parts.push('Reading: ' + unitsDone + ' of ' + plan.total + ' ' + (plan.settings.unit === 'ayahs' ? 'āyahs' : plan.settings.unit) + ' · ' + state.read.length + '/' + readingDays + ' target days');
    if (plan.settings.revision) parts.push('Revision: ' + state.revised.length + '/' + plan.settings.days + ' sessions');
    $('progress').textContent = parts.join(' | ');
  }
  function render() {
    $('results').hidden = !state;
    $('replace-note').hidden = !state;
    $('generate').textContent = state ? 'Build changed plan' : 'Build my plan';
    $('undo').hidden = !hasUndo;
    $('day-list').replaceChildren();
    if (!state) return;
    const plan = buildPlan(state.settings);
    const {settings,rows,total} = plan;
    $('plan-title').textContent = (settings.days === 7 ? 'My 7-day practice plan' : 'My ' + settings.days + '-day Ramadan plan');
    const summary = [formatDate(settings.start) + ' – ' + formatDate(rows[rows.length - 1].date)];
    if (total) summary.push('Reading target: ' + quantity(total,settings.unit));
    if (settings.revision) summary.push('Revision: ' + settings.revision + ' min/day (already memorised)');
    summary.push('Daily budget: ' + settings.budget + ' min');
    $('plan-summary').textContent = summary.join(' · ');
    const over = rows.filter(row => row.overBudget).length;
    $('warning').hidden = !over;
    $('warning').textContent = over ? 'Your estimated practice exceeds your daily budget on ' + over + ' of ' + settings.days + ' days (up to ' + Math.max(...rows.map(row=>row.minutes)) + ' minutes). Consider a smaller target or a longer practice window rather than rushing.' : '';
    const list = document.createDocumentFragment();
    for (const row of rows) {
      const item = element('li','');
      item.dataset.date = row.date;
      const date = element('div','rp-day-date','Day ' + (row.index + 1));
      date.append(element('small','',formatDate(row.date)),element('small','rp-today-marker',''));
      if (row.overBudget) date.append(element('small','','Above time budget'));
      const read = row.amount
        ? task(row,'read','Read ' + quantity(row.amount,settings.unit),row.readingMinutes + ' min estimated',state.read.includes(row.index))
        : element('div','rp-task-blank','No reading target');
      const rev = row.revisionMinutes
        ? task(row,'revised','Revise: ' + row.revisionPortion,row.revisionMinutes + ' min · from memory',state.revised.includes(row.index))
        : element('div','rp-task-blank','No revision target');
      item.append(date, read, rev); list.append(item);
    }
    $('day-list').append(list);
    progress(plan);
    updateToday();
  }

  $('start').value = activeToday;
  updateLabels();
  if (state) { populate(state.settings); $('disclosure').open = true; }
  if (initial.error) say('A saved Ramadan plan could not be loaded, or browser storage is unavailable. Your existing Hifz portions were not changed.');
  render();

  for (const name of ['unit','mode']) $(name).addEventListener('change', updateLabels);
  $('form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      const {settings} = buildPlan(inputSettings());
      error('');
      if (state && JSON.stringify(settings) === JSON.stringify(state.settings)) { say('Your current plan and progress are unchanged.'); return; }
      snapshot();
      state = {version:1,settings,read:[],revised:[]};
      render(); persist('Plan built. Your original Hifz portions are unchanged.');
    } catch (eventError) { error(eventError.message || 'Check your plan details.'); $('error').scrollIntoView({block:'nearest',behavior:'instant'}); }
  });
  $('day-list').addEventListener('change', event => {
    const input = event.target;
    if (!state || !(input instanceof HTMLInputElement) || input.type !== 'checkbox') return;
    const kind = input.dataset.kind;
    const index = Number(input.dataset.day);
    const plan = buildPlan(state.settings);
    if (!Number.isSafeInteger(index) || !plan.rows[index] || !['read','revised'].includes(kind)) return;
    if (kind === 'read' && !plan.rows[index].amount || kind === 'revised' && !plan.rows[index].revisionMinutes) return;
    snapshot();
    const values = new Set(state[kind]);
    if (input.checked) values.add(index); else values.delete(index);
    state[kind] = [...values].sort((a,b)=>a-b);
    progress(plan);
    persist(input.checked ? 'Progress updated.' : 'Tick removed.');
  });
  $('reset').addEventListener('click', () => {
    if (!state) return;
    snapshot();
    state = null;
    error(''); render(); persist('Ramadan plan reset. Your original Hifz portions are unchanged. Undo is available until you leave this page.');
    $('generate').focus();
  });
  $('undo').addEventListener('click', () => {
    if (!hasUndo) return;
    state = clone(undoSnapshot);
    hasUndo = false;
    undoSnapshot = undefined;
    if (state) populate(state.settings);
    render(); persist('Last Ramadan change undone.');
    $('generate').focus();
  });
  $('print').addEventListener('click', () => {
    document.body.classList.add('rp-printing');
    try { window.print(); }
    finally { document.body.classList.remove('rp-printing'); }
  });
  window.addEventListener('afterprint', () => document.body.classList.remove('rp-printing'));
  const refreshDate = () => { if (localDate() !== activeToday) updateToday(); };
  window.addEventListener('focus',refreshDate);
  document.addEventListener('visibilitychange',refreshDate);
  window.setInterval(refreshDate,60000);
})();
