// Helpers every v2 design shares: counselor cards, the published rate
// range, counselor options for the request form. Derived from the
// Counselor Profile pages, never typed into a page's text, so a new
// counselor or a rate change shows up everywhere at once.
import type { Page, ImageSlot } from '../lib/pages';
import { readText, type BlockValues } from '../lib/blocks';
import { withBase } from '../lib/url';
import { designIdFor } from './site';
import { SERVICE_GROUPS, guessServiceGroup, type ServiceGrouping } from './frameworks';

export interface PersonCard {
  name: string;
  credential: string;
  summary: string;
  rate: number | null;
  href: string;
  photo: ImageSlot | null;
}

export function counselorPages(allPages: Page[]): Page[] {
  return allPages.filter((p) => p.page_type === 'Counselor Profile').sort((a, b) => a.nav_order - b.nav_order);
}

// "LCSW, Owner and Director" / "Student Counselor, supervised by ..."
export function credentialLine(p: Page): string {
  return [p.credentials, p.professional_title].filter(Boolean).join(', ');
}

// Each counselor's one-line "who they help" lives on their own profile
// as the `card.summary` block, so editing it there updates every card.
// `card.credential` overrides the displayed credential line when the
// approved wording isn't just the schema fields ("Student Counselor,
// supervised by Tony Gore, LCSW"), keeping credentials/professional_title
// accurate for structured data (honorificSuffix / jobTitle).
export function personCards(allPages: Page[], allBlocks: Map<string, BlockValues>): PersonCard[] {
  return counselorPages(allPages).map((p) => ({
    name: p.title,
    credential: readText(allBlocks.get(p.id) ?? new Map(), [], 'card.credential') || credentialLine(p),
    summary: readText(allBlocks.get(p.id) ?? new Map(), [], 'card.summary'),
    rate: p.session_rate_usd,
    href: withBase(`/${p.slug}`),
    photo: p.images.headshot ?? null,
  }));
}

// "$50 to $160" (or "$115" when everyone charges the same), or null when
// no rates are published.
export function rateRange(allPages: Page[]): string | null {
  const rates = counselorPages(allPages).map((p) => p.session_rate_usd).filter((r): r is number => typeof r === 'number' && Number.isFinite(r));
  if (!rates.length) return null;
  const lo = Math.min(...rates);
  const hi = Math.max(...rates);
  return lo === hi ? `$${lo}` : `$${lo} to $${hi}`;
}

export function counselorOptions(allPages: Page[]): { id: string; title: string }[] {
  return counselorPages(allPages).map((p) => ({ id: p.id, title: p.title }));
}

// Replaces {rate_range} and {phone} in block text, so copy like
// "Sessions are {rate_range}" stays true when a rate changes.
export function fill(text: string, vars: Record<string, string | null | undefined>): string {
  return text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
}

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

// The values every page's text can use, computed from the live team so a
// rate change, a new counselor or one who leaves (archived, 0092) updates
// every sentence at once: {rate_range} ("$100 to $165"), {counselor_count}
// ("six"), {phone}.
export function siteVars(allPages: Page[], business: { telephone: string | null }): Record<string, string | null> {
  const n = counselorPages(allPages).length;
  return { rate_range: rateRange(allPages), counselor_count: NUMBER_WORDS[n] ?? String(n), phone: business.telephone };
}

// The same values in a page's search title, description and FAQs (they
// feed the meta tags and FAQ structured data), so "$50 to $165" in a
// description can be written "{rate_range}" and never go stale.
export function fillPage(page: Page, vars: Record<string, string | null | undefined>): Page {
  const f = (t: string | null) => (t ? fill(t, vars) : t);
  return {
    ...page,
    meta_title: f(page.meta_title),
    meta_description: f(page.meta_description),
    faqs: (page.faqs ?? []).map((q) => ({ ...q, question: fill(q.question, vars), answer: fill(q.answer, vars) })),
  };
}

// Articles in a service's category (the service page's own `category`),
// newest first: the "Related articles" list builds itself as posts are
// published.
export function relatedArticles(allPages: Page[], category: string | null, limit = 4) {
  if (!category) return [];
  return allPages
    .filter((p) => p.page_type === 'Blog Post' && p.category === category)
    .sort((a, b) => (b.date_published ?? '').localeCompare(a.date_published ?? ''))
    .slice(0, limit)
    .map((p) => ({ title: p.h1 || p.title, href: withBase(`/${p.slug}`), meta: p.author_name ? `By ${p.author_name}` : undefined }));
}

// A service page lists its counselors with service-specific wording
// (block list `team.items`: {slug, text}); photo, credential line and
// rate still come from each counselor's own page.
export function teamCards(
  items: { slug: string; text: string }[],
  allPages: Page[],
  allBlocks: Map<string, BlockValues>,
): PersonCard[] {
  const all = personCards(allPages, allBlocks);
  return items
    .map((i) => {
      const card = all.find((c) => c.href === withBase(`/${i.slug}`));
      return card ? { ...card, summary: i.text || card.summary } : null;
    })
    .filter((c): c is PersonCard => c !== null);
}

export function rangeOf(cards: PersonCard[]): string | null {
  const rates = cards.map((c) => c.rate).filter((r): r is number => typeof r === 'number' && Number.isFinite(r));
  if (!rates.length) return null;
  const lo = Math.min(...rates);
  const hi = Math.max(...rates);
  return lo === hi ? `$${lo}` : `$${lo} to $${hi}`;
}

const firstSentence = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_]/g, '').trim().match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] ?? s.trim();

/** Every published service page. */
export function servicePages(allPages: Page[]): Page[] {
  return allPages.filter((p) => p.page_type === 'Service Page' || (p.page_type === 'Service Hub' && ['service', 'framework'].includes(designIdFor(p) ?? ''))).sort((a, b) => a.nav_order - b.nav_order);
}

/** One line about a page for its card: its own card line, else the first sentence under its headline. */
export function cardLine(page: Page, allBlocks: Map<string, BlockValues>): string {
  const b = allBlocks.get(page.id) ?? new Map();
  return readText(b, [], 'card.summary') || firstSentence(readText(b, [], 'hero.subhead') || page.hero_subhead || page.meta_description || '');
}

/** The Services overview's groups: the owner's choice for a service, else the best guess. */
export function serviceGroups(by: ServiceGrouping, chosen: { slug: string; group: string }[], allPages: Page[], allBlocks: Map<string, BlockValues>) {
  const pages = servicePages(allPages);
  const groupOf = (p: Page) => {
    const pick = chosen.find((c) => c.slug === p.slug)?.group;
    return SERVICE_GROUPS[by].some((g) => g.id === pick) ? pick! : guessServiceGroup(by, p);
  };
  return SERVICE_GROUPS[by].map((g) => ({ id: g.id as string, label: g.label as string, items: pages.filter((p) => groupOf(p) === g.id).map((p) => ({ title: p.title, text: cardLine(p, allBlocks), href: withBase(`/${p.slug}`) })) }));
}

export function locationPages(allPages: Page[]): Page[] {
  return allPages.filter((p) => p.page_type === 'Service Area').sort((a, b) => a.nav_order - b.nav_order || a.title.localeCompare(b.title));
}
