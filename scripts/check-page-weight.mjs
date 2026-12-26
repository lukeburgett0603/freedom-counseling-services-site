// Page speed guard for the public site (Page Builder, 12/26/2026: Luke,
// "don't break any of the rules we've put in place for schema markup and
// page speed"). Runs after `astro build` on dist/. Fails the build when a
// public page:
//   - sends more than BUDGET_KB of its own HTML, CSS and JavaScript
//     (gzipped, the way it travels; photos are counted separately below);
//   - has no headline, or more than one (one H1 per page);
//   - has an image with no width and height (the page jumps while it loads);
//   - lazy-loads the first image on the page (the top photo must load first).
// Photos over PHOTO_KB are listed as warnings, not failures.
// Run: npm run check:weight (after a build)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
// Optional folder argument, e.g. another site's dist/.
const DIST = process.argv[2] ? process.argv[2] : join(ROOT, 'dist');
const BUDGET_KB = 150;
const PHOTO_KB = 250;

if (!existsSync(DIST)) {
  console.error('check-page-weight: no dist/ folder. Run the build first.');
  process.exit(1);
}

const pages = walk(DIST).filter((f) => f.endsWith('.html') && !relative(DIST, f).startsWith('admin'));
const gz = new Map();
const gzSize = (file) => {
  if (!gz.has(file)) gz.set(file, existsSync(file) ? gzipSync(readFileSync(file)).length : 0);
  return gz.get(file);
};
const local = (href) => {
  if (!href || /^(https?:)?\/\//.test(href) || href.startsWith('data:')) return null;
  return join(DIST, decodeURI(href.split(/[?#]/)[0]));
};

let failures = 0;
const warnings = [];
let heaviest = { page: '', kb: 0 };
for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  // Redirect stubs (a moved page) have nothing to measure.
  if (/http-equiv=["']refresh/i.test(html) && html.length < 3000) continue;
  const name = '/' + relative(DIST, file).replace(/index\.html$/, '');
  const assets = new Set();
  for (const m of html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*>/g)) { const h = m[0].match(/href=["']([^"']+)/); const p = local(h?.[1]); if (p) assets.add(p); }
  for (const m of html.matchAll(/<script[^>]+src=["']([^"']+)/g)) { const p = local(m[1]); if (p) assets.add(p); }
  const kb = (gzipSync(Buffer.from(html)).length + [...assets].reduce((n, a) => n + gzSize(a), 0)) / 1024;
  if (kb > heaviest.kb) heaviest = { page: name, kb };
  const problems = [];
  if (kb > BUDGET_KB) problems.push(`${kb.toFixed(0)} KB of HTML, CSS and JavaScript (budget ${BUDGET_KB} KB)`);
  const h1s = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1s !== 1) problems.push(`${h1s} headlines (H1); a page needs exactly one`);
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  const unsized = imgs.filter((t) => !/\bwidth=/.test(t) || !/\bheight=/.test(t));
  if (unsized.length) problems.push(`${unsized.length} image(s) with no width and height`);
  // The top of the page is everything in <main> before its first section
  // heading (H2). A photo there must not wait to load.
  const mainAt = html.search(/<main[\s>]/);
  const firstH2 = html.slice(Math.max(mainAt, 0)).search(/<h2[\s>]/);
  const topEnd = firstH2 === -1 ? html.length : Math.max(mainAt, 0) + firstH2;
  // Small images (a byline photo, a logo: shown under 200px wide) and the
  // rest of a headshot mosaic may wait; the first large photo may not.
  const shownSmall = (t) => { const m = t.match(/sizes=["'](\d+)px["']/); return !!m && Number(m[1]) < 200; };
  const topPhoto = imgs.find((t) => { const at = html.indexOf(t); return at > mainAt && at < topEnd && !shownSmall(t); });
  if (mainAt !== -1 && topPhoto && /loading=["']lazy/.test(topPhoto)) {
    problems.push('the photo at the top of the page is lazy-loaded; it must load first');
  }
  for (const t of imgs) {
    // Browsers download from srcset when there is one, so measure the
    // largest version offered there; src alone is the fallback.
    const set = t.match(/srcset=["']([^"']+)/)?.[1];
    const urls = set ? set.split(',').map((c) => c.trim().split(/\s+/)[0]) : [t.match(/src=["']([^"']+)/)?.[1]];
    const sizes = urls.map(local).filter((p) => p && existsSync(p)).map((p) => [p, statSync(p).size / 1024]);
    const [p, kb] = sizes.sort((a, b) => b[1] - a[1])[0] ?? [];
    if (p && kb > PHOTO_KB) warnings.push(`${name}: ${relative(DIST, p)} is ${kb.toFixed(0)} KB`);
  }
  if (problems.length) {
    failures++;
    console.error(`${name}\n  - ${problems.join('\n  - ')}`);
  }
}

for (const w of [...new Set(warnings)].slice(0, 20)) console.warn(`Large photo (over ${PHOTO_KB} KB): ${w}`);
if (failures) {
  console.error(`\n${failures} page(s) break the page speed rules above.`);
  process.exit(1);
}
console.log(`Page speed check: ${pages.length} pages pass. Heaviest is ${heaviest.page} at ${heaviest.kb.toFixed(0)} KB (budget ${BUDGET_KB} KB).`);

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
