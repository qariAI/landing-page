// Vercel build step (vercel.json "buildCommand"): copies the public site into dist/ and
// minifies the .js and .css copies. Sources in the repo stay readable and are never changed.
// Run locally with: npm ci && node scripts/build-site.mjs
//
// khatti/ is copied as is: its service worker is stamped with a hash of its own files
// (see khatti/stamp.js).
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist');
// Server code (Vercel builds api/ itself) and project files that are not part of the site.
const PRIVATE = new Set(['dist', 'node_modules', 'api', 'lib', 'package.json', 'package-lock.json', 'vercel.json', 'README.md']);
const AS_IS = new Set(['khatti', 'scripts', 'demo-worker', 'docs']);

rmSync(OUT, { recursive: true, force: true });
for (const name of readdirSync(ROOT)) {
  // .well-known is the only dot folder a site serves.
  if (PRIVATE.has(name) || (name.startsWith('.') && name !== '.well-known')) continue;
  cpSync(join(ROOT, name), join(OUT, name), { recursive: true });
}

function* assets(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (dir === OUT && AS_IS.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* assets(path);
    else if (['.js', '.css'].includes(extname(entry.name))) yield path;
  }
}

let before = 0, after = 0, count = 0;
for (const path of assets(OUT)) {
  const source = readFileSync(path, 'utf8');
  // No bundling or format change, so top-level names that inline scripts use are kept.
  const { code } = transformSync(source, {
    loader: extname(path).slice(1),
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    sourcefile: relative(OUT, path),
  });
  const output = code.trimEnd();
  before += Buffer.byteLength(source);
  after += Buffer.byteLength(output);
  count += 1;
  writeFileSync(path, output);
}
if (!count) throw new Error('No .js or .css files found to minify.');
console.log(`Minified ${count} files: ${before} -> ${after} bytes.`);
