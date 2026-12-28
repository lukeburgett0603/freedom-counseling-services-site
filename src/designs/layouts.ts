// Page Builder layouts and section styles (approved by Luke 12/26/2026).
// A framework decides what each section says; a layout decides how the
// page looks. Every layout can draw every section kind, so any framework
// works with any layout of its page kind (checked by
// scripts/check-page-builder.mjs). Style choices are limited to options
// that read the practice's own design tokens (src/styles/site.css), so
// whatever an owner picks matches the rest of their site.
// Plain .ts so the admin's browser code can import it.

import type { PageKind, SectionKind } from './frameworks';

// Top styles are set per layout for the first three kinds; topDefault() covers the rest.
type TopKind = 'home' | 'service' | 'profile';

export type TopStyle = 'photo' | 'fullbleed' | 'faces' | 'form';
export type ListStyle = 'cards' | 'rows' | 'steps';
export type Surface = 'plain' | 'tint';
export type QuoteStyle = 'centered' | 'photo';

export interface SectionStyle {
  top?: TopStyle;
  list?: ListStyle;
  surface?: Surface;
  quote?: QuoteStyle;
}

export interface Layout {
  id: 'calm' | 'warm' | 'direct';
  name: string;
  description: string;
  /** Defaults when a section has no style of its own. */
  defaults: { top: Record<TopKind, TopStyle>; list: ListStyle; quote: QuoteStyle };
  /** How text sections are drawn: one shape per layout, never alternating.
   * rows: heading left, words right (Calm); cards: a centered statement,
   * then numbered cards (Warm); column: one narrow reading column (Direct). */
  prose: 'rows' | 'cards' | 'column';
  /** Tint every other eligible section (warm), or only where chosen. */
  bands: 'alternate' | 'chosen';
  /** Tighter vertical rhythm (direct). */
  compact: boolean;
}

export const LAYOUTS: Layout[] = [
  {
    id: 'calm',
    name: 'Calm and spacious',
    description: 'Big, clear type and lots of space. Headings sit beside their words in tidy rows. Good for a quiet, reassuring feel.',
    defaults: { top: { home: 'photo', service: 'photo', profile: 'photo' }, list: 'rows', quote: 'centered' },
    prose: 'rows',
    bands: 'chosen',
    compact: false,
  },
  {
    id: 'warm',
    name: 'Warm and personal',
    description: 'Faces come first, with soft color bands and cards. Good for practices where the people are the draw.',
    defaults: { top: { home: 'faces', service: 'faces', profile: 'photo' }, list: 'cards', quote: 'photo' },
    prose: 'cards',
    bands: 'alternate',
    compact: false,
  },
  {
    id: 'direct',
    name: 'Clear and direct',
    description: 'A short top with the form right beside it. The fastest path to Request. Good for visitors who already know what they want.',
    defaults: { top: { home: 'form', service: 'form', profile: 'form' }, list: 'rows', quote: 'centered' },
    prose: 'column',
    bands: 'chosen',
    compact: true,
  },
];

export const LAYOUT_BY_ID: Record<string, Layout> = Object.fromEntries(LAYOUTS.map((l) => [l.id, l]));
export const DEFAULT_LAYOUT = 'calm';

/** Which style choices each section kind offers in the editor. */
export const STYLE_OPTIONS: Partial<Record<SectionKind, (keyof SectionStyle)[]>> = {
  top: ['top'],
  signs: ['list', 'surface'],
  prose: ['surface'],
  'prose-list': ['surface'],
  steps: ['list', 'surface'],
  proof: ['list', 'surface'],
  urgency: ['surface'],
};

export const TOP_STYLE_LABELS: Record<TopStyle, string> = {
  photo: 'Photo beside the words',
  fullbleed: 'Full-width photo',
  faces: 'Faces of your counselors',
  form: 'Form beside the words',
};

export const LIST_STYLE_LABELS: Record<ListStyle, string> = { cards: 'Cards', rows: 'Rows', steps: 'Numbered steps' };
export const SURFACE_LABELS: Record<Surface, string> = { plain: 'Plain', tint: 'Soft color' };
export const QUOTE_STYLE_LABELS: Record<QuoteStyle, string> = { centered: 'Large and centered', photo: 'Beside a photo' };

/** Top styles that make sense on each page kind (no counselor mosaic on a counselor's own page). */
export function topStylesFor(kind: PageKind): TopStyle[] {
  if (kind === 'contact') return ['form']; // the form is why people come
  // No faces above a list of the same faces.
  if (kind === 'profile' || kind === 'counselors' || kind === 'fees') return ['photo', 'fullbleed', 'form'];
  return ['photo', 'fullbleed', 'faces', 'form'];
}

/** The layout's own top style for a page kind. */
export function topDefault(layout: Layout, kind: PageKind): TopStyle {
  const t = kind === 'home' || kind === 'profile' ? layout.defaults.top[kind] : layout.defaults.top.service;
  const allowed = topStylesFor(kind);
  return allowed.includes(t) ? t : allowed[0];
}

/** Section kinds a tinted band can sit behind. */
const TINTABLE: SectionKind[] = ['signs', 'prose', 'prose-list', 'steps', 'proof', 'urgency', 'faith'];

/**
 * Resolve every drawn section's style for a page: the section's own choice,
 * else the layout's default. Then enforce the rule that two tinted sections
 * never sit next to each other (the second becomes plain).
 */
export function resolveStyles(
  layout: Layout,
  kind: PageKind,
  sections: { id: string; kind: SectionKind }[],
  chosen: Record<string, SectionStyle>,
): Record<string, Required<SectionStyle>> {
  const out: Record<string, Required<SectionStyle>> = {};
  let prevTint = false;
  let prevId: string | null = null;
  let eligibleIndex = 0;
  for (const s of sections) {
    const c = chosen[s.id] ?? {};
    let surface: Surface = c.surface ?? 'plain';
    if (!c.surface && layout.bands === 'alternate' && TINTABLE.includes(s.kind)) {
      surface = eligibleIndex % 2 === 1 ? 'tint' : 'plain';
    }
    if (TINTABLE.includes(s.kind)) eligibleIndex++;
    if (!TINTABLE.includes(s.kind)) surface = 'plain';
    if (s.kind === 'faith') {
      // The faith band is always tinted, so the section before it gives way.
      surface = 'tint';
      if (prevTint && prevId) out[prevId].surface = 'plain';
    } else if (surface === 'tint' && prevTint) surface = 'plain';
    prevTint = surface === 'tint';
    prevId = s.id;
    const allowedTop = topStylesFor(kind);
    const top = c.top && allowedTop.includes(c.top) ? c.top : topDefault(layout, kind);
    out[s.id] = {
      top,
      list: c.list ?? (s.kind === 'steps' ? 'steps' : layout.defaults.list),
      surface,
      quote: c.quote ?? layout.defaults.quote,
    };
  }
  return out;
}
