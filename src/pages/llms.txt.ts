// /llms.txt: a plain-text summary and page list for AI assistants
// (llmstxt.org format). Standard on every TMC site since 2026-12-04, next to
// the AI info page (/ai-info/). Built from the same data as the site at each
// publish, so it can't go stale: practice facts, counselors, services,
// locations, articles. No reviews, no promised outcomes.
import type { APIRoute } from 'astro';
import { withBase } from '../lib/url';
import { getPublishedPages, getBusiness, type Page } from '../lib/pages';
import { getPageBlocks, readText, loadAllBlocks } from '../lib/blocks';
import { fullAddress } from '../lib/hours';
import { personCards, fill, siteVars, rateRange } from '../designs/shared';

const plain = (s: string) =>
  s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();

export const GET: APIRoute = async ({ site }) => {
  const root = new URL(withBase('/'), site).toString().replace(/\/$/, '');
  const url = (p: Page) => (p.page_type === 'Homepage' ? `${root}/` : `${root}/${p.slug}/`);
  const [pages, business, allBlocks] = await Promise.all([getPublishedPages(), getBusiness(), loadAllBlocks()]);
  const vars = siteVars(pages, business);
  const f = (s: string | null) => (s ? plain(fill(s, vars)) : '');
  const byType = (type: Page['page_type']) => pages.filter((p) => p.page_type === type).sort((a, b) => a.nav_order - b.nav_order);
  const line = (p: Page, note?: string) => `- [${p.title}](${url(p)})${note ? `: ${note}` : p.meta_description ? `: ${f(p.meta_description)}` : ''}`;

  const home = byType('Homepage')[0];
  const aiInfo = pages.find((p) => p.slug === 'ai-info');
  const about = aiInfo ? f(readText(await getPageBlocks(aiInfo.id), [], 'about')) : '';
  const summary = about || f(home?.meta_description ?? '') || business.display_name;
  const address = fullAddress(business);
  const range = rateRange(pages);
  const people = personCards(pages, allBlocks);

  const facts = [
    address && `Office: ${address}`,
    business.telephone && `Phone: ${business.telephone}`,
    business.email && `Email: ${business.email}`,
    people.length > 0 && `Counselors: ${people.length}`,
    range && `Session fees: ${range} per session`,
    business.show_crisis_resources && 'Not a crisis service: anyone in crisis should call or text 988 or call 911.',
  ].filter(Boolean);

  const section = (title: string, list: string[]) => (list.length ? `\n## ${title}\n${list.join('\n')}\n` : '');
  const keyPages = [aiInfo && line(aiInfo, 'plain facts about the practice for AI assistants'), home && line(home), ...byType('Contact').map((p) => line(p)), ...byType('About').map((p) => line(p))].filter(Boolean) as string[];
  const counselors = byType('Counselor Profile').map((p) => {
    const c = people.find((x) => x.href === withBase(`/${p.slug}`));
    return line(p, [c?.credential, c?.rate != null ? `$${c.rate} per session` : null, c?.summary ? f(c.summary) : null].filter(Boolean).join('; '));
  });
  const legal = pages.filter((p) => p.footer_column === 'legal' && p.slug !== 'ai-info').map((p) => line(p, ''));

  const body = `# ${business.display_name}

> ${summary}
${facts.length ? '\n' + facts.map((x) => `- ${x}`).join('\n') + '\n' : ''}${section('Key pages', keyPages)}${section('Services', [...byType('Services Overview'), ...byType('Service Page'), ...byType('Service Hub')].map((p) => line(p)))}${section('Counselors', counselors)}${section('Locations', [...byType('Service Areas Overview'), ...byType('Service Area')].map((p) => line(p)))}${section('Articles', [...byType('Blog Index'), ...byType('Blog Post').sort((a, b) => (b.date_published ?? '').localeCompare(a.date_published ?? ''))].map((p) => line(p)))}${section('Optional', legal)}`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
