const { createHmac, timingSafeEqual } = require('node:crypto');
const { isIP } = require('node:net');
const { openBucket, readStagingPdf, releasePaths } = require('../lib/tajweed-staging-pdfs');

const cookieName = 'qari_tajweed_access';
const files = { guide: 'TAJWEED_GUIDE_URL', planner: 'TAJWEED_PLANNER_URL' };
const rateScript = "local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end; return n";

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

  try {
    if (req.method === 'GET') {
      const file = new URL(req.url, 'http://localhost').searchParams.get('pdf');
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
          bytes = await readStagingPdf(await createBucket(env.UPSTASH_BLOB_TOKEN), file, env.VERCEL_ENV === 'production' ? releasePaths : undefined);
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

    if (body.marketing) return reply(403, 'email_course_disabled');

    const expiry = Date.now() + 86400000;
    res.setHeader('Set-Cookie', cookieName + '=' + expiry + '.' + mac('access:' + expiry) +
      '; Max-Age=86400; Path=/api/tajweed-challenge; HttpOnly; SameSite=Strict' + (local ? '' : '; Secure'));
    return reply(200);
  } catch {
    return reply(503, 'unavailable');
  }
}
