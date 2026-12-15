const { createHmac, randomUUID, timingSafeEqual } = require('node:crypto');
const { isIP } = require('node:net');
const { openBucket, readStagingPdf, releasePaths } = require('../lib/tajweed-staging-pdfs');

const cookieName = 'qari_tajweed_access';
const files = { guide: 'TAJWEED_GUIDE_URL', planner: 'TAJWEED_PLANNER_URL' };
const rateScript = "local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end; return n";
const unlockScript = "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end; return 0";
const doneScript = "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('SET', KEYS[1], 'done', 'EX', 86400) end; return 0";

module.exports = function handler(req, res) {
  return handle(req, res, process.env, fetch);
};
module.exports.handle = handle;

async function handle(req, res, env, request, local = false, createBucket = openBucket) {
  res.setHeader('Cache-Control', 'no-store');
  const reply = (status, error) => res.status(status).json(error ? { ok: false, error } : { ok: true });
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST');
    return reply(405, 'method');
  }
  if (!local && !['preview', 'production'].includes(env.VERCEL_ENV)) {
    res.setHeader('Retry-After', '3600');
    return reply(503, 'challenge_coming_soon');
  }

  const secret = env.TAJWEED_SIGNING_SECRET;
  if (!secret || secret.length < 32) return reply(503, 'unavailable');
  const mac = (value) => createHmac('sha256', secret).update(value).digest('hex');
  const useBlob = ['preview', 'production'].includes(env.VERCEL_ENV) &&
    env.TAJWEED_PDF_STORAGE === 'upstash-blob';
  const materialsReady = () => env.TAJWEED_PDFS_APPROVED === 'true' && (useBlob
    ? Boolean(env.UPSTASH_BLOB_TOKEN)
    : env.VERCEL_ENV !== 'production' && Boolean(env.TAJWEED_GUIDE_URL && env.TAJWEED_PLANNER_URL && env.TAJWEED_PDF_TOKEN));

  // The five-day course stays off until TAJWEED_EMAIL_COURSE=true and Brevo is configured.
  const list = Number(env.BREVO_TAJWEED_LIST_ID);
  const template = Number(env.BREVO_TAJWEED_DOI_TEMPLATE_ID);
  const courseOn = env.TAJWEED_EMAIL_COURSE === 'true' && Boolean(env.BREVO_API_KEY) &&
    Number.isSafeInteger(list) && list > 0 && Number.isSafeInteger(template) && template > 0 &&
    Boolean(env.TAJWEED_PUBLIC_ORIGIN);

  try {
    if (req.method === 'GET') {
      const params = new URL(req.url, 'http://localhost').searchParams;
      if (params.has('status')) return res.status(200).json({ ok: true, course: courseOn });
      const file = params.get('pdf');
      if (!Object.hasOwn(files, file)) return reply(404, 'missing');
      const access = (req.headers.cookie || '').match(new RegExp('(?:^|; )' + cookieName + '=(\\d+)\\.([a-f0-9]{64})(?:;|$)'));
      if (!access || Number(access[1]) < Date.now() ||
          !timingSafeEqual(Buffer.from(access[2]), Buffer.from(mac('access:' + access[1])))) {
        return reply(403, 'signup_required');
      }
      if (!materialsReady()) {
        return reply(503, 'materials_unavailable');
      }
      let bytes;
      if (useBlob) {
        try {
          bytes = await readStagingPdf(await createBucket(env.UPSTASH_BLOB_TOKEN), file, releasePaths);
        } catch {
          return reply(502, 'materials_unavailable');
        }
      } else {
        const pdf = await request(env[files[file]], {
          headers: { Authorization: 'Bearer ' + env.TAJWEED_PDF_TOKEN },
          redirect: 'error', signal: AbortSignal.timeout(8000),
        });
        if (!pdf.ok || !/^application\/pdf(?:;|$)/i.test(pdf.headers.get('content-type') || '')) {
          return reply(502, 'materials_unavailable');
        }
        bytes = Buffer.from(await pdf.arrayBuffer());
      }
      if (bytes.length > 4_000_000 || bytes.subarray(0, 5).toString() !== '%PDF-') {
        return reply(502, 'materials_unavailable');
      }
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="tajweed-' + file + '.pdf"');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(bytes);
    }

    if (!materialsReady()) return reply(503, 'materials_unavailable');
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return reply(415, 'invalid');
    const redis = async (...args) => {
      const response = await request(env.UPSTASH_REDIS_REST_URL, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.UPSTASH_REDIS_REST_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify(args), signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error('Storage unavailable');
      const payload = await response.json();
      if (payload.error || !Object.hasOwn(payload, 'result')) throw new Error('Storage command failed');
      return payload.result;
    };
    // Vercel sets this header at ingress. Local development injects the loopback address.
    const ip = req.headers['x-vercel-forwarded-for'];
    if (!isIP(ip || '')) return reply(503, 'unavailable');
    const ipKey = 'tajweed:ip:' + mac(ip);
    if (await redis('EVAL', rateScript, 1, ipKey, 600) > 10) {
      res.setHeader('Retry-After', '600');
      return reply(429, 'rate_limit');
    }

    let body;
    try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
    catch { return reply(400, 'invalid'); }
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(email) ||
        email.startsWith('.') || email.includes('..') || email.includes('.@') ||
        typeof body.marketing !== 'boolean' || body.website) return reply(400, 'invalid');

    if (body.marketing) {
      if (!courseOn) return reply(403, 'email_course_disabled');
      // Hosted previews can send confirmation only to the nominated test inbox.
      const staging = env.VERCEL_ENV === 'preview' || (!local && env.VERCEL_ENV !== 'production');
      if (staging && email !== env.TAJWEED_STAGING_TEST_EMAIL?.trim().toLowerCase()) {
        return reply(403, 'preview_inbox_required');
      }
      if (staging && (list !== 45 || template !== 57)) return reply(503, 'unavailable');
      const redirectionUrl = new URL('/tajweed-challenge?confirmed=1', env.TAJWEED_PUBLIC_ORIGIN).href;
      const key = 'tajweed:doi:' + mac(email);
      const lock = randomUUID();
      if (await redis('SET', key, lock, 'NX', 'EX', 30) === 'OK') {
        const headers = { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json' };
        try {
          const existing = await request('https://api.brevo.com/v3/contacts/' + encodeURIComponent(email), {
            headers, signal: AbortSignal.timeout(5000),
          });
          if (!existing.ok && existing.status !== 404) throw new Error('Brevo lookup failed');
          const contact = existing.ok ? await existing.json() : {};
          // Unsubscribed or already enrolled contacts get no new confirmation.
          // Preview may create only a new test contact, even if the inbox was nominated by mistake.
          if (!(staging && existing.ok) && !contact.emailBlacklisted && !contact.listIds?.includes(list)) {
            const confirmation = await request('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
              method: 'POST', headers, signal: AbortSignal.timeout(5000),
              body: JSON.stringify({ email, includeListIds: [list], templateId: template, redirectionUrl, contactPixelTrackingConsent: false }),
            });
            if (!confirmation.ok) throw new Error('Brevo confirmation failed');
          }
        } catch {
          await redis('EVAL', unlockScript, 1, key, lock);
          return reply(502, 'unavailable');
        }
        await redis('EVAL', doneScript, 1, key, lock);
      } else if (await redis('GET', key) !== 'done') {
        return reply(409, 'pending');
      }
    }

    const expiry = Date.now() + 86400000;
    res.setHeader('Set-Cookie', cookieName + '=' + expiry + '.' + mac('access:' + expiry) +
      '; Max-Age=86400; Path=/api/tajweed-challenge; HttpOnly; SameSite=Strict' + (local ? '' : '; Secure'));
    return reply(200);
  } catch {
    return reply(503, 'unavailable');
  }
}
