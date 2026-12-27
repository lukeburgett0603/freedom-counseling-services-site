// Page Builder copy frameworks (approved by Luke 12/26/2026; wording in the
// knowledge base's page-builder/copy/01-frameworks-and-notes.md). A
// framework is an ordered list of sections; each section has a `kind` that
// every layout knows how to draw (src/designs/layouts.ts) and the blocks it
// stores. Plain .ts so the admin's browser code can import it.
//
// Block keys reuse the older designs' keys wherever the meaning is the same
// (brings.*, empathy.*, signs.*, sections, team.*, start.*, cost.*,
// vision.*, elsewhere.*, expect.*, faq.*, request.*), so a page moving onto
// a framework, or switching between frameworks, keeps its words.

import type { BlockDef } from '../lib/blocks';

export type PageKind = 'home' | 'service' | 'profile';

// What a section is, as far as a layout is concerned.
export type SectionKind =
  | 'top'         // the top of the page (blueprint rules)
  | 'card'        // a counselor's card on other pages (not drawn on their page)
  | 'quotes'      // lines in the visitor's words, each linking to a page
  | 'signs'       // short lines in the visitor's words
  | 'prose'       // heading + text
  | 'prose-list'  // several heading + text pairs
  | 'steps'       // heading + numbered steps
  | 'cost'        // heading + price range (automatic) + text
  | 'team'        // counselor cards
  | 'expect'      // first sessions (heading + text), drawn beside cost when both are present
  | 'refer'       // honest limits, a quiet note
  | 'faith'       // how faith fits, a statement band
  | 'proof'       // credentials, memberships, colleague endorsements
  | 'urgency'     // honest reasons to start now + real openings + 988
  | 'facts'       // short facts strip under the top
  | 'credentials' // counselor core facts, automatic from Counselor settings
  | 'quote'       // one sentence in the counselor's own words
  | 'related'     // related articles, automatic
  | 'faq'         // questions (edited under FAQs)
  | 'request';    // the request form

export interface FrameworkSection {
  id: string;
  name: string;
  kind: SectionKind;
  /** Required sections must have words before the page can publish. */
  required: boolean;
  /** Optional sections the owner can switch on; off by default when true. */
  optional?: boolean;
  blocks: BlockDef[];
}

export interface Framework {
  id: string;
  pageKind: PageKind;
  name: string;
  /** Plain words shown first, the real term after. */
  plainName: string;
  /** Which service topic makes it the recommended one. */
  recommendedFor?: 'home' | 'problem' | 'goal' | 'approach' | 'profile';
  card: { what: string; when: string; weak: string };
  sections: FrameworkSection[];
}

// ---------------------------------------------------------------------------
// Shared pieces

const top = (pageKind: PageKind): FrameworkSection => ({
  id: 'top',
  name: 'Top of page',
  kind: 'top',
  required: true,
  blocks: [
    { section: 'Top of page', key: 'hero.eyebrow', label: pageKind === 'profile' ? 'Small label above the name (optional)' : 'Small label above the headline (optional)', kind: 'text', maxLength: 70, fallback: '' },
    { section: 'Top of page', key: 'hero.subhead', label: pageKind === 'profile' ? 'Who they help (a sentence or two)' : 'Line under the headline', kind: 'text', maxLength: 220 },
    { section: 'Top of page', key: 'hero.trust', label: 'Trust line under the button', kind: 'text', maxLength: 90, fallback: '', help: 'Only what is true, like "Licensed in Kentucky · In person and online · Usually seen within a week".' },
    { section: 'Top of page', key: 'hero.image', label: 'Photo', kind: 'image', fallback: null, help: 'A warm, real photo. Describe it for people who can\'t see it.' },
  ],
});

const facts: FrameworkSection = {
  id: 'facts', name: 'Facts under the top', kind: 'facts', required: false, optional: true,
  blocks: [{
    section: 'Facts under the top', key: 'facts', label: 'Facts (2 to 4)', kind: 'list', fallback: [],
    fields: [{ key: 'icon', label: 'Icon', kind: 'text' }, { key: 'text', label: 'Fact', kind: 'text' }],
  }],
};

const faith: FrameworkSection = {
  id: 'faith', name: 'Faith', kind: 'faith', required: false, optional: true,
  blocks: [
    { section: 'Faith', key: 'faith.heading', label: 'Heading', kind: 'text', fallback: '' },
    { section: 'Faith', key: 'faith.body', label: 'Text', kind: 'rich', fallback: '' },
  ],
};

const proof: FrameworkSection = {
  id: 'proof', name: 'Proof', kind: 'proof', required: false, optional: true,
  blocks: [
    { section: 'Proof', key: 'proof.heading', label: 'Heading', kind: 'text', fallback: '' },
    { section: 'Proof', key: 'proof.items', label: 'Credentials, memberships, years in practice', kind: 'list', fallback: [], fields: [{ key: 'text', label: 'Fact', kind: 'text' }] },
    {
      section: 'Proof', key: 'proof.endorsements', label: 'Colleagues who recommend you', kind: 'list', fallback: [],
      help: 'Real colleagues only, named, who agreed to be quoted. Never clients.',
      fields: [{ key: 'quote', label: 'What they said', kind: 'text' }, { key: 'name', label: 'Name', kind: 'text' }, { key: 'role', label: 'Their role', kind: 'text' }],
    },
  ],
};

const urgency: FrameworkSection = {
  id: 'urgency', name: 'Why now', kind: 'urgency', required: false, optional: true,
  blocks: [
    { section: 'Why now', key: 'urgency.heading', label: 'Heading', kind: 'text', fallback: '' },
    { section: 'Why now', key: 'urgency.body', label: 'Text', kind: 'rich', fallback: '', help: 'The openings line and the 988 crisis line are added for you.' },
  ],
};

const team = (pageKind: PageKind): FrameworkSection => ({
  id: 'team', name: pageKind === 'home' ? 'Who we are' : "Who you'd see", kind: 'team', required: true,
  blocks: [
    { section: pageKind === 'home' ? 'Who we are' : "Who you'd see", key: 'team.heading', label: 'Heading', kind: 'text' },
    { section: pageKind === 'home' ? 'Who we are' : "Who you'd see", key: 'team.lede', label: 'Intro (optional)', kind: 'text', fallback: '' },
    ...(pageKind === 'service'
      ? [{
          section: "Who you'd see", key: 'team.items', label: 'Counselors for this service', kind: 'list' as const,
          fields: [{ key: 'slug', label: 'Counselor page', kind: 'text' as const }, { key: 'text', label: 'What they do here', kind: 'text' as const }],
        }]
      : []),
    { section: pageKind === 'home' ? 'Who we are' : "Who you'd see", key: 'team.note', label: 'Line under the cards', kind: 'text', fallback: '' },
  ],
});

const cost = (name = 'What it costs'): FrameworkSection => ({
  id: 'cost', name, kind: 'cost', required: true,
  blocks: [
    { section: name, key: 'cost.heading', label: 'Heading', kind: 'text', fallback: 'What it costs' },
    { section: name, key: 'cost.note', label: 'Short note under the price', kind: 'text', fallback: '' },
    { section: name, key: 'cost.body', label: 'Text', kind: 'rich', help: 'The price range above it fills in from your counselors\' rates.' },
  ],
});

const expect: FrameworkSection = {
  id: 'expect', name: 'What to expect', kind: 'expect', required: true,
  blocks: [
    { section: 'What to expect', key: 'expect.heading', label: 'Heading', kind: 'text' },
    { section: 'What to expect', key: 'expect.body', label: 'Text', kind: 'rich' },
  ],
};

const faq: FrameworkSection = {
  id: 'faq', name: 'Questions', kind: 'faq', required: true,
  blocks: [{ section: 'Questions', key: 'faq.heading', label: 'Heading', kind: 'text', fallback: 'Common questions' }],
};

const related: FrameworkSection = {
  id: 'related', name: 'Related articles', kind: 'related', required: false,
  blocks: [{ section: 'Related articles', key: 'related.heading', label: 'Heading', kind: 'text', fallback: 'Related articles' }],
};

const request = (name = 'Request'): FrameworkSection => ({
  id: 'request', name, kind: 'request', required: true,
  blocks: [
    { section: name, key: 'request.heading', label: 'Heading', kind: 'text' },
    { section: name, key: 'request.text', label: 'Text', kind: 'text' },
    { section: name, key: 'request.crisis', label: 'Crisis line wording (optional)', kind: 'rich', fallback: '' },
    { section: name, key: 'request.format_note', label: 'Note under in person / online', kind: 'text', fallback: '' },
  ],
});

const prose = (id: string, name: string, prefix: string, required = true, help?: string): FrameworkSection => ({
  id, name, kind: 'prose', required,
  blocks: [
    { section: name, key: `${prefix}.heading`, label: 'Heading', kind: 'text' },
    { section: name, key: `${prefix}.body`, label: 'Text', kind: 'rich', help },
  ],
});

const proseList = (id: string, name: string): FrameworkSection => ({
  id, name, kind: 'prose-list', required: true,
  blocks: [{
    section: name, key: 'sections', label: 'Sections, in order', kind: 'list',
    fields: [{ key: 'heading', label: 'Heading', kind: 'text' }, { key: 'body', label: 'Text', kind: 'rich' }],
  }],
});

const signs = (id: string, name: string, prefix: string): FrameworkSection => ({
  id, name, kind: 'signs', required: true,
  blocks: [
    { section: name, key: `${prefix}.heading`, label: 'Heading', kind: 'text' },
    { section: name, key: `${prefix}.items`, label: 'Lines, in a client\'s words', kind: 'list', fields: [{ key: 'text', label: 'Line', kind: 'text' }] },
  ],
});

const homeStruggle: FrameworkSection = {
  id: 'struggle', name: 'The struggle', kind: 'quotes', required: true,
  blocks: [
    { section: 'The struggle', key: 'brings.heading', label: 'Heading', kind: 'text' },
    { section: 'The struggle', key: 'brings.lede', label: 'Intro (optional)', kind: 'text', fallback: '' },
    {
      section: 'The struggle', key: 'brings.items', label: 'Lines, in clients\' own words', kind: 'list',
      fields: [{ key: 'quote', label: 'What they might say', kind: 'text' }, { key: 'label', label: 'Service name', kind: 'text' }, { key: 'href', label: 'Links to', kind: 'link' }],
    },
  ],
};

const plan: FrameworkSection = {
  id: 'plan', name: 'The plan', kind: 'steps', required: true,
  blocks: [
    { section: 'The plan', key: 'start.heading', label: 'Heading', kind: 'text' },
    {
      section: 'The plan', key: 'start.steps', label: 'Steps (3 is best)', kind: 'list',
      fields: [{ key: 'icon', label: 'Icon', kind: 'text' }, { key: 'title', label: 'Step', kind: 'text' }, { key: 'text', label: 'Text', kind: 'text' }],
    },
  ],
};

const refer: FrameworkSection = {
  id: 'refer', name: 'When we refer out', kind: 'refer', required: false,
  blocks: [
    { section: 'When we refer out', key: 'elsewhere.heading', label: 'Heading', kind: 'text', fallback: '' },
    { section: 'When we refer out', key: 'elsewhere.body', label: 'Text', kind: 'rich', fallback: '' },
  ],
};

const card: FrameworkSection = {
  id: 'card', name: 'Card on other pages', kind: 'card', required: true,
  blocks: [
    { section: 'Card on other pages', key: 'card.credential', label: 'Credential line on cards', kind: 'text', fallback: '', help: 'Blank uses the license from Counselor settings.' },
    { section: 'Card on other pages', key: 'card.summary', label: 'Who they help (one line, for cards)', kind: 'text', maxLength: 90 },
  ],
};

const credentials: FrameworkSection = {
  id: 'credentials', name: 'Credentials and training', kind: 'credentials', required: true,
  blocks: [{ section: 'Credentials and training', key: 'credentials.heading', label: 'Heading', kind: 'text', fallback: 'Credentials and training' }],
};

const practical: FrameworkSection = {
  id: 'practical', name: 'Practical details', kind: 'prose', required: false,
  blocks: [
    { section: 'Practical details', key: 'practical.heading', label: 'Heading', kind: 'text', fallback: 'Practical details' },
    { section: 'Practical details', key: 'practical.body', label: 'Anything the settings don\'t cover', kind: 'rich', fallback: '' },
  ],
};

const theirWords = (name: string): FrameworkSection => ({
  id: 'words', name, kind: 'quote', required: false,
  blocks: [{ section: name, key: 'quote', label: 'A sentence in their own words', kind: 'text', maxLength: 200, fallback: '' }],
});

// ---------------------------------------------------------------------------
// The frameworks

export const FRAMEWORKS: Framework[] = [
  {
    id: 'home-story', pageKind: 'home', name: 'Story', plainName: 'Story', recommendedFor: 'home',
    card: {
      what: 'Your page tells a short story with the visitor as the main character. They have a struggle, they meet a guide who understands (you), you give them a simple plan, and the page shows what life could look like after.',
      when: 'Homepages, where visitors arrive for many different reasons. The story fits every one of them.',
      weak: 'It\'s longer than other frameworks, and it only works if the struggle section really sounds like your clients.',
    },
    sections: [
      top('home'), facts, homeStruggle,
      prose('understanding', 'Understanding', 'empathy'),
      faith, team('home'), proof, plan, cost(),
      prose('after', 'Life after', 'vision', true, 'A picture, not a promise. Write "imagine", never "you will".'),
      urgency, refer, faq, request(),
    ],
  },
  {
    id: 'home-aida', pageKind: 'home', name: 'AIDA', plainName: 'Attention, Interest, Desire, Action',
    card: {
      what: 'A classic order from advertising: get attention, build interest, create desire, then ask for the action.',
      when: 'Practices whose visitors are still deciding whether counseling is right for them at all.',
      weak: 'It can feel salesy if the Desire section pushes. In counseling, desire comes from hope and trust, not hype.',
    },
    sections: [
      top('home'), facts,
      prose('interest', 'Interest', 'interest'),
      prose('desire', 'Desire', 'desire'),
      team('home'), proof, cost(), faith, urgency, faq, request('Action'),
    ],
  },
  {
    id: 'service-pas', pageKind: 'service', name: 'PAS', plainName: 'Problem, Agitate, Solve (with an empathetic middle step)', recommendedFor: 'problem',
    card: {
      what: 'Name the problem, show you understand what it costs them, then explain how you help. Most marketers say "agitate", meaning turn up the pain. We don\'t. Our middle step names the cost gently, the way you would in a first session.',
      when: 'Pages about a struggle: anxiety, depression, trauma, OCD. The visitor already knows their problem and searched for it.',
      weak: 'Too much focus on pain feels heavy. Keep the middle step short and kind.',
    },
    sections: [
      top('service'), facts,
      signs('struggle', 'The struggle', 'signs'),
      prose('costs-them', 'What it costs them', 'agitate', true, 'Two or three gentle sentences. Name the cost; don\'t turn up the pain.'),
      proseList('help', 'How we help'),
      faith, team('service'), proof, expect, cost('What it costs (fees)'), urgency, faq, related, request(),
    ],
  },
  {
    id: 'service-bab', pageKind: 'service', name: 'Before, After, Bridge', plainName: 'Before, After, Bridge', recommendedFor: 'goal',
    card: {
      what: 'Show life now, picture life after, then explain how counseling bridges the two.',
      when: 'Pages about a goal: couples counseling, premarital counseling, life transitions. These visitors are picturing something better.',
      weak: 'The "after" can sound like a promise. Write it as a picture ("imagine"), never "you will".',
    },
    sections: [
      top('service'), facts,
      prose('now', 'Life now', 'now'),
      prose('after', 'Life after', 'vision', true, 'A picture, not a promise. Write "imagine", never "you will".'),
      proseList('bridge', 'The bridge'),
      faith, team('service'), proof, expect, cost(), urgency, faq, related, request(),
    ],
  },
  {
    id: 'service-explain', pageKind: 'service', name: 'Explain, then invite', plainName: 'Explain, then invite', recommendedFor: 'approach',
    card: {
      what: 'Answer what the therapy is first, describe what it feels like, then help the visitor decide if it\'s right for them.',
      when: 'Pages about a type of therapy: EMDR, CBT, IFS, DBT-informed. Visitors are researching a method and want understanding before anything else.',
      weak: 'It can read like a textbook. Keep it about the person, not the method\'s history.',
    },
    sections: [
      top('service'), facts,
      prose('what', 'What it is', 'what'),
      prose('feels', 'What a session feels like', 'feels'),
      signs('helps', 'Who it helps', 'helps'),
      prose('right', 'Is it right for me', 'right'),
      team('service'), proof, cost(), faith, faq, related, request(),
    ],
  },
  {
    id: 'service-story', pageKind: 'service', name: 'Story', plainName: 'Story',
    card: {
      what: 'The same story as the homepage, focused on one service.',
      when: 'Practices that want every page to feel like one voice.',
      weak: 'It\'s longer, and it can repeat the homepage if the struggle isn\'t specific to this service.',
    },
    sections: [
      top('service'), facts,
      signs('struggle', 'The struggle', 'signs'),
      prose('understanding', 'Understanding', 'empathy'),
      proseList('help', 'How we help'),
      team('service'), plan, cost(),
      prose('after', 'Life after', 'vision', true, 'A picture, not a promise. Write "imagine", never "you will".'),
      faith, proof, urgency, faq, related, request(),
    ],
  },
  {
    id: 'profile-who', pageKind: 'profile', name: 'Who I help first', plainName: 'Who I help first', recommendedFor: 'profile',
    card: {
      what: 'It leads with who the counselor works with, then how they work, then their background.',
      when: 'Most counselor pages. Visitors are asking "could this person help someone like me?"',
      weak: 'It can feel less personal if "how I work" is too clinical.',
    },
    sections: [
      card, top('profile'),
      prose('who', 'Who I help', 'who'),
      proseList('how', 'How I work'),
      credentials, faith, practical, theirWords('In my words'), request(),
    ],
  },
  {
    id: 'profile-story', pageKind: 'profile', name: 'My story first', plainName: 'My story first',
    card: {
      what: 'It leads with the counselor\'s own story: why they do this work.',
      when: 'Counselors whose background is part of why clients choose them, like a counselor who is also a veteran or a pastor.',
      weak: 'Visitors still want to know who you help. Keep the story short and connect it to them.',
    },
    sections: [
      card, top('profile'),
      prose('story', 'My story', 'story'),
      prose('who', 'Who I help', 'who'),
      proseList('how', 'How I work'),
      credentials, faith, practical, request(),
    ],
  },
];

export const FRAMEWORK_BY_ID: Record<string, Framework> = Object.fromEntries(FRAMEWORKS.map((f) => [f.id, f]));

export function frameworksFor(kind: PageKind): Framework[] {
  return FRAMEWORKS.filter((f) => f.pageKind === kind);
}

export function pageKindOf(pageType: string): PageKind | null {
  if (pageType === 'Homepage') return 'home';
  if (pageType === 'Service Hub' || pageType === 'Service Page') return 'service';
  if (pageType === 'Counselor Profile') return 'profile';
  return null;
}

/** The recommended framework for a page, from its kind and topic. */
export function recommendedFramework(kind: PageKind, topic?: string | null): Framework {
  const list = frameworksFor(kind);
  const want = kind === 'service' ? (topic ?? 'problem') : kind;
  return list.find((f) => f.recommendedFor === want) ?? list[0];
}

/** Every block a framework stores, in page order. */
export function frameworkBlocks(f: Framework): BlockDef[] {
  return f.sections.flatMap((s) => s.blocks);
}

/**
 * Which of a page's stored words carry over to another framework: blocks
 * whose key exists in both. Everything else is set aside (kept in the
 * database, restorable), never deleted.
 */
export function carryOver(from: Framework | null, to: Framework, stored: Map<string, unknown>) {
  const toKeys = new Set(frameworkBlocks(to).map((b) => b.key));
  const kept: string[] = [];
  const setAside: string[] = [];
  for (const key of stored.keys()) (toKeys.has(key) ? kept : setAside).push(key);
  return { kept, setAside, fromId: from?.id ?? null };
}
