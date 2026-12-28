// Checks the structured data (JSON-LD) on every built page, the facts Google
// and AI assistants read. Runs at the end of `npm run build` and stops a
// deploy that would publish broken or untrue data.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
if (!existsSync(DIST)) { console.error('No dist folder. Run the build first.'); process.exit(1); }
const pages = readdirSync(DIST, { recursive: true }).map(String).filter((f) => f.endsWith('index.html') && !f.startsWith('admin'));
const problems = [];
const text = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&#39;|&#x27;|’/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const types = (o) => [o?.['@type']].flat().filter(Boolean);
let checked = 0;

for (const file of pages) {
  const html = readFileSync(join(DIST, file), 'utf8');
  const at = (msg) => problems.push(`/${file.replace(/index\.html$/, '')}: ${msg}`);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (!blocks.length) continue;
  checked++;
  let items = [];
  try { items = blocks.flatMap((b) => { const j = JSON.parse(b); return Array.isArray(j) ? j : [j]; }); } catch (e) { at(`not valid JSON (${e.message})`); continue; }
  const visible = text(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' '));
  for (const o of items) {
    const t = types(o);
    if (!t.length) at('an item has no @type');
    if (/"(undefined|null|NaN|\[object Object\])"|:null[,}]/.test(JSON.stringify(o))) at(`${t} has an empty value`);
    if (t.some((x) => /Page$/.test(x)) && !t.includes('FAQPage') && !t.includes('ProfilePage') && (!o.name || !o.url)) at(`${t} needs a name and url`);
    if (t.includes('ProfilePage') && !o.mainEntity?.name) at('ProfilePage needs the person in mainEntity');
    if (t.includes('ContactPage') && !o.mainEntity?.name) at('ContactPage needs the practice in mainEntity');
    if (t.includes('ItemList')) {
      if (!o.itemListElement?.length) at('ItemList is empty');
      (o.itemListElement ?? []).forEach((i, n) => { if (i.position !== n + 1 || !(i.url || i.item)) at(`ItemList line ${n + 1} is incomplete`); });
    }
    if (t.includes('FAQPage')) for (const q of o.mainEntity ?? []) {
      if (!q.name || !q.acceptedAnswer?.text) at('a question has no answer');
      // Google's rule: only questions people can read on the page.
      else if (!visible.includes(text(q.name))) at(`the question "${q.name}" isn't shown on the page`);
    }
    const price = o.mainEntity?.offers?.priceSpecification;
    if (price && !(price.minPrice > 0 && price.maxPrice >= price.minPrice && price.priceCurrency)) at('the price range is not usable');
  }
}
if (problems.length) {
  console.error(`Structured data check: ${problems.length} problem(s).`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`Structured data check: ${checked} pages pass.`);
