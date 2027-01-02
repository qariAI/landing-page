// Vercel build step (vercel.json "buildCommand"): copies the public site into dist/ and
// minifies the .js and .css copies. Sources in the repo stay readable and are never changed.
//
// It also sets ?v= on every link to those files to a hash of their content. They are cached
// for a year, so a changed file needs a new address; no need to bump ?v= by hand.
// Run locally with: npm ci && node scripts/build-site.mjs
//
// khatti/ is copied as is: its service worker is stamped with a hash of its own files
// (see khatti/stamp.js).
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, sep } from 'node:path';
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

function* files(dir, types) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (dir === OUT && AS_IS.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path, types);
    else if (types.includes(extname(entry.name))) yield path;
  }
}

const versions = new Map(); // dist path -> content hash
let before = 0, after = 0;

// Points quoted links such as "/site-nav.css?v=6" or "./mascot.js" at the current content.
function stampLinks(text, from) {
  return text.replace(/(["'`])((?:\/|\.\.?\/)[^"'`?#\s]+\.(?:js|css))(?:\?v=[^"'`]*)?\1/g, (link, quote, url) => {
    const target = url.startsWith('/') ? join(OUT, url) : join(dirname(from), url);
    const top = relative(OUT, target).split(sep)[0];
    if (top === '..' || AS_IS.has(top) || !existsSync(target)) return link;
    return `${quote}${url}?v=${build(target)}${quote}`;
  });
}

// Minifies one file, after the files it loads, and returns its version.
function build(path) {
  if (versions.has(path)) {
    if (!versions.get(path)) throw new Error(`Circular import at ${relative(OUT, path)}`);
    return versions.get(path);
  }
  versions.set(path, null);
  const source = readFileSync(path, 'utf8');
  // No bundling or format change, so top-level names that inline scripts use are kept.
  const { code } = transformSync(stampLinks(source, path), {
    loader: extname(path).slice(1),
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    sourcefile: relative(OUT, path),
  });
  const output = code.trimEnd();
  before += Buffer.byteLength(source);
  after += Buffer.byteLength(output);
  writeFileSync(path, output);
  versions.set(path, createHash('sha256').update(output).digest('hex').slice(0, 10));
  return versions.get(path);
}

for (const path of files(OUT, ['.js', '.css'])) build(path);
if (!versions.size) throw new Error('No .js or .css files found to minify.');

let pages = 0;
for (const path of files(OUT, ['.html'])) {
  const html = readFileSync(path, 'utf8');
  const stamped = stampLinks(html, path);
  if (stamped === html) continue;
  writeFileSync(path, stamped);
  pages += 1;
}
console.log(`Minified ${versions.size} files: ${before} -> ${after} bytes. Updated links on ${pages} pages.`);
