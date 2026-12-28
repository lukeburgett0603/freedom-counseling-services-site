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

export type PageKind =
  | 'home' | 'service' | 'profile'
  // The other page kinds (approved by Luke 12/28/2026; wording in
  // page-builder/copy/02-other-pages.md).
  | 'about' | 'services' | 'counselors' | 'location' | 'locations' | 'fees' | 'contact';

/** Kinds that follow the homepage's layout: no layout choice of their own. */
export const SITE_LAYOUT_KINDS: PageKind[] = ['locations', 'fees', 'contact'];
/** Kinds with a target search. The others are found by name or from the menu. */
export const SEARCH_KINDS: PageKind[] = ['home', 'service', 'profile', 'about', 'services', 'counselors', 'location', 'fees'];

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
  | 'services'    // every service, grouped, automatic from the service pages
  | 'chooser'     // a need in a client's words, and who fits it
  | 'here'        // the services people from this place ask for, with links
  | 'office'      // the office: address, hours, directions (automatic)
  | 'format'      // in person or online, automatic from license states
  | 'places'      // every location page, automatic
  | 'formats'     // in person or online for every state, automatic
  | 'rates'       // every counselor's rate, automatic
  | 'gfe'         // Good Faith Estimate notice, automatic, can't be removed
  | 'ways'        // phone, email, address and hours, automatic
  | 'crisis'      // the 988 line, automatic, can't be removed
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
  /** Location pages: only with an office there, or only without one. */
  only?: 'office' | 'no-office';
  blocks: BlockDef[];
}

export interface Framework {
  id: string;
  pageKind: PageKind;
  name: string;
  /** Plain words shown first, the real term after. */
  plainName: string;
  /** Which service topic makes it the recommended one. */
  recommendedFor?: PageKind | 'problem' | 'goal' | 'approach';
  card: { what: string; when: string; weak: string };
  /** Set on kinds with one structure: shown as "How this page is built", with no choice. */
  builtText?: string;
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
    fields: [{ key: 'icon', label: 'Icon', kind: 'text', from: 'icons', empty: 'Choose an icon' }, { key: 'text', label: 'Fact', kind: 'text' }],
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

const teamName = (k: PageKind) => (k === 'home' ? 'Who we are' : k === 'about' ? 'The team' : k === 'counselors' ? 'Every counselor' : k === 'location' ? 'Counselors who see clients here' : "Who you'd see");
const team = (pageKind: PageKind): FrameworkSection => ({
  id: 'team', name: teamName(pageKind), kind: 'team', required: true,
  blocks: [
    { section: teamName(pageKind), key: 'team.heading', label: 'Heading', kind: 'text' },
    { section: teamName(pageKind), key: 'team.lede', label: 'Intro (optional)', kind: 'text', fallback: '' },
    ...(pageKind === 'service'
      ? [{
          section: "Who you'd see", key: 'team.items', label: 'Counselors for this service', kind: 'list' as const,
          fields: [{ key: 'slug', label: 'Counselor page', kind: 'text' as const }, { key: 'text', label: 'What they do here', kind: 'text' as const }],
        }]
      : []),
    { section: teamName(pageKind), key: 'team.note', label: 'Line under the cards', kind: 'text', fallback: '' },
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
      fields: [{ key: 'quote', label: 'What they might say', kind: 'text' }, { key: 'label', label: 'Service name', kind: 'text' }, { key: 'href', label: 'Page it opens', kind: 'link', from: 'pages', empty: 'Choose a page' }],
    },
  ],
};

const plan: FrameworkSection = {
  id: 'plan', name: 'The plan', kind: 'steps', required: true,
  blocks: [
    { section: 'The plan', key: 'start.heading', label: 'Heading', kind: 'text' },
    {
      section: 'The plan', key: 'start.steps', label: 'Steps (3 is best)', kind: 'list',
      fields: [{ key: 'icon', label: 'Icon', kind: 'text', from: 'icons', empty: 'Choose an icon' }, { key: 'title', label: 'Step', kind: 'text' }, { key: 'text', label: 'Text', kind: 'text' }],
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

// The line under a service's name on the Services page.
const serviceCard: FrameworkSection = {
  id: 'card', name: 'Card on other pages', kind: 'card', required: false,
  blocks: [{ section: 'Card on other pages', key: 'card.summary', label: "Who it's for (one line, for cards)", kind: 'text', maxLength: 110, fallback: '', help: 'Blank uses the first sentence under this page\'s headline.' }],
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
// Pieces for the other page kinds

const text = (section: string, key: string, label: string, extra: Partial<BlockDef> = {}): BlockDef => ({ section, key, label, kind: 'text', ...extra });
const rich = (section: string, key: string, label: string, extra: Partial<BlockDef> = {}): BlockDef => ({ section, key, label, kind: 'rich', ...extra });

/** 3 to 5 short points, each with an optional bold start. */
const points = (id: string, name: string, prefix: string): FrameworkSection => ({
  id, name, kind: 'signs', required: true,
  blocks: [
    text(name, `${prefix}.heading`, 'Heading'),
    { section: name, key: `${prefix}.items`, label: 'Points (3 to 5)', kind: 'list', fields: [{ key: 'title', label: 'Bold start (optional)', kind: 'text' }, { key: 'text', label: 'Point', kind: 'text' }] },
  ],
});

const optionalProse = (id: string, name: string, prefix: string): FrameworkSection => ({
  ...prose(id, name, prefix, false), optional: true,
  blocks: [text(name, `${prefix}.heading`, 'Heading', { fallback: '' }), rich(name, `${prefix}.body`, 'Text', { fallback: '' })],
});

// The price range fills in, so the words are optional on these kinds.
const costAuto: FrameworkSection = {
  id: 'cost', name: 'What it costs', kind: 'cost', required: false,
  blocks: [
    text('What it costs', 'cost.heading', 'Heading', { fallback: 'What it costs' }),
    rich('What it costs', 'cost.body', 'One line about paying (optional)', { fallback: '' }),
  ],
};

/** The groups on the Services overview, and the block that holds each heading. */
export const SERVICE_GROUPS = {
  facing: [{ id: 'facing', label: "What you're facing" }, { id: 'approach', label: 'Approaches we use' }],
  who: [{ id: 'individuals', label: 'Individuals' }, { id: 'couples', label: 'Couples' }, { id: 'families', label: 'Families' }, { id: 'youth', label: 'Kids and teens' }],
} as const;
export type ServiceGrouping = keyof typeof SERVICE_GROUPS;

const services = (by: ServiceGrouping): FrameworkSection => ({
  id: 'services', name: 'Your services', kind: 'services', required: true,
  blocks: [
    text('Your services', 'services.heading', 'Heading above the groups', { fallback: 'Our services' }),
    ...SERVICE_GROUPS[by].map((g) => text('Your services', `services.${g.id}_heading`, `Group heading: ${g.label}`, { fallback: g.label })),
    { section: 'Your services', key: `services.${by}_groups`, label: 'Which group each service is in', kind: 'list', fallback: [], fields: [{ key: 'slug', label: 'Service page', kind: 'text' }, { key: 'group', label: 'Group', kind: 'text' }] },
  ],
});

/** Which group a service belongs in when nobody has picked one. */
export function guessServiceGroup(by: ServiceGrouping, page: { title: string; topic_kind?: string | null }): string {
  const t = page.title.toLowerCase();
  if (by === 'facing') {
    if (page.topic_kind) return page.topic_kind === 'approach' ? 'approach' : 'facing';
    return /\b(emdr|cbt|act|dbt|ifs|erp|gottman|eft|somatic|play therapy|art therapy|cognitive|dialectical|internal family|mindfulness)\b/.test(t) ? 'approach' : 'facing';
  }
  if (/\b(couples?|marriage|marital|premarital|pre-marital)\b/.test(t)) return 'couples';
  if (/\b(child|children|kids?|teens?|adolescents?|play therapy)\b/.test(t)) return 'youth';
  if (/\bfamil(y|ies)\b/.test(t) && !/internal family/.test(t)) return 'families';
  return 'individuals';
}

const chooser: FrameworkSection = {
  id: 'choose', name: 'Help choosing', kind: 'chooser', required: true,
  blocks: [
    text('Help choosing', 'chooser.heading', 'Heading'),
    text('Help choosing', 'chooser.lede', 'Intro (optional)', { fallback: '' }),
    { section: 'Help choosing', key: 'chooser.items', label: 'A need, and who fits it', kind: 'list', fields: [{ key: 'quote', label: 'The need, in a client\'s words', kind: 'text' }, { key: 'label', label: 'Who fits', kind: 'text' }, { key: 'href', label: 'Links to', kind: 'link' }] },
  ],
};

const here: FrameworkSection = {
  id: 'here', name: 'What we help with here', kind: 'here', required: true,
  blocks: [
    text('What we help with here', 'here.heading', 'Heading'),
    { section: 'What we help with here', key: 'here.items', label: 'Services people here ask for most', kind: 'list', fields: [{ key: 'slug', label: 'Service page', kind: 'text' }, { key: 'text', label: 'One line', kind: 'text' }] },
  ],
};

const office: FrameworkSection = {
  id: 'office', name: 'Finding us', kind: 'office', required: false, only: 'office',
  blocks: [
    text('Finding us', 'office.heading', 'Heading', { fallback: 'Finding our office' }),
    rich('Finding us', 'office.directions', 'Landmarks and parking', { fallback: '' }),
  ],
};
const format: FrameworkSection = {
  id: 'format', name: 'In person or online', kind: 'format', required: false, only: 'no-office',
  blocks: [
    text('In person or online', 'format.heading', 'Heading', { fallback: 'In person or online' }),
    rich('In person or online', 'format.body', 'What the drive is like, or how online sessions work', { fallback: '' }),
  ],
};

const contactTop: FrameworkSection = {
  id: 'top', name: 'The form', kind: 'top', required: true,
  blocks: [
    ...top('contact').blocks.filter((b) => b.key !== 'hero.image'),
    text('The form', 'request.format_note', 'Note under in person / online', { fallback: '' }),
  ],
};

// ---------------------------------------------------------------------------
// The frameworks

export const FRAMEWORKS: Framework[] = [
  {
    id: 'home-story', pageKind: 'home', name: 'Story', plainName: 'Story', recommendedFor: 'home',
    card: {
      what: 'The visitor is the main character: their struggle, a guide who understands (you), a simple plan, and life after.',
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
      what: 'Name the problem, show you understand what it costs them, then explain how you help.',
      when: 'Pages about a struggle: anxiety, depression, trauma, OCD. The visitor already knows their problem and searched for it.',
      weak: 'Too much focus on pain feels heavy. Keep the middle step short and kind.',
    },
    sections: [
      top('service'), facts,
      signs('struggle', 'The struggle', 'signs'),
      prose('costs-them', 'What it costs them', 'agitate', true, 'Two or three gentle sentences. Name the cost; don\'t turn up the pain.'),
      proseList('help', 'How we help'),
      faith, team('service'), proof, expect, cost('What it costs (fees)'), urgency, faq, related, request(), serviceCard,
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
      faith, team('service'), proof, expect, cost(), urgency, faq, related, request(), serviceCard,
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
      team('service'), proof, cost(), faith, faq, related, request(), serviceCard,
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
      faith, proof, urgency, faq, related, request(), serviceCard,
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
  // ---- The other page kinds (approved by Luke 12/28/2026)
  {
    id: 'about-why', pageKind: 'about', name: "Why we're here", plainName: "Why we're here", recommendedFor: 'about',
    card: {
      what: 'Starts with why your practice exists, then shows how you work, who you serve and who\'s on the team.',
      when: 'Most practices. Visitors come here to decide if they can trust you.',
      weak: 'Turning into a history lesson. Keep every part about what it means for the visitor.',
    },
    sections: [
      top('about'), facts,
      prose('why', 'Why the practice exists', 'why'),
      points('work', 'How we work', 'work'),
      prose('serve', 'Who we serve', 'serve'),
      team('about'), faith, optionalProse('history', 'Our history', 'history'), faq, request(),
    ],
  },
  {
    id: 'about-believe', pageKind: 'about', name: 'What we believe', plainName: 'What we believe',
    card: {
      what: 'Starts with the beliefs behind your work, then shows what they look like in a session.',
      when: 'Practices people choose for their faith or their approach.',
      weak: 'Making visitors who don\'t share the belief feel unwelcome. Say plainly who you see.',
    },
    sections: [
      top('about'), facts,
      prose('believe', 'What we believe', 'believe'),
      prose('session', 'How it shows up in a session', 'session'),
      prose('serve', 'Who we serve', 'serve'),
      team('about'), optionalProse('history', 'Our history', 'history'), faq, request(),
    ],
  },
  {
    id: 'services-facing', pageKind: 'services', name: "By what you're facing", plainName: "By what you're facing", recommendedFor: 'services',
    card: {
      what: 'Groups your services by struggle, like anxiety or grief, then by type of therapy.',
      when: 'Most practices. Visitors usually know what hurts before they know what kind of help they need.',
      weak: 'Long lists. Group them so a visitor finds theirs in a few seconds.',
    },
    sections: [top('services'), facts, services('facing'), prose('unsure', 'Not sure where to start', 'unsure'), points('work', 'How we work', 'work'), { ...refer, name: "When we'll point you elsewhere" }, faq, request()],
  },
  {
    id: 'services-who', pageKind: 'services', name: "By who it's for", plainName: "By who it's for",
    card: {
      what: 'Groups your services by person: individuals, couples, families, kids and teens.',
      when: 'Practices that see several kinds of clients.',
      weak: 'Services that fit more than one group. Put each one where most of its clients would look.',
    },
    sections: [top('services'), facts, services('who'), prose('unsure', 'Not sure where to start', 'unsure'), points('work', 'How we work', 'work'), { ...refer, name: "When we'll point you elsewhere" }, faq, request()],
  },
  {
    id: 'counselors-choose', pageKind: 'counselors', name: 'Help me choose', plainName: 'Help me choose', recommendedFor: 'counselors',
    card: { what: '', when: '', weak: '' },
    builtText: 'This page helps a visitor pick a counselor. Everyone on your team shows first, then help choosing. With 6 or more counselors, help choosing moves to the top, because a long list is hard to choose from.',
    sections: [top('counselors'), facts, team('counselors'), chooser, faith, costAuto, faq, request()],
  },
  {
    id: 'location-fit', pageKind: 'location', name: 'Local fit', plainName: 'Local fit', recommendedFor: 'location',
    card: { what: '', when: '', weak: '' },
    builtText: 'This page is for people in one place. It says who you help there, how they\'d meet with you, and how to find you. The words have to be about this place, not a copy of another page.',
    sections: [
      top('location'), facts,
      prose('answer', 'Who you help here', 'answer'),
      prose('local', 'Why local matters', 'local'),
      here, team('location'), office, format, expect, costAuto, faq, request(),
    ],
  },
  {
    id: 'locations-list', pageKind: 'locations', name: 'Every place we serve', plainName: 'Every place we serve', recommendedFor: 'locations',
    card: { what: '', when: '', weak: '' },
    builtText: 'This page is a short list of the places you serve. Its job is to send each visitor to the right location page.',
    sections: [
      top('locations'),
      { id: 'places', name: 'Every place we serve', kind: 'places', required: true, blocks: [text('Every place we serve', 'places.heading', 'Heading', { fallback: 'Choose your area' }), text('Every place we serve', 'places.lede', 'One line above the list (optional)', { fallback: '' })] },
      { id: 'formats', name: 'In person and online', kind: 'formats', required: false, blocks: [text('In person and online', 'formats.heading', 'Heading', { fallback: 'In person and online' }), rich('In person and online', 'formats.body', 'One line, if something needs explaining (optional)', { fallback: '' })] },
      faq, request(),
    ],
  },
  {
    id: 'fees-clear', pageKind: 'fees', name: 'Clear prices first', plainName: 'Clear prices first', recommendedFor: 'fees',
    card: { what: '', when: '', weak: '' },
    builtText: 'Visitors come here with one question: what does it cost? So your rates come first, then ways to pay less, insurance and how payment works.',
    sections: [
      top('fees'),
      { id: 'rates', name: 'Rates', kind: 'rates', required: true, blocks: [text('Rates', 'rates.heading', 'Heading', { fallback: 'Rates by counselor' }), text('Rates', 'rates.note', 'One line under the list (optional)', { fallback: '' })] },
      optionalProse('lower', 'A lower-cost option', 'lower'),
      prose('insurance', 'Insurance', 'insurance'),
      prose('paying', 'Paying for sessions', 'paying'),
      { id: 'gfe', name: 'Good Faith Estimate', kind: 'gfe', required: false, blocks: [rich('Good Faith Estimate', 'gfe.line', 'A sentence of your own after the notice (optional)', { fallback: '' })] },
      faq, request(),
    ],
  },
  {
    id: 'contact-reach', pageKind: 'contact', name: 'Easy to reach', plainName: 'Easy to reach', recommendedFor: 'contact',
    card: { what: '', when: '', weak: '' },
    builtText: 'People here have mostly decided to reach out. The form comes first, then other ways to reach you and what happens next.',
    sections: [
      contactTop,
      { id: 'ways', name: 'Other ways to reach us', kind: 'ways', required: false, blocks: [text('Other ways to reach us', 'office.heading', 'Heading', { fallback: 'Other ways to reach us' }), rich('Other ways to reach us', 'office.directions', 'When someone answers, and how soon you call back', { fallback: '' })] },
      {
        id: 'next', name: 'What happens next', kind: 'steps', required: true,
        blocks: [
          text('What happens next', 'next.heading', 'Heading'),
          { section: 'What happens next', key: 'next.steps', label: 'Steps (3 is best)', kind: 'list', fields: [{ key: 'title', label: 'Step', kind: 'text' }, { key: 'text', label: 'Text', kind: 'text' }] },
        ],
      },
      costAuto,
      { ...refer, name: "When we'll point you elsewhere" },
      { id: 'crisis', name: "If you're in crisis", kind: 'crisis', required: false, blocks: [] },
    ],
  },
];

export const FRAMEWORK_BY_ID: Record<string, Framework> = Object.fromEntries(FRAMEWORKS.map((f) => [f.id, f]));

export function frameworksFor(kind: PageKind): Framework[] {
  return FRAMEWORKS.filter((f) => f.pageKind === kind);
}

export function pageKindOf(pageType: string, slug?: string): PageKind | null {
  if (slug === 'fees') return 'fees';
  if (pageType === 'Homepage') return 'home';
  if (pageType === 'Service Hub' || pageType === 'Service Page') return 'service';
  if (pageType === 'Counselor Profile') return 'profile';
  if (pageType === 'About') return 'about';
  if (pageType === 'Services Overview') return 'services';
  if (pageType === 'Counselors Overview') return 'counselors';
  if (pageType === 'Service Area') return 'location';
  if (pageType === 'Service Areas Overview') return 'locations';
  if (pageType === 'Contact') return 'contact';
  return null; // legal pages and articles have no framework
}

/** Facts that change which sections a page has. */
export interface PageFacts {
  /** Location pages: why this place has a page (pages.location_reason). */
  reason?: string | null;
  /** How many counselors the practice has. */
  counselors?: number;
}

/**
 * A framework as this page really has it: a location page shows "Finding us"
 * or "In person or online", never both, and with 6 or more counselors "Help
 * choosing" moves above the cards.
 */
export function fitFramework(f: Framework, facts: PageFacts): Framework {
  let sections = f.sections.filter((s) => !s.only || (s.only === 'office') === (facts.reason === 'office'));
  if (f.pageKind === 'counselors' && (facts.counselors ?? 0) >= 6) {
    const choose = sections.find((s) => s.id === 'choose')!;
    sections = sections.filter((s) => s.id !== 'choose');
    sections.splice(sections.findIndex((s) => s.id === 'team'), 0, choose);
  }
  return { ...f, sections };
}

/**
 * Words from a page's original design that belong in a framework section
 * under another key (most keys already match). Used when a page is first
 * rebuilt; whatever has no clear home is set aside, never deleted.
 */
export function fromOriginal(kind: PageKind, stored: Map<string, unknown>, framework: Framework): { blocks: Map<string, unknown>; left: string[] } {
  const out = new Map(stored);
  const moved = new Set<string>(['faq', 'request']);
  const has = (k: string) => { const v = out.get(k); return typeof v === 'string' ? !!v.trim() : Array.isArray(v) ? v.length > 0 : !!v; };
  const put = (k: string, v: unknown) => { if (!has(k) && v) out.set(k, v); };
  const pool = [...((stored.get('sections') as Record<string, string>[] | undefined) ?? []), ...((stored.get('more') as Record<string, string>[] | undefined) ?? [])].filter((x) => x?.heading && x?.body);
  const take = (re: RegExp) => { const i = pool.findIndex((x) => re.test(x.heading)); return i < 0 ? null : pool.splice(i, 1)[0]; };
  const move = (prefix: string, re: RegExp | null) => { const x = re ? take(re) : pool.shift(); if (x) { put(`${prefix}.heading`, x.heading); put(`${prefix}.body`, x.body); } };
  const bullets = (prefix: string, re: RegExp) => {
    const i = pool.findIndex((x) => re.test(x.heading) && /^\s*[-*] /m.test(x.body));
    if (i < 0) return;
    const x = pool.splice(i, 1)[0];
    put(`${prefix}.heading`, x.heading);
    put(`${prefix}.items`, x.body.split(/\n(?=\s*[-*] )/).map((l) => l.replace(/^\s*[-*] /, '').replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).map((l) => {
      const m = l.match(/^\*\*(.+?)\*\*\s*(.*)$/);
      return m ? { title: m[1], text: m[2] } : { text: l };
    }));
  };
  if (kind === 'services' || kind === 'contact') { moved.add('note'); put('elsewhere.heading', stored.get('note.heading')); put('elsewhere.body', stored.get('note.body')); }
  if (kind === 'about') {
    bullets('work', /count on|how we work|common|promise/i);
    move('history', /histor|years|began|started|story/i);
    move('serve', /who we (serve|help|see)/i);
    move('why', null);
  }
  if (kind === 'services') { move('unsure', /not sure|don't know|which one|where to start/i); bullets('work', /common|count on|how we work|every service/i); }
  if (kind === 'location') {
    moved.add('links');
    put('here.heading', stored.get('links.heading'));
    put('here.items', ((stored.get('links.items') as Record<string, string>[] | undefined) ?? []).filter((x) => /^\//.test(x.href ?? '')).map((x) => ({ slug: x.href.replace(/^\/|\/$/g, ''), text: x.text ?? '' })));
    move('format', /in person|online/i);
    move('local', null);
  }
  if (kind === 'fees') {
    move('lower', /lower|afford|less|sliding|hardship/i);
    move('insurance', /insurance|network|superbill/i);
    move('paying', /pay|cancel/i);
  }
  // The old service card lists are now filled in from the service pages.
  if (kind === 'services') { moved.add('links'); moved.add('links2'); }
  // On Contact, phone and email fill in, so a typed copy of them is dropped.
  if (kind === 'contact' && /@|\d{3}[)\s.-]+\d{3}/.test(String(out.get('office.directions') ?? ''))) out.set('office.directions', '');
  const prefixes = new Set(framework.sections.flatMap((s) => s.blocks.map((b) => b.key.split('.')[0])));
  const left = pool.map((x) => x.heading);
  for (const [k, v] of stored) {
    const p = k.split('.')[0];
    if (k.endsWith('.heading') && typeof v === 'string' && v.trim() && !prefixes.has(p) && !moved.has(p)) left.push(v);
  }
  return { blocks: out, left };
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
