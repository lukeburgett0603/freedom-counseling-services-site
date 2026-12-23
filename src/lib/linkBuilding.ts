// Shared vocabulary for the link building tracker (admin/links.astro).
// See 0077_link_building.sql: these lists must match its CHECK
// constraints.
//
// LINK_SUGGESTIONS is the reviewed starting list every counseling
// practice can work through (the same list the instant audit shows).
// Rules for adding to it: a real, legitimate source a counselor can get
// listed on; never a paid link scheme or link network; say plainly what
// it costs.

export const LINK_CATEGORIES = [
  { value: 'chamber', label: 'Chamber / business group' },
  { value: 'directory', label: 'Therapist directory' },
  { value: 'association', label: 'Professional association' },
  { value: 'community', label: 'Community organization' },
  { value: 'media', label: 'Local news / media' },
  { value: 'education', label: 'School / alumni' },
  { value: 'event', label: 'Talk or workshop' },
  { value: 'other', label: 'Other' },
] as const;

export const LINK_STATUSES = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'Working on it' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'live', label: 'Live' },
  { value: 'skipped', label: 'Skipped' },
] as const;

export const OWNER_PARTIES = [
  { value: 'practice', label: 'You' },
  { value: 'agency', label: 'Your marketing team' },
] as const;

// One step of a how-to: a single action that starts with a verb. A step done
// on another site gets a button to the exact page (or a search filled in with
// the practice's city/state); `copyEmail` puts the card's ready email on it.
// Wording approved by Luke 12/23/2026: platform-ux/copy/links-how-to.md.
export interface LinkStep {
  text: string; // may contain {city} / {state}
  link?: { label: string; url: string }; // url: https://..., search:..., news:..., or /admin/...
  copyEmail?: boolean;
}

export interface LinkSuggestion {
  key: string;
  name: string; // may contain {city} / {state}
  category: (typeof LINK_CATEGORIES)[number]['value'];
  cost: string;
  time: string;
  why: string;
  steps: LinkStep[];
  // {practice} {website} {city} {state} {owner} {phone} are filled in; other
  // {braces} (a reporter's name, a date) are left for the practice to fill.
  email?: { subject: string; body: string };
  doneWhen: string;
  never?: string;
}

const PASTE = { text: 'Paste the page\'s address under "Page where your link appears."' };

export const LINK_SUGGESTIONS: LinkSuggestion[] = [
  {
    key: 'nami',
    name: 'NAMI {city} resource list',
    category: 'community',
    cost: 'Free',
    time: 'about 20 minutes',
    why: "NAMI is the country's largest mental health organization, and local groups keep lists of counselors for families who call them. A link from them tells Google you're a real local practice, and people looking for help find you there.",
    steps: [
      { text: 'Find your local NAMI group.', link: { label: 'Find your local NAMI', url: 'https://www.nami.org/find-your-local-nami/' } },
      { text: 'On their website, find their email or contact page.' },
      { text: 'Email them and ask to be added to their provider or resource list.', copyEmail: true },
      { text: 'When they add you, open their list, copy the page\'s address, and paste it under "Page where your link appears."' },
    ],
    email: {
      subject: 'Adding {practice} to your resource list',
      body: "Hi,\n\nI'm {owner} with {practice} in {city}. We'd be glad to be included on your local provider or resource list so families who contact you know about one more option nearby. Our website is {website}.\n\nIf it helps, I'm also happy to give a free talk for one of your family or community programs.\n\nThank you for the work you do,\n{owner}",
    },
    doneWhen: '{practice} shows on their list with a link to your website.',
  },
  {
    key: 'chamber',
    name: '{city} Chamber of Commerce member directory',
    category: 'chamber',
    cost: 'Annual dues (amount varies)',
    time: 'about 30 minutes to apply',
    why: "Chamber directories are trusted local sites, and Google treats a link from one as proof you're a real local business. Members also get invited to events where you meet doctors, lawyers and employers who refer.",
    steps: [
      { text: 'Find your local chamber.', link: { label: 'Search for the {city} chamber', url: 'search:{city} {state} chamber of commerce' } },
      { text: 'On their site, open the membership page and check the yearly dues before you join.' },
      { text: 'Join, and fill in your directory listing with the same practice name, address and phone as your website.' },
      { text: 'Add your website address to the listing. If the form has no spot for it, email the chamber and ask them to add it.', copyEmail: true },
      PASTE,
    ],
    email: {
      subject: 'Website link on our member listing',
      body: 'Hi,\n\n{practice} just joined the chamber. Could you add our website, {website}, to our listing in the member directory?\n\nThank you,\n{owner}',
    },
    doneWhen: 'Your listing in their directory shows your website as a clickable link.',
  },
  {
    key: 'psychology-today',
    name: 'Psychology Today profile',
    category: 'directory',
    cost: '$29.95 a month',
    time: 'about 45 minutes',
    why: 'Many people look for a counselor on Psychology Today first, and Google trusts the site. When your profile and website say the same thing, you look like the right fit wherever someone finds you.',
    steps: [
      { text: "If you don't have a profile yet, sign up.", link: { label: 'Join Psychology Today', url: 'https://join.psychologytoday.com/us/signup' } },
      { text: 'If you already have one, sign in.', link: { label: 'Sign in to Psychology Today', url: 'https://member.psychologytoday.com/us/login' } },
      { text: 'Use the exact practice name, address and phone number from your website.' },
      { text: 'Add your website link, your specialties and the same headshot you use on your website.' },
      { text: 'Open the Psychology Today tab next to Links and follow its five steps to match your profile to your website.' },
      PASTE,
    ],
    doneWhen: 'Your profile is live and shows a "Website" link to your site.',
  },
  {
    key: 'state-association',
    name: '{state} counseling or psychology association directory',
    category: 'association',
    cost: 'Usually part of membership',
    time: 'about 15 minutes',
    why: "Your state association's \"find a counselor\" directory is a trusted site in your field. A link from it shows Google you're a licensed professional, and some people search it directly.",
    steps: [
      { text: 'Counselors: find your state branch on ACA\'s list.', link: { label: "ACA's list of state branches", url: 'https://www.counseling.org/about/divisions-regions-branches' } },
      { text: 'Psychologists or others: find your state association.', link: { label: 'Search for your {state} association', url: 'search:{state} psychological association find a psychologist' } },
      { text: "Sign in to your member profile. If you aren't a member, check the dues first; only join if you'd use the membership anyway." },
      { text: 'Add your practice website and check that your name, address and phone match your website.' },
      PASTE,
    ],
    doneWhen: 'Your listing in their directory links to your website.',
  },
  {
    key: 'goodtherapy',
    name: 'GoodTherapy profile',
    category: 'directory',
    cost: 'Monthly fee',
    time: 'about 30 minutes',
    why: "GoodTherapy is a well-known therapist directory, and its profiles link to your website. It's one more place people compare counselors before they reach out.",
    steps: [
      { text: 'Sign up. Check the monthly price on the page before you finish.', link: { label: 'Join GoodTherapy', url: 'https://www.goodtherapy.org/member-register/account?selected_plan=pr&selected_billing=m' } },
      { text: 'Create your profile with the same practice name, address and phone as your website.' },
      { text: 'Add your website link and your specialties.' },
      PASTE,
    ],
    doneWhen: 'Your profile is live and links to your website.',
  },
  {
    key: 'therapyden',
    name: 'TherapyDen profile',
    category: 'directory',
    cost: 'Free',
    time: 'about 30 minutes',
    why: "TherapyDen is a free directory, so it's an easy link and one more place people can find you. Profiles link straight to your website.",
    steps: [
      { text: 'Create your free profile.', link: { label: 'Join TherapyDen', url: 'https://www.therapyden.com/signup' } },
      { text: 'Use the same practice name, address and phone as your website.' },
      { text: 'Add your website link and your specialties.' },
      PASTE,
    ],
    doneWhen: 'Your profile is live and links to your website.',
  },
  {
    key: 'open-path',
    name: 'Open Path Collective',
    category: 'directory',
    cost: 'One-time membership fee',
    time: 'about 30 minutes · only if you offer reduced-fee sessions',
    why: "Open Path lists counselors who see some clients at a reduced rate. If you already do that, it's a trusted link and it brings people who are looking for an affordable option.",
    steps: [
      { text: 'Decide first: only join if you\'re willing to see some clients at Open Path\'s reduced rate. If not, choose "Skipped" as the status.' },
      { text: "Read what's expected of clinicians.", link: { label: 'What Open Path asks of therapists', url: 'https://openpathcollective.org/join-open-path/' } },
      { text: 'Sign up as a clinician.', link: { label: 'Sign up with Open Path', url: 'https://openpathcollective.org/therapist-sign-up/' } },
      { text: 'Add your website to your clinician profile.' },
      PASTE,
    ],
    doneWhen: 'Your Open Path profile is live and links to your website.',
  },
  {
    key: 'alumni',
    name: 'Graduate program alumni directory',
    category: 'education',
    cost: 'Free',
    time: 'about 15 minutes',
    why: "Universities are among the most trusted sites there are. A link from your program's alumni directory or \"where are they now\" page is a strong signal, and it's often free.",
    steps: [
      { text: "Find your program's alumni page (add your university's name to the search).", link: { label: 'Search for your alumni directory', url: 'search:counseling program alumni directory' } },
      { text: 'Sign in or create your alumni profile.' },
      { text: 'Add your practice name and website.' },
      { text: "If there's no directory, email your program and ask whether they share alumni news or a list of alumni in practice.", copyEmail: true },
      PASTE,
    ],
    email: {
      subject: 'Alumni update: {practice}',
      body: "Hi,\n\nI'm a graduate of your program and now run {practice} in {city}. If you share alumni news or keep a list of alumni in practice, I'd be glad to be included. Our website is {website}.\n\nThank you,\n{owner}",
    },
    doneWhen: 'Your profile or the alumni page links to your website.',
  },
  {
    key: 'local-news',
    name: 'Local news "ask an expert"',
    category: 'media',
    cost: 'Free',
    time: 'about 20 minutes to start, then when a reporter asks',
    why: 'A local news site is one of the strongest links a practice can get, and being quoted builds trust with people who read it. Reporters often need a counselor to explain stress, grief or relationships, especially around the holidays and back to school.',
    steps: [
      { text: 'Find who covers health or community news near you.', link: { label: 'Search {city} news on mental health', url: 'news:{city} mental health' } },
      { text: "Note the reporter's name and email from a recent story (most sites list it at the end of the article or on a staff page)." },
      { text: 'Email them to offer yourself as a local counselor they can call.', copyEmail: true },
      { text: 'Optional: sign up for a free service where reporters post questions and experts answer.', link: { label: 'Open Featured', url: 'https://featured.com/' } },
      { text: 'When a story quotes you, ask them to link to your website, then paste the story\'s address under "Page where your link appears."' },
    ],
    email: {
      subject: 'A local counselor for stories on stress, grief or relationships',
      body: "Hi {reporter's name},\n\nI read your story on {topic}. I'm {owner}, a licensed counselor with {practice} in {city}. If you're working on a story about stress, grief, relationships or mental health and need someone local to explain it in plain words, I'm glad to help, usually on short notice.\n\n{owner}\n{phone} · {website}",
    },
    doneWhen: 'A story quotes you and links to your website.',
    never: 'Talk about a client, even without a name.',
  },
  {
    key: 'talks',
    name: 'Workshops and talks you give',
    category: 'event',
    cost: 'Free',
    time: 'about 10 minutes per talk',
    why: 'When a church, school, library or employer posts your talk on their website, that\'s a local link from a trusted place, and the people who hear you get to know you first.',
    steps: [
      { text: 'Plan the talk in Talks.', link: { label: 'Open Talks', url: '/admin/talks/' } },
      { text: 'When a host confirms, ask them to link to your website on the event page.', copyEmail: true },
      { text: 'After it\'s posted, paste the event page\'s address under "Page where your link appears."' },
    ],
    email: {
      subject: 'Link for the event page',
      body: "Hi {host's name},\n\nThank you again for having me on {date}. When you post the event, could you include a link to our website, {website}, so people know where to find us afterward?\n\n{owner}",
    },
    doneWhen: 'The event page links to your website.',
  },
];

export interface PracticeFacts {
  city: string | null;
  state: string | null;
  practice: string;
  website: string;
  owner: string;
  phone: string | null;
}

/** Fill the practice's own details into a how-to's text or email. */
export function fillFacts(text: string, f: PracticeFacts): string {
  return fillPlace(text, f.city, f.state)
    .replace(/\{practice\}/g, f.practice)
    .replace(/\{website\}/g, f.website)
    .replace(/\{owner\}/g, f.owner)
    .replace(/\{phone\}/g, f.phone || '');
}

/** A step's button address: an exact page, or a Google / Google News search. */
export function stepUrl(url: string, f: PracticeFacts, base = ''): string {
  const filled = fillFacts(url, f);
  if (filled.startsWith('search:')) return 'https://www.google.com/search?q=' + encodeURIComponent(filled.slice(7).trim());
  if (filled.startsWith('news:')) return 'https://news.google.com/search?q=' + encodeURIComponent(filled.slice(5).trim());
  if (filled.startsWith('/')) return base.replace(/\/$/, '') + filled;
  return filled;
}

export const LINK_RULES = [
  'Never pay for links or join "link networks." Google\'s spam policies forbid them, and they can hurt your rankings.',
  'Use the exact same practice name, address, and phone number everywhere you\'re listed.',
  'A few links from real, local, trusted sites beat dozens from anywhere else.',
  'Links from automated "SEO" sites show up on almost every website. Google ignores them, and so can you.',
];

export function fillPlace(text: string, city: string | null, state: string | null): string {
  return text.replace(/\{city\}/g, city || 'your city').replace(/\{state\}/g, state || 'your state');
}

const CATEGORY_LABELS = new Map<string, string>(LINK_CATEGORIES.map((c) => [c.value, c.label]));
const STATUS_LABELS = new Map<string, string>(LINK_STATUSES.map((s) => [s.value, s.label]));
const OWNER_LABELS = new Map<string, string>(OWNER_PARTIES.map((o) => [o.value, o.label]));
export const linkCategoryLabel = (v: string) => CATEGORY_LABELS.get(v) ?? v;
export const linkStatusLabel = (v: string) => STATUS_LABELS.get(v) ?? v;
export const ownerLabel = (v: string) => OWNER_LABELS.get(v) ?? v;

export type LinkOpportunity = {
  id: string;
  created_at: string;
  name: string;
  category: string;
  website: string | null;
  suggestion_key: string | null;
  status: string;
  owner_party: string;
  next_step_date: string | null;
  cost_note: string | null;
  live_url: string | null;
  live_on: string | null;
  started_on?: string | null; // 0109
  submitted_on?: string | null; // 0109
  notes: string | null;
};
