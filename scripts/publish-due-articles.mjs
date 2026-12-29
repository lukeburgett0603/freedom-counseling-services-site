// Run each morning by .github/workflows/publish-due-articles.yml.
//
// The website is built ahead of time, and a build leaves out an article whose
// publish date hasn't come (src/lib/articlePublishing.ts). This looks for a
// published article from the last 7 days that isn't on the live site yet and,
// if there is one, says the site needs an update. Quiet days cost no build.
//
//   DATE_TODAY=YYYY-MM-DD and SITE_ROOT=https://... override for testing.
import { appendFileSync, readFileSync } from 'node:fs';
import { practiceToday } from '../src/lib/articlePublishing.ts';

const url = process.env.PUBLIC_SUPABASE_URL;
const key = process.env.PUBLIC_SUPABASE_ANON_KEY;
const done = (due, note) => {
  console.log(note);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `due=${due}\n`);
};
if (!url || !key) {
  done(false, 'No database set up for this site. Nothing to check.');
  process.exit(0);
}
const read = async (path) => {
  const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!res.ok) throw new Error(`Could not read ${path.split('?')[0]}: ${res.status} ${await res.text()}`);
  return res.json();
};

const [business] = await read('business?select=*');
if (business?.site_mode === 'connected') {
  done(false, 'This practice keeps its own website, so no articles are published here.');
  process.exit(0);
}
const config = readFileSync('astro.config.mjs', 'utf8');
const setting = (name) => config.match(new RegExp(`^\\s*${name}:\\s*['"]([^'"]+)['"]`, 'm'))?.[1] ?? '';
const root = (process.env.SITE_ROOT || setting('site') + setting('base')).replace(/\/+$/, '');

const today = process.env.DATE_TODAY || practiceToday();
const from = new Date(Date.parse(today) - 7 * 86400000).toISOString().slice(0, 10);
const posts = await read(
  `pages?select=slug,date_published&page_type=eq.Blog%20Post&status=eq.content-complete&date_published=gte.${from}&date_published=lte.${today}`,
);
const missing = [];
for (const post of posts) {
  const res = await fetch(`${root}/${post.slug.replace(/^\/+|\/+$/g, '')}/`, { method: 'HEAD' });
  if (res.status === 404) missing.push(post.slug);
}
done(missing.length > 0, missing.length ? `Due and not live yet: ${missing.join(', ')}` : `Nothing due (${posts.length} recent article${posts.length === 1 ? '' : 's'}, all live).`);
