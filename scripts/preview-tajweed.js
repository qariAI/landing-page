const { createServer } = require('node:http');
const { timingSafeEqual } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { handle } = require('../api/tajweed-challenge');

const env = {
  TAJWEED_SIGNING_SECRET: 'local-preview-only-0123456789abcdef',
  TAJWEED_PDFS_APPROVED: 'true',
  TAJWEED_GUIDE_URL: 'https://mock.test/guide',
  TAJWEED_PLANNER_URL: 'https://mock.test/planner',
  TAJWEED_PDF_TOKEN: 'mock-pdf-token',
  UPSTASH_REDIS_REST_URL: 'https://mock.test/redis',
  UPSTASH_REDIS_REST_TOKEN: 'mock-redis-token',
  BREVO_API_KEY: 'mock-brevo-key',
  BREVO_TAJWEED_LIST_ID: '17',
  BREVO_TAJWEED_DOI_TEMPLATE_ID: '23',
  TAJWEED_PUBLIC_ORIGIN: 'https://mock.test',
};
const assets = new Map([
  ['/tajweed-challenge', ['tajweed-challenge.html', 'text/html']],
  ['/tajweed-challenge/thank-you', ['tajweed-challenge.html', 'text/html']],
  ...['ar', 'fr', 'ms', 'tr', 'ur', 'ru'].map((lang) => ['/' + lang + '/tajweed-challenge', [lang + '/tajweed-challenge.html', 'text/html']]),
  ['/tajweed-challenge.js', ['tajweed-challenge.js', 'text/javascript']],
  ['/tajweed-challenge.css', ['tajweed-challenge.css', 'text/css']],
  ['/qariai-logo-mark.webp', ['qariai-logo-mark.webp', 'image/webp']],
  ...['en', 'ar'].flatMap((lang) => ['home', 'result', 'makharij'].map((name) => {
    const file = 'images/tajweed-challenge/' + lang + '-' + name + '.webp';
    return ['/' + file, [file, 'image/webp']];
  })),
  ['/favicon.png', ['favicon.png', 'image/png']],
  ['/privacy', ['privacy.html', 'text/html']],
  ['/academy', ['academy/index.html', 'text/html']],
  ['/', ['index.html', 'text/html']],
]);

function samplePdf(name) {
  const stream = 'BT /F1 18 Tf 48 700 Td (Preview fixture: Tajweed ' + name + ') Tj 0 -30 Td (Sample file for download testing only.) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = ['0000000000 65535 f \n'];
  for (const [index, object] of objects.entries()) {
    offsets.push(String(pdf.length).padStart(10, '0') + ' 00000 n \n');
    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
  }
  return pdf + 'xref\n0 6\n' + offsets.join('') +
    'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + pdf.length + '\n%%EOF\n';
}

const reviewFiles = {
  guide: 'QariAI-Tajweed-Checklist.pdf',
  planner: 'QariAI-7-Day-Challenge.pdf',
};

async function loadReviewPdfs(directory) {
  return Object.fromEntries(await Promise.all(Object.entries(reviewFiles).map(async ([id, filename]) => {
    const bytes = await readFile(resolve(directory, filename));
    if (bytes.length > 4_000_000 || bytes.subarray(0, 5).toString() !== '%PDF-') {
      throw new Error(filename + ' must be a PDF no larger than 4 MB');
    }
    return [id, bytes];
  })));
}

function mockProvider(state, pdfs) {
  const data = new Map();
  return async (input, options) => {
    const url = new URL(input);
    if (url.pathname === '/redis') {
      const [command, script, value, key, arg, seconds] = JSON.parse(options.body);
      let result;
      if (command === 'SET') {
        result = data.get(script)?.until > Date.now() ? null : 'OK';
        if (result) data.set(script, { value, until: Date.now() + seconds * 1000 });
      } else if (command === 'GET') {
        const entry = data.get(script);
        result = entry?.until > Date.now() ? entry.value : null;
      } else if (script.includes('INCR')) {
        const entry = data.get(key);
        result = entry?.until > Date.now() ? entry.value + 1 : 1;
        data.set(key, { value: result, until: result === 1 ? Date.now() + 600000 : entry.until });
      } else if (script.includes("'done'")) {
        result = data.get(key)?.value === arg ? 'OK' : 0;
        if (result) data.set(key, { value: 'done', until: Date.now() + 86400000 });
      } else {
        result = data.get(key)?.value === arg && data.delete(key) ? 1 : 0;
      }
      return Response.json({ result });
    }
    if (url.hostname === 'api.brevo.com') {
      if (options.method === 'POST') {
        if (state.brevoFailure) return new Response(null, { status: 500 });
        state.confirmations.push(JSON.parse(options.body));
        return new Response(null, { status: 204 });
      }
      const contact = state.contacts.get(decodeURIComponent(url.pathname.split('/').at(-1)));
      return contact ? Response.json(contact) : new Response(null, { status: 404 });
    }
    if (url.hostname === 'mock.test' && ['/guide', '/planner'].includes(url.pathname)) {
      const id = url.pathname.slice(1);
      return new Response(pdfs ? pdfs[id] : samplePdf(id), { headers: { 'Content-Type': 'application/pdf' } });
    }
    throw new Error('Unexpected outbound request in mock preview');
  };
}

function createPreview(overrides = {}, { pdfs, password, createBucket } = {}) {
  const state = { confirmations: [], contacts: new Map(), brevoFailure: false };
  const provider = mockProvider(state, pdfs);
  const expected = password && Buffer.from('Basic ' + Buffer.from('review:' + password).toString('base64'));
  const server = createServer(async (req, res) => {
    try {
      const host = req.headers.host;
      if (host !== '127.0.0.1:' + server.address().port && host !== 'localhost:' + server.address().port) {
        return res.writeHead(400).end();
      }
      if (expected) {
        const actual = Buffer.from(req.headers.authorization || '');
        if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
          return res.writeHead(401, {
            'WWW-Authenticate': 'Basic realm="QariAI local review", charset="UTF-8"',
            'Cache-Control': 'no-store',
          }).end();
        }
      }
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/api/tajweed-challenge') {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 4096) {
            res.writeHead(413).end();
            return;
          }
          chunks.push(chunk);
        }
        req.body = Buffer.concat(chunks).toString();
        req.headers['x-vercel-forwarded-for'] = req.socket.remoteAddress;
        res.status = (status) => { res.statusCode = status; return res; };
        res.json = (body) => res.writeHead(res.statusCode, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
        res.send = (body) => res.end(body);
        return await handle(req, res, { ...env, ...overrides }, provider, true, createBucket);
      }
      const asset = assets.get(path);
      if (!asset) return res.writeHead(404).end();
      const [file, type] = asset;
      const bytes = await readFile(resolve(__dirname, '..', file));
      res.writeHead(200, {
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy': "connect-src 'self'; script-src 'self'",
      }).end(bytes);
    } catch {
      res.writeHead(500).end();
    }
  });
  return { server, state };
}

module.exports = { createPreview, loadReviewPdfs, samplePdf };
async function main() {
  const args = process.argv.slice(2);
  const port = Number(args.find((arg) => /^\d+$/.test(arg)) || 4173);
  const password = process.env.TAJWEED_LOCAL_REVIEW_PASSWORD;
  const protectedReview = args.includes('--protected') || args.includes('--review');
  if (protectedReview && (!password || password.length < 12)) {
    throw new Error('Set TAJWEED_LOCAL_REVIEW_PASSWORD to at least 12 characters before starting protected review');
  }
  const pdfs = args.includes('--review') ?
    await loadReviewPdfs(resolve(__dirname, '..', '..', 'tajweed-review-assets')) : undefined;
  createPreview({}, { pdfs, password }).server.listen(port, '127.0.0.1', () => {
    console.log((pdfs ? 'Original PDF review' : 'Sample PDF preview') +
      ' at http://127.0.0.1:' + port + '/tajweed-challenge');
  });
}
if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
