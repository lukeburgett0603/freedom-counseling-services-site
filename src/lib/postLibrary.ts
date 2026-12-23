// Google profile post library (half-done steps, piece 2). Two ready posts a
// month: a seasonal post (same topic for every practice) and a practice post
// picked from the practice's own details, rotating. Wording approved by Luke
// 2026-12-21: Counselor Marking Co./half-done-steps/copy/02-post-library.md.
// Shown on the Google profile page (#posts), which the monthly "Post an
// update" step links to. Nothing is posted from the platform: they copy it.
//
// Rules built into every draft: no clients, no promised results, no
// testimonials, no phone number in the text (Google may reject the post).

export type PostButton = 'Learn more' | 'Book';

export type PostFacts = {
  practice: string;
  city: string;
  state: string;
  services: { title: string; slug: string; description: string | null }[];
  counselors: {
    name: string;
    credentials: string | null;
    slug: string;
    specialties: { label: string; page_slug: string | null }[];
    modalities: string[];
    availability: 'accepting' | 'almost_full' | 'not_accepting' | null;
    telehealth: boolean;
  }[];
  rateRange: string | null;
  articles: { title: string; slug: string; description: string | null; author: string | null; published: string }[];
  /** Slugs of pages that exist (contact, fees). */
  contactSlug: string | null;
  feesSlug: string | null;
  /** YYYY-MM-DD */
  today: string;
};

export type Post = {
  key: string;
  kind: 'seasonal' | 'practice';
  title: string;
  body: string;
  button: PostButton;
  /** Site path the button links to ('' = homepage). */
  link: string;
  linkLabel: string;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function firstName(name: string): string {
  return name.split(',')[0].trim().split(/\s+/)[0] ?? name;
}
function fullName(name: string): string {
  return name.split(',')[0].trim();
}
// Mid-sentence: lowercase, except acronyms (EMDR, OCD, ACT) and proper words.
const PROPER = new Set(['christian', 'biblical', 'catholic', 'god', 'spanish']);
export function mid(label: string): string {
  return label
    .split(' ')
    .map((w) => (/^[A-Z0-9&+()]{2,}[s']?$/.test(w) || /[A-Z].*[A-Z]/.test(w) || PROPER.has(w.toLowerCase().replace(/[^a-z]/g, '')) ? w : w.toLowerCase()))
    .join(' ');
}
export function listOf(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;
}
function hasOpenings(c: PostFacts['counselors'][number]): boolean {
  return c.availability === 'accepting' || c.availability === 'almost_full';
}
function online(f: PostFacts): boolean {
  return f.counselors.some((c) => c.telehealth);
}
/** The practice's most common specialties across counselors, else its services. */
function topSpecialties(f: PostFacts, n = 3): string {
  const counts = new Map<string, number>();
  for (const c of f.counselors) for (const s of c.specialties) counts.set(s.label, (counts.get(s.label) ?? 0) + 1);
  const plain = (label: string) => label.replace(/\s+(Counseling|Therapy|Treatment)$/i, '');
  const faith = /christian|faith|biblical|pastor|ministry|spiritual/i;
  let top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([s]) => s).filter((s) => !faith.test(s));
  if (!top.length) top = f.services.map((s) => s.title).filter((s) => !faith.test(s));
  return listOf(top.slice(0, n).map((s) => mid(plain(s)))) || 'counseling';
}
function serviceMatching(f: PostFacts, re: RegExp) {
  return f.services.find((s) => re.test(s.title) || re.test(s.slug));
}
function linkTo(f: PostFacts, re: RegExp | null): { link: string; linkLabel: string } {
  const s = re ? serviceMatching(f, re) : undefined;
  return s ? { link: s.slug, linkLabel: s.title } : { link: '', linkLabel: 'Your homepage' };
}
const RE = {
  couples: /couple|marri/i,
  depression: /depress/i,
  anxiety: /anxiety|stress/i,
  kids: /child|teen|adolescen|\bkids?\b/i,
  family: /famil/i,
  grief: /grief|bereave/i,
  men: /\bmen\b|men's|\bboys and men\b|fathers?\b/i,
};
function offers(f: PostFacts, re: RegExp): boolean {
  return f.services.some((s) => re.test(s.title) || re.test(s.slug)) || f.counselors.some((c) => c.specialties.some((s) => re.test(s.label)));
}
const STATES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'the District of Columbia',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine',
  MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon',
  PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};
export function stateName(state: string): string {
  return STATES[state.trim().toUpperCase()] ?? state;
}
const P = (paragraphs: (string | null | undefined | false)[]) => paragraphs.filter(Boolean).join('\n\n');

// ---------------------------------------------------------------------------
// Seasonal posts (one per month)
// ---------------------------------------------------------------------------

function seasonal(month: number, f: PostFacts): Post | null {
  const p = f.practice;
  const city = f.city;
  const and = online(f) ? ' and online' : '';
  const top = topSpecialties(f);
  const post = (key: string, title: string, body: string, re: RegExp | null): Post => ({ key: `season-${month + 1}-${key}`, kind: 'seasonal', title, body, button: 'Learn more', ...linkTo(f, re) });
  switch (month) {
    case 0:
      return post('new-year', 'A new year, no resolution needed', P([
        "A new year can bring pressure to fix everything at once. You don't need a resolution to start counseling, and you don't need to have the words ready. Many people start with \"I just haven't felt like myself.\"",
        `At ${p}, we help people in ${city} with ${top}. The first step is a short conversation about what's going on and whether we're the right fit.`,
        "If this is the year you want to talk to someone, we're here.",
      ]), null);
    case 1:
      if (offers(f, RE.couples)) {
        return post('couples', 'Relationships', P([
          "February puts a spotlight on relationships, and for many couples it's a reminder of what's been hard lately: the same argument on repeat, feeling more like roommates, or trust that's been shaken.",
          "Couples counseling is a place to slow those conversations down with someone who isn't on either side. You don't have to wait for a crisis to start.",
          `${p} sees couples in ${city}${and}. Learn how couples counseling works with us.`,
        ]), RE.couples);
      }
      return post('loneliness', 'Loneliness in February', P([
        "February can feel lonely, whether you're single, far from family, or in a relationship that feels distant. Loneliness isn't a flaw. It's a signal that something you need is missing.",
        `Talking it through with a counselor can help you understand what's behind it and what to do next. ${p} sees people in ${city} with ${top}.`,
      ]), null);
    case 2:
      return post('winter', 'When winter lingers', P([
        "Late winter is when a lot of people notice they've been running on empty: low energy, poor sleep, less interest in things they usually enjoy. It can be easy to wait for spring to fix it.",
        `If it's lasted more than a couple of weeks, it's worth talking to someone. ${p} helps people in ${city} with depression, anxiety and the slow drift of feeling stuck.`,
      ]), RE.depression);
    case 3:
      return post('stress', 'Stress Awareness Month', P([
        'April is Stress Awareness Month. Stress shows up in the body before we name it: tight shoulders, a short temper, a mind that won\'t switch off at night.',
        'One small thing to try this week: pick one part of your day with no phone and no task. Five minutes is enough to start.',
        `If stress has started running your days, ${p} in ${city} can help you sort out what's driving it.`,
      ]), RE.anxiety);
    case 4:
      return post('mh-month', 'Mental Health Awareness Month', P([
        'May is Mental Health Awareness Month. A reminder that taking care of your mental health is ordinary, not a last resort.',
        "You don't need a diagnosis or a crisis to see a counselor. Many people come in because something has felt off for a while and they want a place to think it through.",
        `${p} sees people in ${city} with ${top}.${f.rateRange ? ` Our fees are on our website, ${f.rateRange} per session.` : ''}`,
      ]), null);
    case 5:
      // Only for practices that list work with men (Luke, 2026-12-21).
      if (!offers(f, RE.men)) return null;
      return post('mens-health', "Men's Health Month", P([
        "June is Men's Health Month. Many men were taught to handle things on their own, so stress, anger or low mood can go unspoken for years.",
        "Counseling isn't about lying on a couch and talking about your childhood. It's practical: what's going on, what's getting in the way, and what to do about it.",
        `${p} works with men in ${city}. Reaching out is a strong move, not a weak one.`,
      ]), RE.men);
    case 6:
      if (offers(f, RE.kids) || offers(f, RE.family)) {
        return post('summer-family', 'Summer and family routines', P([
          'Summer changes the rhythm of a home. Less structure, more time together, and sometimes more friction than anyone expected.',
          'If your child or teen is struggling with worry, mood or behavior, summer can be a good time to start counseling, before the school year adds more pressure.',
          `${p} sees children, teens and families in ${city}.`,
        ]), offers(f, RE.kids) ? RE.kids : RE.family);
      }
      return post('summer-rest', 'Summer slowdown, rest and burnout', P([
        "Summer is supposed to be a break, but for many people it's just a different kind of busy. If a vacation didn't leave you rested, that's worth noticing.",
        'Signs you might be heading for burnout: dreading things you used to enjoy, snapping at people you love, and feeling tired even after rest.',
        `${p} helps people in ${city} with ${top}.`,
      ]), null);
    case 7:
      if (offers(f, RE.kids)) {
        return post('back-to-school', 'Back to school', P([
          'Back to school is exciting for some kids and hard for others. Stomachaches on Sunday night, trouble sleeping, or big feelings at drop-off can all be signs of anxiety.',
          'One thing that helps: ask "What part of tomorrow are you thinking about?" instead of "Are you nervous?"',
          `If the worry doesn't settle after the first few weeks, ${p} in ${city} can help.`,
        ]), RE.kids);
      }
      return post('back-to-routine', 'Back to routine', P([
        'The end of summer brings everyone back to routine: earlier mornings, fuller calendars, and the stress that comes with it.',
        'One thing that helps: pick one evening a week to keep free, and protect it like an appointment.',
        `If the new season feels heavier than it should, ${p} in ${city} can help.`,
      ]), RE.anxiety);
    case 8:
      return post('suicide-prevention', 'Suicide Prevention Awareness Month', P([
        'September is Suicide Prevention Awareness Month. If you or someone you love is in crisis, call or text 988 to reach the 988 Suicide & Crisis Lifeline, any time, day or night.',
        `If things are heavy but not a crisis, counseling is a place to talk about it before it gets harder. ${p} sees people in ${city}.`,
        'Checking on a friend matters. A simple "How are you really doing?" can open a door.',
      ]), null);
    case 9:
      return post('busy-season', 'The busy season', P([
        "Fall gets busy fast: school, work deadlines, and the holidays already on the horizon. It's easy to keep pushing until you run out.",
        'Signs you might be heading for burnout: dreading things you used to enjoy, snapping at people you love, and feeling tired even after rest.',
        `${p} helps people in ${city} untangle stress and burnout before it takes over.`,
      ]), null);
    case 10:
      return post('holiday-grief', 'Grief at the holidays', P([
        "For anyone grieving, the holidays can make the loss feel new again. An empty chair at the table, traditions that don't feel the same, or the pressure to be cheerful.",
        "There's no right way to do the holidays while grieving. It's okay to keep some traditions, change others, and leave early.",
        offers(f, RE.grief) ? `If you'd like support this season, ${p} in ${city} offers grief counseling.` : `If you'd like support this season, ${p} in ${city} is here.`,
      ]), RE.grief);
    default:
      return post('holiday-stress', 'Holiday stress and family', P([
        "December can bring joy and a lot of strain: family expectations, money worries, and old patterns that show up as soon as everyone's in one room.",
        "One thing that helps: decide ahead of time what you'll say yes to, and what you won't.",
        `If the season is stirring up more than you expected, ${p} in ${city} is here. Starting in January is fine too. Many people reach out now to get on the schedule.`,
      ]), null);
  }
}

// ---------------------------------------------------------------------------
// Practice posts (rotating)
// ---------------------------------------------------------------------------

const ORDER = ['openings', 'counselor', 'service', 'article', 'first-session', 'fees', 'telehealth'] as const;
type PracticeKind = (typeof ORDER)[number];

function practicePost(kind: PracticeKind, turn: number, f: PostFacts): Post | null {
  const p = f.practice;
  const city = f.city;
  const and = online(f) ? ' and online' : '';
  const contact = f.contactSlug !== null ? { link: f.contactSlug, linkLabel: 'Your contact page' } : { link: '', linkLabel: 'Your homepage' };
  // Counselors with openings first, then everyone else, by name.
  const team = [...f.counselors].sort((a, b) => Number(hasOpenings(b)) - Number(hasOpenings(a)) || a.name.localeCompare(b.name));
  switch (kind) {
    case 'openings': {
      const open = team.filter(hasOpenings).slice(0, 2);
      if (!open.length) return null;
      const lines = open.map((c) => {
        const focus = c.specialties.slice(0, 2).map((s) => mid(s.label));
        return focus.length ? `${firstName(c.name)} focuses on ${listOf(focus)}.` : `${firstName(c.name)} has openings for new clients.`;
      });
      return {
        key: 'practice-openings', kind: 'practice', title: 'We have openings', button: 'Book', ...contact,
        body: P([`${p} has openings for new clients in ${city}${and}.`, lines.join(' '), 'Starting is simple: reach out through our website and our office will help you find the right counselor and a time that works.']),
      };
    }
    case 'counselor': {
      if (!team.length) return null;
      const c = team[turn % team.length];
      const first = firstName(c.name);
      const focus = c.specialties.slice(0, 3).map((s) => mid(s.label));
      const trained = c.modalities[0] ? ` ${first} is trained in ${c.modalities[0]}.` : '';
      return {
        key: `practice-counselor-${c.slug}`, kind: 'practice', title: `Meet ${fullName(c.name)}`, button: 'Learn more', link: c.slug, linkLabel: `${fullName(c.name)}'s page`,
        body: P([
          `Meet ${fullName(c.name)}${c.credentials ? `, ${c.credentials}` : ''}. ${focus.length ? `${first} focuses on ${listOf(focus)}.${trained}` : `${first} is part of our team at ${p}.`}`,
          hasOpenings(c) ? `${first} has openings for new clients.` : `${first} has a waitlist right now.`,
        ]),
      };
    }
    case 'service': {
      if (!f.services.length) return null;
      const s = f.services[turn % f.services.length];
      const who = f.counselors.filter((c) => c.specialties.some((x) => x.page_slug === s.slug)).map((c) => firstName(c.name));
      const lead = who.length ? `${listOf(who)} ${who.length === 1 ? 'sees' : 'see'} clients for ${mid(s.title)} in ${city}${and}.` : `We see clients for ${mid(s.title)} in ${city}${and}.`;
      return {
        key: `practice-service-${s.slug}`, kind: 'practice', title: `${s.title} at ${p}`, button: 'Learn more', link: s.slug, linkLabel: s.title,
        body: P([`${s.title} at ${p}.`, s.description?.replace(/\{rate_range\}/g, f.rateRange ?? 'listed on our website'), `${lead} Learn more about how it works with us.`]),
      };
    }
    case 'article': {
      const since = new Date(`${f.today}T00:00:00Z`);
      since.setUTCDate(since.getUTCDate() - 60);
      const cutoff = since.toISOString().slice(0, 10);
      const a = f.articles.filter((x) => x.published >= cutoff).sort((x, y) => y.published.localeCompare(x.published))[0];
      if (!a) return null;
      return {
        key: `practice-article-${a.slug}`, kind: 'practice', title: `New article: ${a.title}`, button: 'Learn more', link: a.slug, linkLabel: a.title,
        body: P([`New on our blog: "${a.title}."`, a.description?.replace(/\{rate_range\}/g, f.rateRange ?? 'listed on our website'), a.author ? `Written by ${firstName(a.author)} at ${p}.` : null]),
      };
    }
    case 'first-session':
      return {
        key: 'practice-first-session', kind: 'practice', title: 'What a first session is like', button: 'Learn more', ...contact,
        body: P([
          'Wondering what happens in a first counseling session? Mostly, you talk and we listen. Your counselor will ask what brought you in, what you\'d like to be different, and a little about your life.',
          "You don't need to prepare, and you can share at your own pace.",
          `${p} sees people in ${city}${and}.`,
        ]),
      };
    case 'fees':
      if (!f.rateRange) return null;
      return {
        key: 'practice-fees', kind: 'practice', title: 'Fees and how to start', button: 'Learn more',
        ...(f.feesSlug !== null ? { link: f.feesSlug, linkLabel: 'Your fees page' } : contact),
        body: P([`Our session fees are ${f.rateRange}, and they're listed on our website, so there are no surprises.`, 'To get started, reach out through our website. Our office will help you find the right counselor and the first available time.']),
      };
    case 'telehealth':
      if (!online(f) || !f.state) return null;
      return {
        key: 'practice-telehealth', kind: 'practice', title: 'Counseling from home', button: 'Learn more', link: '', linkLabel: 'Your homepage',
        body: P([`Counseling from home: ${p} offers secure video sessions for people anywhere in ${stateName(f.state)}.`, 'Online sessions work well for busy schedules, long drives, or days when getting out the door is hard.']),
      };
  }
}

/** The practice post for a rotation slot: the next kind that applies, from `slot` on. */
function practiceAt(slot: number, f: PostFacts, skip: Set<string> = new Set()): Post | null {
  const kinds = ORDER.filter((k) => practicePost(k, 0, f));
  for (let i = 0; i < kinds.length; i++) {
    const post = practicePost(kinds[(slot + i) % kinds.length], Math.floor(slot / kinds.length), f);
    if (post && !skip.has(post.key)) return post;
  }
  return null;
}

/** A month's two posts (0 = January), seasonal first. Year-aware so the rotation keeps moving. */
export function postsForMonth(year: number, month: number, f: PostFacts): Post[] {
  const slot = year * 12 + month;
  const posts: Post[] = [];
  const s = seasonal(month, f);
  const first = practiceAt(slot, f);
  if (s) posts.push(s);
  if (first) posts.push(first);
  // A month with no seasonal post (June without men's work) gets the next practice post instead.
  if (!s) {
    const extra = practiceAt(slot + 1, f, new Set(first ? [first.key] : []));
    if (extra) posts.push(extra);
  }
  return posts;
}

/** This month and the next 11. */
export function postsForYear(f: PostFacts): { label: string; year: number; month: number; posts: Post[] }[] {
  const [y, m] = f.today.split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const month = (m - 1 + i) % 12;
    const year = y + Math.floor((m - 1 + i) / 12);
    return { label: `${MONTHS[month]} ${year}`, year, month, posts: postsForMonth(year, month, f) };
  });
}

// Each rule says why (platform-ux rules: the platform teaches marketing).
export const POST_RULES = [
  'Never mention a client or anything that could identify one. Privacy comes first, even in a kind story.',
  'No promises about results, and no testimonials. Counseling ethics codes rule out both.',
  'Don\'t put a phone number in the text. Google may reject the post. Use the "Call now" button instead.',
  "Add a real photo: your office, your building, or a counselor's headshot. A real place and face feel safer than a stock photo. Never a photo of a client.",
];
