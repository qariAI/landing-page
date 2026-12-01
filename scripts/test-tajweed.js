const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const { createPreview } = require('./preview-tajweed');

async function setup(t, env) {
  const { server, state } = createPreview(env);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((done) => server.close(done)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const api = base + '/api/tajweed-challenge';
  return {
    api, base, state,
    signup: (email, marketing = false) => fetch(api, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, marketing }),
    }),
  };
}

test('invalid email, malformed JSON and non-boolean consent are rejected', async (t) => {
  const { api, signup, state } = await setup(t);
  assert.equal((await signup('broken@')).status, 400);
  assert.equal((await signup('test@example.test', 'true')).status, 400);
  assert.equal((await fetch(api, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  })).status, 400);
  assert.equal(state.confirmations.length, 0);
});

test('PDFs require valid signup access, and marketing is optional', async (t) => {
  const { api, signup, state } = await setup(t);
  assert.equal((await fetch(api + '?pdf=guide')).status, 403);
  assert.equal((await fetch(api + '?pdf=constructor')).status, 404);
  const response = await signup('reader@example.test');
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(api + '?pdf=guide', { headers: { Cookie: cookie + '0' } })).status, 403);
  for (const file of ['guide', 'planner']) {
    const pdf = await fetch(api + '?pdf=' + file, { headers: { Cookie: cookie } });
    assert.equal(pdf.status, 200);
    assert.equal(pdf.headers.get('content-type'), 'application/pdf');
    assert.match(await pdf.text(), new RegExp('Preview fixture: Tajweed ' + file));
  }
  assert.equal(state.confirmations.length, 0);
});

test('normalised concurrent duplicates request one confirmation', async (t) => {
  const { signup, state } = await setup(t);
  const responses = await Promise.all([signup(' Reader@Example.Test ', true), signup('reader@example.test', true)]);
  assert.ok(responses.some((response) => response.status === 200));
  assert.ok(responses.every((response) => [200, 409].includes(response.status)));
  assert.equal((await signup('reader@example.test', true)).status, 200);
  assert.deepEqual(state.confirmations, [{
    email: 'reader@example.test', includeListIds: [17], templateId: 23,
    redirectionUrl: 'https://mock.test/tajweed-challenge?confirmed=1', contactPixelTrackingConsent: false,
  }]);
});

test('unsubscribed and enrolled contacts remain suppressed', async (t) => {
  const { signup, state } = await setup(t);
  state.contacts.set('unsubscribed@example.test', { emailBlacklisted: true });
  state.contacts.set('enrolled@example.test', { listIds: [17] });
  assert.equal((await signup('unsubscribed@example.test', true)).status, 200);
  assert.equal((await signup('enrolled@example.test', true)).status, 200);
  assert.equal(state.confirmations.length, 0);
});

test('Brevo failure returns a retryable error without unlocking PDFs', async (t) => {
  const { signup, state } = await setup(t);
  state.brevoFailure = true;
  const failure = await signup('reader@example.test', true);
  assert.equal(failure.status, 502);
  assert.equal(failure.headers.get('set-cookie'), null);
  state.brevoFailure = false;
  assert.equal((await signup('reader@example.test', true)).status, 200);
  assert.equal(state.confirmations.length, 1);
});

test('rate limit blocks repeated attempts', async (t) => {
  const { signup } = await setup(t);
  for (let index = 0; index < 10; index++) assert.equal((await signup('invalid')).status, 400);
  const blocked = await signup('reader@example.test');
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('retry-after'), '600');
});

test('unapproved assets keep signup closed', async (t) => {
  const { signup } = await setup(t, { TAJWEED_PDFS_APPROVED: 'false' });
  assert.equal((await signup('reader@example.test')).status, 503);
});

test('client assets do not contain server credentials or provider configuration', async (t) => {
  const { base } = await setup(t);
  for (const route of ['/tajweed-challenge', '/tajweed-challenge/thank-you', '/tajweed-challenge.js', '/tajweed-challenge.css']) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200);
    assert.doesNotMatch(await response.text(), /mock-(brevo|redis|pdf)|BREVO_API_KEY|UPSTASH_REDIS_REST_TOKEN|TAJWEED_SIGNING_SECRET/);
  }
});
