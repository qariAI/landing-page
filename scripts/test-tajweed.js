const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const { mkdtemp, readFile, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { createPreview, loadReviewPdfs, samplePdf } = require('./preview-tajweed');
const { samplePaths, releasePaths } = require('../lib/tajweed-staging-pdfs');
const { verifySample } = require('./check-tajweed-upstash');

async function setup(t, env, options) {
  const { server, state } = createPreview(env, options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((done) => server.close(done)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const api = base + '/api/tajweed-challenge';
  return {
    api, base, state,
    signup: (email, marketing = false, headers = {}) => fetch(api, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ email, marketing }),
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

test('PDFs require valid signup access, and signup sends no email', async (t) => {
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

test('Preview serves private SDK release PDFs only after signup and rejects public blobs', async (t) => {
  let downloads = 0;
  let publicUrl;
  const { api, signup } = await setup(t, {
    VERCEL_ENV: 'preview', TAJWEED_PDF_STORAGE: 'upstash-blob', UPSTASH_BLOB_TOKEN: 'mock-blob',
    TAJWEED_GUIDE_URL: '', TAJWEED_PLANNER_URL: '', TAJWEED_PDF_TOKEN: '',
  }, {
    createBucket: async (token) => {
      assert.equal(token, 'mock-blob');
      return { get: async (path) => {
        downloads++;
        const file = Object.keys(releasePaths).find((key) => releasePaths[key] === path);
        assert.ok(file);
        const bytes = Buffer.from(samplePdf(file));
        return { size: bytes.length, contentType: 'application/pdf', body: new Response(bytes).body, url: publicUrl };
      } };
    },
  });
  assert.equal((await fetch(api + '?pdf=guide')).status, 403);
  assert.equal(downloads, 0);
  const response = await signup('reader@example.test');
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const opts = { headers: { Cookie: cookie } };
  for (const file of ['guide', 'planner']) {
    const pdf = await fetch(api + '?pdf=' + file, opts);
    assert.equal(pdf.status, 200);
    assert.match(pdf.headers.get('content-disposition'), /attachment/);
    assert.equal(await pdf.text(), samplePdf(file));
  }
  publicUrl = 'https://public.example.test/guide.pdf';
  assert.equal((await fetch(api + '?pdf=guide', opts)).status, 502);
});

test('Production uses release objects only, behind the approval gate', async (t) => {
  const env = { VERCEL_ENV: 'production', TAJWEED_PDF_STORAGE: 'upstash-blob', UPSTASH_BLOB_TOKEN: 'mock-blob' };
  const reads = [];
  const opts = { createBucket: async () => ({ get: async (path) => {
    reads.push(path);
    const bytes = Buffer.from(samplePdf('guide'));
    return { size: bytes.length, contentType: 'application/pdf', body: new Response(bytes).body };
  } }) };
  const allowed = await setup(t, env, opts);
  const response = await allowed.signup('reader@example.test');
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const optsWithCookie = { headers: { Cookie: cookie } };
  for (const file of ['guide', 'planner']) {
    const pdf = await fetch(allowed.api + '?pdf=' + file, optsWithCookie);
    assert.equal(pdf.status, 200);
  }
  assert.deepEqual(reads, [releasePaths.guide, releasePaths.planner]);
  const closed = await setup(t, { ...env, TAJWEED_PDFS_APPROVED: 'false' }, opts);
  assert.equal((await closed.signup('reader@example.test')).status, 503);
  assert.equal((await fetch(closed.api + '?pdf=guide', optsWithCookie)).status, 503);
  assert.equal(reads.length, 2);
});

test('Direct email course requests are denied and receive no access cookie', async (t) => {
  const { signup, state } = await setup(t);
  const response = await signup('reader@example.test', true);
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, 'email_course_disabled');
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(state.confirmations.length, 0);
});

const courseEnv = { TAJWEED_EMAIL_COURSE: 'true' };

test('Course status is off unless the switch and Brevo config are set', async (t) => {
  const off = await setup(t);
  assert.deepEqual(await (await fetch(off.api + '?status=1')).json(), { ok: true, course: false });
  const noKey = await setup(t, { ...courseEnv, BREVO_API_KEY: '' });
  assert.deepEqual(await (await fetch(noKey.api + '?status=1')).json(), { ok: true, course: false });
  const on = await setup(t, courseEnv);
  assert.deepEqual(await (await fetch(on.api + '?status=1')).json(), { ok: true, course: true });
});

test('normalised concurrent duplicates request one confirmation', async (t) => {
  const { signup, state } = await setup(t, courseEnv);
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
  const { signup, state } = await setup(t, courseEnv);
  state.contacts.set('unsubscribed@example.test', { emailBlacklisted: true });
  state.contacts.set('enrolled@example.test', { listIds: [17] });
  assert.equal((await signup('unsubscribed@example.test', true)).status, 200);
  assert.equal((await signup('enrolled@example.test', true)).status, 200);
  assert.equal(state.confirmations.length, 0);
});

test('Brevo failure returns a retryable error without unlocking PDFs', async (t) => {
  const { signup, state } = await setup(t, courseEnv);
  state.brevoFailure = true;
  const failure = await signup('reader@example.test', true);
  assert.equal(failure.status, 502);
  assert.equal(failure.headers.get('set-cookie'), null);
  state.brevoFailure = false;
  assert.equal((await signup('reader@example.test', true)).status, 200);
  assert.equal(state.confirmations.length, 1);
});

test('Vercel preview cannot request confirmation for anyone outside the test inbox', async (t) => {
  const { signup, state } = await setup(t, {
    ...courseEnv, VERCEL_ENV: 'preview', TAJWEED_STAGING_TEST_EMAIL: 'qa@example.test',
    BREVO_TAJWEED_LIST_ID: '45', BREVO_TAJWEED_DOI_TEMPLATE_ID: '57',
  });
  assert.equal((await signup('existing@example.test', true)).status, 403);
  assert.equal((await signup('existing@example.test', false)).status, 200);
  assert.equal((await signup('qa@example.test', true)).status, 200);
  assert.deepEqual(state.confirmations.map(({ email }) => email), ['qa@example.test']);
});

test('Vercel preview rejects a production list or unintended confirmation template', async (t) => {
  for (const [list, template] of [[44, 57], [45, 58]]) {
    const { signup, state } = await setup(t, {
      ...courseEnv, VERCEL_ENV: 'preview', TAJWEED_STAGING_TEST_EMAIL: 'qa@example.test',
      BREVO_TAJWEED_LIST_ID: String(list), BREVO_TAJWEED_DOI_TEMPLATE_ID: String(template),
    });
    assert.equal((await signup('qa@example.test', true)).status, 503);
    assert.equal(state.confirmations.length, 0);
  }
});

test('Blob privacy probe proves both signed objects work and accepts only a specific R2 authorization 400', async () => {
  const r2Error = (code, message) => '<?xml version="1.0"?><Error><Code>' + code +
    '</Code><Message>' + message + '</Message></Error>';
  const xml = { 'Content-Type': 'application/xml' };
  for (const [file, path] of Object.entries(samplePaths)) {
    const bytes = Buffer.from(samplePdf(file));
    const origin = 'https://fixture.r2.cloudflarestorage.com';
    const bucket = {
      get: async (key) => {
        assert.equal(key, path);
        return { size: bytes.length, contentType: 'application/pdf', body: new Response(bytes).body };
      },
      put: () => assert.fail('A verified sample must be reused'),
      signedReadUrl: async () => ({ url: origin + '/bucket/' + path +
        '?versionId=fixture&X-Amz-Signature=synthetic&X-Amz-Credential=synthetic' }),
    };
    const run = (response) => {
      let calls = 0;
      return verifySample(bucket, file, true, [], async (url, options) => {
        assert.equal(options.method, 'GET');
        assert.equal(options.credentials, 'omit');
        assert.equal(options.redirect, 'manual');
        assert.equal(options.headers, undefined);
        assert.equal(url.origin, origin);
        assert.equal(url.pathname, '/bucket/' + path);
        assert.equal(url.searchParams.get('versionId'), 'fixture');
        if (++calls === 1) {
          assert.equal(url.searchParams.get('X-Amz-Signature'), 'synthetic');
          return new Response(bytes, { headers: { 'Content-Type': 'application/pdf' } });
        }
        assert.equal(url.search, '?versionId=fixture');
        return response;
      });
    };
    const result = await run(new Response(r2Error('InvalidArgument', 'Authorization'), { status: 400, headers: xml }));
    assert.equal(result.anonymousReason, 'r2_authorization_required');
    assert.equal(result.disposition, 'reused');
    assert.equal((await run(new Response(null, { status: 403 }))).anonymousReason, 'access_denied');
    await assert.rejects(run(new Response(r2Error('InvalidArgument', 'BucketName'), { status: 400, headers: xml })),
      { code: 'anonymous_request_malformed' });
    await assert.rejects(run(new Response(r2Error('InvalidArgument', 'Authorization'), { status: 400 })),
      { code: 'anonymous_request_malformed' });
    await assert.rejects(run(new Response(bytes, { status: 400, headers: xml })), { code: 'anonymous_pdf_returned' });
    await assert.rejects(run(new Response(bytes)), { code: 'anonymous_pdf_returned' });
    await assert.rejects(run(new Response(null, { status: 404 })), { code: 'anonymous_access_check_failed' });
  }
});

test('rate limit blocks repeated attempts', async (t) => {
  const { signup } = await setup(t);
  for (let index = 0; index < 10; index++) assert.equal((await signup('invalid')).status, 400);
  const blocked = await signup('reader@example.test');
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('retry-after'), '600');
});

test('unapproved assets keep signup closed', async (t) => {
  const allowed = await setup(t);
  const response = await allowed.signup('reader@example.test');
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const { api, signup } = await setup(t, { TAJWEED_PDFS_APPROVED: 'false' });
  assert.equal((await signup('reader@example.test')).status, 503);
  assert.equal((await fetch(api + '?pdf=guide', { headers: { Cookie: cookie } })).status, 503);
});

test('protected local review serves supplied PDF bytes only after auth and signup', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'tajweed-review-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const guide = '%PDF-1.4\nChecklist review test';
  const planner = '%PDF-1.4\nSeven-day review test';
  const guidePath = join(directory, 'QariAI-Tajweed-Checklist.pdf');
  const plannerPath = join(directory, 'QariAI-7-Day-Challenge.pdf');
  await assert.rejects(loadReviewPdfs(directory), { code: 'ENOENT' });
  await writeFile(guidePath, guide);
  await writeFile(plannerPath, 'not a PDF');
  await assert.rejects(loadReviewPdfs(directory), /QariAI-7-Day-Challenge.pdf must be a PDF/);
  await writeFile(plannerPath, planner);
  const pdfs = await loadReviewPdfs(directory);
  const password = 'fixture-review-only';
  const { api, base, signup } = await setup(t, {}, { pdfs, password });
  const headers = { Authorization: 'Basic ' + Buffer.from('review:' + password).toString('base64') };
  assert.equal((await fetch(base + '/tajweed-challenge')).status, 401);
  assert.equal((await fetch(base + '/tajweed-challenge', { headers })).status, 200);
  assert.equal((await signup('reader@example.test')).status, 401);
  assert.equal((await fetch(api + '?pdf=guide', { headers })).status, 403);
  const response = await signup('reader@example.test', false, headers);
  headers.Cookie = response.headers.get('set-cookie').split(';')[0];
  for (const [file, expected] of Object.entries({ guide, planner })) {
    assert.equal(await (await fetch(api + '?pdf=' + file, { headers })).text(), expected);
  }
});

test('Brevo templates use the confirmation or unsubscribe placeholder for their purpose', async () => {
  const directory = join(__dirname, '..', 'outreach', 'tajweed-challenge');
  const confirmation = await readFile(join(directory, 'confirm.html'), 'utf8');
  assert.match(confirmation, /href="{{ params\.DOIurl }}"/);
  assert.doesNotMatch(confirmation, /{{unsubscribe}}/);
  for (let day = 1; day <= 5; day++) {
    const lesson = await readFile(join(directory, 'day-' + day + '.html'), 'utf8');
    assert.match(lesson, new RegExp('<title>Day ' + day));
    assert.match(lesson, /href="{{unsubscribe}}"/);
    assert.doesNotMatch(lesson, /params\.DOIurl/);
  }
});

test('client assets do not contain server credentials or provider configuration', async (t) => {
  const { base } = await setup(t);
  for (const route of ['/tajweed-challenge', '/tajweed-challenge/thank-you', '/tajweed-challenge.js', '/tajweed-challenge.css']) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200);
    assert.doesNotMatch(await response.text(), /mock-(brevo|redis|pdf)|BREVO_API_KEY|UPSTASH_REDIS_REST_TOKEN|TAJWEED_SIGNING_SECRET/);
  }
});
