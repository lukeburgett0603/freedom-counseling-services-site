// Pickers for the page editors. Rule (Luke, 12/28/2026): where the options
// are finite, always a picker; a text box is only for words someone writes.
// Used by components/PageBlocksEditor.astro (original designs) and
// lib/pageBuilderEditor.ts (frameworks). Values are the ones the designs read.
import type { ChoiceOption } from '../lib/blocks';

/** Icons a practice can pick, in plain words. Values are Phosphor names. */
export const ICON_CHOICES: ChoiceOption[] = [
  { value: 'check-circle', label: 'Check mark' },
  { value: 'calendar-check', label: 'Calendar' },
  { value: 'clock', label: 'Clock' },
  { value: 'video-camera', label: 'Video (online)' },
  { value: 'house-line', label: 'Building (in person)' },
  { value: 'door-open', label: 'Open door' },
  { value: 'map-pin', label: 'Map pin' },
  { value: 'car', label: 'Car' },
  { value: 'phone', label: 'Phone' },
  { value: 'envelope-simple', label: 'Envelope' },
  { value: 'chat-circle-text', label: 'Speech bubble' },
  { value: 'note-pencil', label: 'Pencil and paper' },
  { value: 'receipt', label: 'Receipt (cost)' },
  { value: 'user', label: 'One person' },
  { value: 'users', label: 'Two people' },
  { value: 'users-three', label: 'Group of people' },
  { value: 'user-circle-check', label: 'Person with a check mark' },
  { value: 'baby', label: 'Baby' },
  { value: 'student', label: 'Student' },
  { value: 'graduation-cap', label: 'Graduation cap' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'shield-check', label: 'Shield (private)' },
  { value: 'heart', label: 'Heart' },
  { value: 'hand-heart', label: 'Hand holding a heart' },
  { value: 'handshake', label: 'Handshake' },
  { value: 'leaf', label: 'Leaf' },
  { value: 'compass', label: 'Compass' },
  { value: 'book-open', label: 'Open book' },
  { value: 'church', label: 'Church' },
  { value: 'cross', label: 'Cross' },
];

export const TEAM_PLACE: ChoiceOption[] = [
  { value: '', label: 'Don\'t show them', help: 'Nothing in this section shows on the page.' },
  { value: 'top', label: 'Near the top', help: 'Right under the quick facts. Best when the page is about choosing a counselor.' },
  { value: 'all', label: 'Lower down', help: 'After the main sections. Best when a visitor should read about the page\'s topic first.' },
];

export const HERO_PHOTOS: ChoiceOption[] = [
  { value: '', label: 'No photos', help: 'The headline stands alone.' },
  { value: 'team', label: 'Your counselors\' photos', help: 'They come from each counselor\'s own page.' },
];

export interface PickerPage { title: string; slug: string; page_type: string; status: string }
const GROUPS: [string, string[]][] = [
  ['Services', ['Service Page', 'Service Hub']],
  ['Counselors', ['Counselor Profile']],
  ['Places', ['Service Area', 'Service Areas Overview']],
  ['Articles', ['Blog Post']],
];

/** Options for a picker that lists the practice's own pages. Published only. */
export function pageChoices(from: 'pages' | 'counselors' | 'articles', pages: PickerPage[]): { group: string; options: ChoiceOption[] }[] {
  const live = pages.filter((p) => p.status === 'content-complete').sort((a, b) => a.title.localeCompare(b.title));
  if (from === 'counselors') return [{ group: '', options: live.filter((p) => p.page_type === 'Counselor Profile').map((p) => ({ value: p.slug, label: p.title })) }];
  if (from === 'articles') return [{ group: '', options: live.filter((p) => p.page_type === 'Blog Post').map((p) => ({ value: p.slug, label: p.title })) }];
  const opt = (p: PickerPage) => ({ value: p.page_type === 'Homepage' || p.slug === 'home' ? '/' : `/${p.slug}`, label: p.title });
  const grouped = GROUPS.map(([group, types]) => ({ group, options: live.filter((p) => types.includes(p.page_type)).map(opt) }));
  const taken = GROUPS.flatMap(([, t]) => t);
  return [{ group: 'Main pages', options: live.filter((p) => !taken.includes(p.page_type)).map(opt) }, ...grouped].filter((g) => g.options.length);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const bare = (s: string) => s.replace(/(.)\/$/, '$1');

/**
 * The <option> list for one picker, with `value` selected. A saved value that
 * isn't on the list (an outside link, a counselor who left) stays as its own
 * option, so opening and saving a page never changes it.
 */
export function optionsHtml(from: 'icons' | 'pages' | 'counselors' | 'articles', value: string, empty: string, pages: PickerPage[]): string {
  const groups = from === 'icons' ? [{ group: '', options: ICON_CHOICES }] : pageChoices(from, pages);
  const all = groups.flatMap((g) => g.options);
  const match = all.find((o) => o.value === value) ?? all.find((o) => bare(o.value) === bare(value));
  const gone = pages.find((p) => p.slug === bare(value).replace(/^\//, ''));
  const kept = value && !match
    ? `<option value="${esc(value)}" selected>${esc(gone ? `${gone.title} (not on your site now)` : from === 'icons' ? 'The icon it has now' : value)}</option>` : '';
  const one = (o: ChoiceOption) => `<option value="${esc(o === match ? value : o.value)}"${o === match ? ' selected' : ''}>${esc(o.label)}</option>`;
  return `<option value="">${esc(empty)}</option>${kept}${groups.map((g) => (g.group ? `<optgroup label="${esc(g.group)}">${g.options.map(one).join('')}</optgroup>` : g.options.map(one).join(''))).join('')}`;
}
