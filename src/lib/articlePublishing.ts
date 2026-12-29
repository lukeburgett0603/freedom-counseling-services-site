// The rules for saving and publishing an article (admin Articles screen and
// the site build share them, so they can't disagree). Tested by
// scripts/test-article-publishing.mjs.
//
//   - An article is on the website when it's published AND its date has come.
//   - A draft needs only a title.
//   - Saving never replaces a Google title someone wrote.

/** Every practice so far is on Eastern time. Change it here for one that isn't. */
export const PRACTICE_TIME_ZONE = 'America/New_York';

/** Today at the practice, YYYY-MM-DD (never UTC, which is tomorrow by evening). */
export function practiceToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: PRACTICE_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

type Dated = { status: string; date_published?: string | null };
export type ArticleState = 'draft' | 'scheduled' | 'live';

export function articleState(post: Dated | null | undefined, today: string = practiceToday()): ArticleState {
  if (!post || post.status !== 'content-complete') return 'draft';
  return post.date_published && post.date_published.slice(0, 10) > today ? 'scheduled' : 'live';
}

/** Build-time: leave out an article whose date hasn't come. Other pages never wait. */
export function isWaitingArticle(page: Dated & { page_type: string }, today: string = practiceToday()): boolean {
  return page.page_type === 'Blog Post' && articleState(page, today) === 'scheduled';
}

/** YYYY-MM-DD as MM/DD/YYYY. */
export function usDate(ymd: string): string {
  const [y, m, d] = ymd.slice(0, 10).split('-');
  return `${m}/${d}/${y}`;
}

export interface SavedTitles {
  title: string;
  h1: string | null;
  meta_title: string | null;
}

/**
 * The Google title to save. One somebody wrote is kept, always. One we made
 * from the old title ("Old title | Blog" or "Old title | Practice") follows
 * the title when it changes.
 */
export function googleTitle(title: string, practiceName: string, saved: SavedTitles | null): string {
  const made = practiceName ? `${title} | ${practiceName}` : title;
  if (!saved?.meta_title) return made;
  const madeFromOld = [saved.title, `${saved.title} | Blog`, `${saved.title} | ${practiceName}`].includes(saved.meta_title);
  return madeFromOld && title !== saved.title ? made : saved.meta_title;
}

/** The headline on the page follows the title unless someone wrote a different one. */
export function headline(title: string, saved: SavedTitles | null): string {
  return saved?.h1 && saved.h1 !== saved.title ? saved.h1 : title;
}

export interface ArticleFields {
  title: string;
  address: string;
  topic: string;
  description: string;
  hasWords: boolean;
  author: string;
  date: string;
  hasPhoto: boolean;
  photoDescription: string;
}

/** What stops this save, in plain words, or null. */
export function saveProblem(
  f: ArticleFields,
  kind: 'draft' | 'publish',
  current: ArticleState = 'draft',
  today: string = practiceToday(),
): string | null {
  if (!f.title.trim()) return kind === 'draft' ? 'Add a title first. That\'s all a draft needs.' : 'Add a title.';
  if (kind === 'draft') return null;
  if (!f.hasWords) return 'Write the article first.';
  if (!f.address.trim()) return 'Add a web address.';
  if (!f.topic) return 'Choose a topic.';
  if (!f.author.trim()) return 'Add who wrote it.';
  if (!f.description.trim()) return 'Write the search description. It\'s the text people see under the title on Google.';
  if (f.hasPhoto && !f.photoDescription.trim()) return 'Describe the photo in a few words.';
  if (!f.date) return 'Pick a publish date.';
  if (current === 'live' && f.date > today) {
    return 'This article is already on your website, so its date can\'t be in the future. To hide it for now, take it off the website.';
  }
  return null;
}

export type ChecklistKey = 'title' | 'words' | 'description' | 'topic' | 'author' | 'photo';
export interface ChecklistItem {
  key: ChecklistKey;
  label: string;
  done: boolean;
  /** What to say while it isn't done. */
  todo: string;
  optional?: boolean;
}

/** "Before it goes live": the same rules as saveProblem, one row each. */
export function articleChecklist(f: ArticleFields): ChecklistItem[] {
  return [
    { key: 'title', label: 'Title', done: !!f.title.trim(), todo: 'To write' },
    { key: 'words', label: 'The article', done: f.hasWords, todo: 'To write' },
    { key: 'description', label: 'Google description', done: !!f.description.trim(), todo: 'To write' },
    { key: 'topic', label: 'Topic', done: !!f.topic, todo: 'To pick' },
    { key: 'author', label: 'Who wrote it', done: !!f.author.trim(), todo: 'To pick' },
    f.hasPhoto
      ? { key: 'photo', label: 'Photo', done: !!f.photoDescription.trim(), todo: 'Describe it' }
      : { key: 'photo', label: 'Photo', done: false, todo: 'Optional', optional: true },
  ];
}
