// The Articles list (redesigned 12/29/2026): sorts plan ideas and articles
// into what to write next, ideas for later, website pages, scheduled, and
// what's on the website. Each article shows up once, wherever it is.
// Tested by scripts/test-article-list.mjs.
import { articleState, usDate, type ArticleFields, articleChecklist } from './articlePublishing';

/** What an article is called before anyone gives it a title. */
export const UNTITLED = 'Untitled article';

export interface PlanItem {
  id: string;
  title: string;
  keyword: string | null;
  search_volume: number | null;
  priority: 'high' | 'medium' | 'low' | null;
  target_question: string | null;
  content_type: 'blog_post' | 'service_page' | 'who_we_serve_page' | 'update_existing_page' | 'undecided';
  linked_page_id: string | null;
  category: string | null;
  status: 'idea' | 'assigned' | 'drafted' | 'published';
  assigned_to: string | null;
  due_date: string | null;
  notes: string | null;
  writing_answers?: unknown;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  category: string | null;
  status: string;
  date_published: string | null;
  meta_description: string | null;
  copy: string | null;
  author_name: string | null;
  images: { hero?: { url: string; alt: string } } | null;
  created_by: string | null;
}

/** One thing to write: a plan idea, a draft, or a draft with its idea. */
export interface Work {
  item: PlanItem | null;
  post: Article | null;
}

export interface ArticleGroups {
  next: Work[];
  ideas: PlanItem[];
  pages: PlanItem[];
  scheduled: Article[];
  live: Article[];
  finished: PlanItem[];
}

export const isPageWork = (i: PlanItem) => !['blog_post', 'undecided'].includes(i.content_type);

const RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };
const byUrgency = (a: PlanItem | null, b: PlanItem | null) =>
  (a?.due_date ?? '9999').localeCompare(b?.due_date ?? '9999') || (RANK[a?.priority ?? ''] ?? 3) - (RANK[b?.priority ?? ''] ?? 3);

export function groupArticles(items: PlanItem[], posts: Article[], today: string): ArticleGroups {
  const g: ArticleGroups = { next: [], ideas: [], pages: [], scheduled: [], live: [], finished: [] };
  const byId = new Map(posts.map((p) => [p.id, p]));
  const hasIdea = new Set<string>();
  for (const item of items) {
    if (isPageWork(item)) {
      (item.status === 'published' ? g.finished : g.pages).push(item);
      continue;
    }
    const post = item.linked_page_id ? byId.get(item.linked_page_id) : undefined;
    if (post) {
      // The article itself says where it stands, not the idea's status.
      if (hasIdea.has(post.id)) continue;
      hasIdea.add(post.id);
      if (articleState(post, today) === 'draft') g.next.push({ item, post });
    } else if (item.status === 'published') g.finished.push(item);
    else if (item.status !== 'idea' || item.assigned_to || item.due_date) g.next.push({ item, post: null });
    else g.ideas.push(item);
  }
  for (const post of posts) {
    const state = articleState(post, today);
    if (state === 'live') g.live.push(post);
    else if (state === 'scheduled') g.scheduled.push(post);
    else if (!hasIdea.has(post.id)) g.next.push({ item: null, post });
  }
  g.next.sort((a, b) => byUrgency(a.item, b.item));
  g.pages.sort(byUrgency);
  g.ideas.sort(byUrgency);
  g.scheduled.sort((a, b) => (a.date_published ?? '').localeCompare(b.date_published ?? ''));
  g.live.sort((a, b) => (b.date_published ?? '').localeCompare(a.date_published ?? ''));
  return g;
}

export const isLate = (item: PlanItem | null, today: string) => !!item?.due_date && item.due_date < today;

/** "Overdue, was due 12/21/2026", with how loudly to say it. */
export function dueText(item: PlanItem | null, today: string, started = false): { text: string; tone: '' | 'warn' | 'bad' } {
  const lead = started ? 'Draft started' : '';
  const due = item?.due_date;
  if (!due) return { text: lead || 'No due date', tone: '' };
  if (due < today) return { text: `Overdue, was due ${usDate(due)}`, tone: 'bad' };
  const soon = (Date.parse(due) - Date.parse(today)) / 86400000 <= 3;
  return { text: lead ? `${lead}, due ${usDate(due)}` : `Due ${usDate(due)}`, tone: soon ? 'warn' : '' };
}

export function fieldsOf(p: Article): ArticleFields {
  return {
    title: p.title === UNTITLED ? '' : p.title,
    address: p.slug,
    topic: p.category ?? '',
    description: p.meta_description ?? '',
    hasWords: !!p.copy?.trim(),
    author: p.author_name ?? '',
    date: p.date_published ?? '',
    hasPhoto: !!p.images?.hero?.url,
    photoDescription: p.images?.hero?.alt ?? '',
  };
}

const NEEDS: Record<string, string> = {
  title: 'a title', words: 'its words', description: 'a Google description', topic: 'a topic', author: 'a writer', photo: 'a photo description',
};
/** "Still needs a topic and a Google description", or "Ready to publish". */
export function draftNeeds(p: Article): string {
  const missing = articleChecklist(fieldsOf(p)).filter((c) => !c.done && !c.optional).map((c) => NEEDS[c.key]);
  if (!missing.length) return 'Ready to publish';
  const last = missing.pop()!;
  return `Still needs ${missing.length ? `${missing.join(', ')} and ${last}` : last}`;
}

export const searchText = (item: PlanItem | null) =>
  item?.search_volume ? `Searched about ${item.search_volume.toLocaleString('en-US')} times a month` : '';
export const answersText = (item: PlanItem | null) =>
  item?.target_question ? `Answers "${item.target_question}"` : item?.keyword ? `Answers "${item.keyword}"` : '';

/** The status to save with a plan: giving it a writer or a date moves it up to "Write these next". */
export function plannedStatus(status: PlanItem['status'], assignedTo: string | null, due: string | null): PlanItem['status'] {
  if (status === 'idea' && (assignedTo || due)) return 'assigned';
  if (status === 'assigned' && !assignedTo && !due) return 'idea';
  return status;
}

export const slugify = (text: string) => text.toLowerCase().trim().replace(/[\u2019']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** A free web address made from the title: "grief-at-work", then "grief-at-work-2". */
export function freeAddress(title: string, taken: Iterable<string>): string {
  const used = new Set([...taken].map((t) => t.replace(/^\/+|\/+$/g, '').toLowerCase()));
  const base = slugify(title) || 'article';
  let address = base;
  for (let n = 2; used.has(address); n++) address = `${base}-${n}`;
  return address;
}
