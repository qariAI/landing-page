const assert = require('node:assert/strict');
const { createHash, randomUUID } = require('node:crypto');
const { handle } = require('../api/tajweed-challenge');
const { readStagingPdf, samplePaths } = require('../lib/tajweed-staging-pdfs');
const { initializeBlob, describeInitializationError } = require('./check-tajweed-blob-init');
const { samplePdf } = require('./preview-tajweed');

const redisUrl = 'https://probable-phoenix-236352.upstash.io';
const contact = 'tajweed-probe@example.test';
const report = {};
const safeCodes = new Set([
  'invalid_input', 'unauthorized', 'forbidden', 'not_ready', 'mint_backoff', 'rate_limited',
  'not_found', 'already_exists', 'conflict', 'signature_mismatch', 'request_failed',
  'content_type_not_allowed', 'invalid_content_type_pattern', 'too_large', 'empty_body', 'length_required',
  'sdk_unavailable', 'invalid_sdk_response', 'invalid_sample_object', 'public_bucket', 'sample_mismatch',
  'anonymous_access_check_failed', 'anonymous_request_malformed', 'anonymous_pdf_returned',
  'signed_read_failed', 'unexpected_response_size',
  'missing_credentials', 'ENOTFOUND', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT',
]);

function fail(code, status) {
  throw Object.assign(new Error(code), { code, status });
}

function safeError(error) {
  const candidate = error?.code ?? error?.cause?.code;
  const status = error?.status ?? error?.statusCode ?? error?.response?.status;
  return {
    code: safeCodes.has(candidate) ? candidate : 'unclassified_error',
    httpStatus: Number.isInteger(status) && status >= 100 && status <= 599 ? status : null,
  };
}

async function check(diagnostics, phase, operation) {
  try {
    const value = await operation();
    diagnostics.push({ phase, outcome: 'passed' });
    return value;
  } catch (error) {
    const diagnostic = phase === 'sdk_initialization' ? describeInitializationError(error) : safeError(error);
    diagnostics.push({ phase, outcome: 'failed', ...diagnostic });
    throw error;
  }
}

async function verifyRedis(token) {
  const response = await redisRequest(token, ['PING']);
  assert.equal((await response.json()).result, 'PONG');
  const responseEval = await redisRequest(token, ['EVAL', 'return 1', 0]);
  assert.equal((await responseEval.json()).result, 1);
}

function redisRequest(token, args) {
  return fetch(redisUrl, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(args), redirect: 'error', signal: AbortSignal.timeout(8000),
  });
}

async function verifyBucket(bucket, diagnostics) {
  await check(diagnostics, 'sdk_methods', () => {
    for (const method of ['publicUrl', 'get', 'put', 'signedReadUrl']) {
      if (typeof bucket?.[method] !== 'function') fail('sdk_unavailable');
    }
  });
  const publicUrl = await check(diagnostics, 'blob_authentication_and_bucket_readiness',
    () => bucket.publicUrl(samplePaths.guide));
  await check(diagnostics, 'private_bucket', () => {
    if (publicUrl !== undefined) fail('public_bucket');
  });
}

async function readBounded(response, limit) {
  if (!response.body) return Buffer.alloc(0);
  const reader = response.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return Buffer.concat(chunks, length);
      length += value.byteLength;
      if (length > limit) fail('unexpected_response_size', response.status);
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
}

async function verifySample(bucket, file, upload, diagnostics, storageFetch = fetch) {
  const path = samplePaths[file];
  const expected = Buffer.from(samplePdf(file));
  const read = async () => {
    const bytes = await readStagingPdf(bucket, file);
    if (!bytes.equals(expected)) fail('sample_mismatch');
    return bytes;
  };
  let received;
  let disposition = 'reused';
  try {
    received = await check(diagnostics, 'existing_sample_readback', read);
  } catch (error) {
    if (!upload || error?.code !== 'not_found') throw error;
    diagnostics.at(-1).outcome = 'absent';
    disposition = 'uploaded';
    try {
      await check(diagnostics, 'sample_upload', () => bucket.put(path, expected, {
        contentType: 'application/pdf', allowOverwrite: false, cache: 'no-store',
      }));
    } catch {
      // A concurrent writer or a lost response can leave a file behind. Verify bytes before reuse.
      disposition = 'reconciled_after_upload_error';
    }
    received = await check(diagnostics, 'authenticated_readback_after_upload', read);
  }
  const signed = await check(diagnostics, 'sdk_signed_read_parameters', async () => {
    const result = await bucket.signedReadUrl(path, { expiresIn: '2m' });
    if (typeof result?.url !== 'string') fail('invalid_sdk_response');
    let url;
    try { url = new URL(result.url); }
    catch { fail('invalid_sdk_response'); }
    if (url.protocol !== 'https:' || url.username || url.password ||
        !url.searchParams.get('X-Amz-Signature')) {
      fail('invalid_sdk_response');
    }
    return url;
  });
  const get = (url) => storageFetch(url, {
    method: 'GET', credentials: 'omit', redirect: 'manual', signal: AbortSignal.timeout(8000),
  });
  await check(diagnostics, 'signed_read_positive_control', async () => {
    const response = await get(signed);
    if (response.status !== 200 || !/^application\/pdf(?:;|$)/i.test(response.headers.get('content-type') || '')) {
      await response.body?.cancel();
      fail('signed_read_failed', response.status);
    }
    if (!(await readBounded(response, expected.length)).equals(expected)) fail('sample_mismatch', response.status);
  });
  const unsigned = new URL(signed);
  for (const key of ['X-Amz-Algorithm', 'X-Amz-Credential', 'X-Amz-Date', 'X-Amz-Expires',
    'X-Amz-SignedHeaders', 'X-Amz-Signature', 'X-Amz-Security-Token']) {
    unsigned.searchParams.delete(key);
  }
  const anonymous = await check(diagnostics, 'anonymous_read_rejection', async () => {
    const response = await get(unsigned);
    const status = response.status;
    if (response.ok || /^application\/pdf(?:;|$)/i.test(response.headers.get('content-type') || '')) {
      await response.body?.cancel();
      fail('anonymous_pdf_returned', status);
    }
    const body = await readBounded(response, 4096);
    if (body.includes('%PDF-')) fail('anonymous_pdf_returned', status);
    if (status === 401 || status === 403) return { status, reason: 'access_denied' };
    if (status === 400) {
      // R2 can report an omitted Authorization argument as a structured S3 error.
      const xml = body.toString('utf8');
      if (unsigned.hostname.endsWith('.r2.cloudflarestorage.com') &&
          /^(?:application|text)\/xml(?:;|$)/i.test(response.headers.get('content-type') || '') &&
          /^\s*(?:<\?xml[^?]*\?>\s*)?<Error>\s*<Code>InvalidArgument<\/Code>\s*<Message>Authorization<\/Message>(?:\s*<[^>]+>[^<]*<\/[^>]+>)*\s*<\/Error>\s*$/.test(xml)) {
        return { status, reason: 'r2_authorization_required' };
      }
      fail('anonymous_request_malformed', status);
    }
    fail('anonymous_access_check_failed', status);
  });
  return { path, disposition, sha256: createHash('sha256').update(received).digest('hex'),
    anonymousStatus: anonymous.status, anonymousReason: anonymous.reason };
}

async function verifyApp(redisToken, blobToken, bucket) {
  let doiCount = 0;
  const env = {
    VERCEL_ENV: 'preview', TAJWEED_SIGNING_SECRET: randomUUID(),
    TAJWEED_PDF_STORAGE: 'upstash-blob', TAJWEED_PDFS_APPROVED: 'true',
    UPSTASH_BLOB_TOKEN: blobToken,
    UPSTASH_REDIS_REST_URL: redisUrl, UPSTASH_REDIS_REST_TOKEN: redisToken,
    BREVO_API_KEY: 'mock-only', BREVO_TAJWEED_LIST_ID: '45', BREVO_TAJWEED_DOI_TEMPLATE_ID: '57',
    TAJWEED_STAGING_TEST_EMAIL: contact, TAJWEED_PUBLIC_ORIGIN: 'https://example.test',
  };
  const request = async (url, options) => {
    if (url === redisUrl) return redisRequest(redisToken, JSON.parse(options.body));
    if (url === 'https://api.brevo.com/v3/contacts/' + encodeURIComponent(contact)) {
      return new Response(null, { status: 404 });
    }
    if (url === 'https://api.brevo.com/v3/contacts/doubleOptinConfirmation') {
      const payload = JSON.parse(options.body);
      assert.equal(payload.email, contact);
      assert.deepEqual(payload.includeListIds, [45]);
      assert.equal(payload.templateId, 57);
      doiCount++;
      return new Response(null, { status: 204 });
    }
    throw new Error('Unexpected request in staging verification');
  };
  async function call(method, url, body, cookie) {
    const headers = {};
    const response = {
      setHeader(name, value) { headers[name] = value; },
      status(code) { this.code = code; return this; },
      json(value) { this.body = value; },
      send(value) { this.body = value; },
    };
    await handle({
      method, url, body,
      headers: { 'x-vercel-forwarded-for': '192.0.2.1', 'content-type': 'application/json', cookie },
    }, response, env, request, true, async () => bucket);
    return { code: response.code, body: response.body, headers };
  }
  const signup = () => call('POST', '/', { email: contact, marketing: true });
  for (const file of Object.keys(samplePaths)) {
    assert.equal((await call('GET', '/?pdf=' + file)).code, 403);
  }
  const attempts = await Promise.all([signup(), signup()]);
  assert.ok(attempts.every(({ code }) => code === 200 || code === 409));
  const retry = await signup();
  assert.equal(retry.code, 200);
  assert.equal(doiCount, 1);
  const cookie = retry.headers['Set-Cookie'].split(';')[0];
  for (const file of Object.keys(samplePaths)) {
    const pdf = await call('GET', '/?pdf=' + file, undefined, cookie);
    assert.equal(pdf.code, 200);
    assert.equal(pdf.headers['Content-Type'], 'application/pdf');
    assert.ok(pdf.body.equals(Buffer.from(samplePdf(file))));
  }
}

async function main() {
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const blobToken = process.env.UPSTASH_BLOB_TOKEN;
  const diagnostics = report.diagnostics = {};
  await check(diagnostics.redis = [], 'redis_authentication_ping_eval', async () => {
    if (!redisToken) fail('missing_credentials');
    await verifyRedis(redisToken);
  });
  report.redis = 'PING and EVAL passed';
  const bucketDiagnostics = diagnostics.bucket = [];
  const bucket = await check(bucketDiagnostics, 'sdk_initialization', () => initializeBlob(blobToken));
  await verifyBucket(bucket, bucketDiagnostics);
  report.blobs = {};
  let failedSample = false;
  for (const file of Object.keys(samplePaths)) {
    try {
      report.blobs[file] = await verifySample(bucket, file, process.argv.includes('--upload-samples'), diagnostics[file] = []);
    } catch {
      failedSample = true;
    }
  }
  await check(diagnostics.app = [], 'cookie_download_and_deduplication', () => verifyApp(redisToken, blobToken, bucket));
  report.app = 'Cookie-gated downloads and Redis deduplication passed with Brevo mocked';
  if (failedSample) throw new Error('One or more sample storage checks failed');
  report.status = 'Verification passed';
}

if (require.main === module) {
  main().catch(() => {
    report.status = 'Verification stopped. See diagnostics for the failed phase.';
    process.exitCode = 1;
  }).finally(() => console.log(JSON.stringify(report, null, 2)));
}

module.exports = { verifyBucket, verifySample };
