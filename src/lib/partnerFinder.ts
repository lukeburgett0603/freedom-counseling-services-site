// Partner finder: who to look for, how to find them nearby, and what to look
// for, picked by the practice's own services (half-done steps, piece 1,
// wording approved by Luke 2026-12-21:
// Counselor Marking Co./half-done-steps/copy/01-partner-finder.md).
// Opened from Referral partners (?find=1) and from the two partner steps.
// Nothing here is sent anywhere: searches open Google in a new tab.

export type FinderType = {
  key: string;
  label: string;
  /** For the button: "Add {one} to my partners". */
  one: string;
  /** The Referral partners type it's saved as (PARTNER_CATEGORIES). */
  category: string;
  why: string;
  lookFor: string;
  /** Searches, with {city} and {state} filled in. */
  searches: { q: string; where: 'maps' | 'google' }[];
  faithOnly?: boolean;
};

export const FINDER_TYPES: FinderType[] = [
  {
    key: 'family_doctor',
    label: 'Family doctors',
    one: 'a family doctor',
    category: 'physician',
    why: 'Most people mention stress, sleep or worry to their doctor before anyone else.',
    lookFor: 'Independent practices near you. Ask the front desk who handles counseling referrals.',
    searches: [{ q: 'family doctor near {city}, {state}', where: 'maps' }, { q: 'primary care {city}', where: 'maps' }],
  },
  {
    key: 'pediatrician',
    label: 'Pediatricians',
    one: 'a pediatrician',
    category: 'pediatrician',
    why: "Parents ask their child's doctor first when something seems off. A doctor who knows your name can hand them a number instead of a list.",
    lookFor: 'A practice with its own office (not a hospital department). Call the front desk and ask who handles referrals to counseling. That person is your contact, often the office manager or a nurse.',
    searches: [{ q: 'pediatrician near {city}, {state}', where: 'maps' }, { q: 'pediatric practice {city}', where: 'maps' }],
  },
  {
    key: 'psychiatrist',
    label: 'Psychiatrists',
    one: 'a psychiatrist',
    category: 'mental_health',
    why: 'They manage medication and often need a therapist for the counseling side.',
    lookFor: 'Psychiatrists and psychiatric nurse practitioners in private practice. Many have no therapist on staff.',
    searches: [{ q: 'psychiatrist near {city}, {state}', where: 'maps' }, { q: 'psychiatric nurse practitioner {city}', where: 'maps' }],
  },
  {
    key: 'therapist',
    label: 'Other therapists',
    one: 'a therapist',
    category: 'mental_health',
    why: "Full therapists turn people away every week, and therapists with different specialties need somewhere to send people they don't see.",
    lookFor: "Therapists in your area on Psychology Today and Google Maps whose profiles say they're full or waitlisted, or who don't list what you do.",
    searches: [{ q: 'therapist {city} {state} psychology today', where: 'google' }, { q: 'counselor near {city}, {state}', where: 'maps' }],
  },
  {
    key: 'pastor',
    label: 'Pastors and church staff',
    one: 'a church',
    category: 'church',
    why: 'People bring their marriages, grief and worry to their pastor first. Many pastors want a counselor they trust to send people to.',
    lookFor: 'Churches near your office with a care, counseling or pastoral care page. Ask for the care pastor or the person who handles care.',
    searches: [{ q: 'church near {city}, {state}', where: 'maps' }, { q: 'church pastoral care {city}', where: 'google' }],
  },
  {
    key: 'attorney',
    label: 'Family law attorneys',
    one: 'an attorney',
    category: 'attorney',
    why: 'People going through a divorce or custody case often need counseling for themselves or their kids.',
    lookFor: "Family law and divorce attorneys with a local office. Ask for the paralegal or the attorney's assistant.",
    searches: [{ q: 'family law attorney near {city}, {state}', where: 'maps' }, { q: 'divorce attorney {city}', where: 'maps' }],
  },
  {
    key: 'school_counselor',
    label: 'School counselors',
    one: 'a school',
    category: 'school',
    why: 'They see struggling students every day and keep lists of counselors to give parents.',
    lookFor: 'Public and private schools near your office. Call the counseling office directly, and ask how to get on their referral list.',
    searches: [{ q: 'high school near {city}, {state}', where: 'maps' }, { q: 'middle school near {city}, {state}', where: 'maps' }],
  },
  {
    key: 'christian_school',
    label: 'Christian schools',
    one: 'a Christian school',
    category: 'school',
    why: 'Teachers and school staff notice when a student is struggling, and families at a Christian school often want a counselor who shares their faith.',
    lookFor: 'Christian schools near your office. Call the school office and ask who parents go to for counseling names (often the school counselor or the principal).',
    searches: [{ q: 'Christian school near {city}, {state}', where: 'maps' }],
    faithOnly: true,
  },
  {
    key: 'funeral',
    label: 'Funeral homes and hospice programs',
    one: 'a funeral home or hospice',
    category: 'other_professional',
    why: 'Many keep a grief resource list for families.',
    lookFor: 'Local funeral homes and hospice programs with a grief support or aftercare page. Ask the aftercare or bereavement coordinator.',
    searches: [{ q: 'funeral home near {city}, {state}', where: 'maps' }, { q: 'hospice {city}', where: 'maps' }],
  },
  {
    key: 'obgyn',
    label: 'OB-GYNs and midwives',
    one: 'an OB-GYN or midwife',
    category: 'physician',
    why: 'They screen for postpartum depression and anxiety and need somewhere to send people.',
    lookFor: 'OB-GYN practices and birth centers near you. Ask who coordinates mental health referrals.',
    searches: [{ q: 'OB-GYN near {city}, {state}', where: 'maps' }, { q: 'midwife {city}', where: 'maps' }],
  },
  {
    key: 'recovery',
    label: 'Recovery group leaders',
    one: 'a recovery group',
    category: 'other',
    why: "Leaders of local recovery groups are often asked for a counselor's name.",
    lookFor: 'Groups listed by local churches and community centers. Introduce yourself to the leader, never to members.',
    searches: [{ q: 'recovery group {city}, {state}', where: 'google' }],
  },
  {
    key: 'victim_advocate',
    label: 'Victim advocates',
    one: 'a victim advocate',
    category: 'other_professional',
    why: 'Advocates at local nonprofits and county offices refer people to trauma counselors.',
    lookFor: "Your county's victim services office and local domestic violence nonprofits.",
    searches: [{ q: 'victim services {city}, {state}', where: 'google' }, { q: 'domestic violence services {city}', where: 'google' }],
  },
  {
    key: 'employer',
    label: 'HR leaders and EAPs',
    one: 'an employer',
    category: 'employer',
    why: 'Employers want somewhere to send staff who are struggling.',
    lookFor: 'Large local employers. Ask for the HR manager.',
    searches: [{ q: 'largest employers {city}, {state}', where: 'google' }],
  },
  {
    key: 'marriage_mentor',
    label: 'Marriage mentors',
    one: 'a marriage ministry',
    category: 'church',
    why: 'Many churches pair couples with mentor couples, who need a counselor when a couple needs more help.',
    lookFor: 'Churches with a marriage ministry page.',
    searches: [{ q: 'church marriage ministry {city}, {state}', where: 'google' }],
  },
];

// The approved table: if the practice offers this, show these types first.
const BEST_FITS: { match: RegExp; faith?: boolean; types: string[] }[] = [
  { match: /couple|marri|relationship|affair/i, types: ['attorney', 'pastor', 'marriage_mentor'] },
  { match: /child|teen|adolescen|\bkids?\b|play therapy|parent/i, types: ['pediatrician', 'school_counselor', 'family_doctor'] },
  { match: /trauma|emdr|ptsd/i, types: ['family_doctor', 'victim_advocate', 'therapist'] },
  { match: /grief|bereave|\bloss\b/i, types: ['funeral', 'pastor'] },
  { match: /anxiety|depress|\bocd\b|obsessive|panic/i, types: ['family_doctor', 'psychiatrist', 'therapist'] },
  { match: /addict|substance|recovery|porn/i, types: ['recovery', 'pastor', 'family_doctor'] },
  { match: /christian|faith|biblical|pastor|ministry/i, faith: true, types: ['pastor', 'christian_school'] },
  { match: /perinatal|postpartum|pregnan|maternal|infertil/i, types: ['obgyn'] },
  { match: /burnout|work stress|executive|career|leadership|workplace/i, types: ['employer'] },
];

export type FinderInput = {
  /** Service page titles, counselor specialties: anything that says what they offer. */
  services: string[];
  offersFaith: boolean;
  /** "Louisville, KY"-style places, primary first. */
  places: { city: string; state: string }[];
};

export type FinderCard = FinderType & { filled: { q: string; where: 'maps' | 'google'; url: string }[] };

function searchUrl(q: string, where: 'maps' | 'google'): string {
  return where === 'maps'
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
    : `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

function fill(t: FinderType, places: FinderInput['places']): FinderCard {
  const filled = places.flatMap((p) =>
    t.searches.map((s) => {
      const q = s.q.replaceAll('{city}', p.city).replaceAll('{state}', p.state).replace(/,\s*$/, '').replace(/\s+,/g, ',').trim();
      return { q, where: s.where, url: searchUrl(q, s.where) };
    })
  );
  return { ...t, filled };
}

/** Best fits first (by the practice's services), then every other type that applies. */
export function finderCards(input: FinderInput): { best: FinderCard[]; more: FinderCard[] } {
  const text = input.services.join(' \n ');
  const faith = input.offersFaith || /christian|faith-based|biblical/i.test(text);
  const order: string[] = [];
  const add = (k: string) => {
    if (!order.includes(k)) order.push(k);
  };
  for (const row of BEST_FITS) {
    if (row.faith ? faith : row.match.test(text)) row.types.forEach(add);
  }
  // Every practice sees other therapists among the best fits.
  add('therapist');
  const allowed = FINDER_TYPES.filter((t) => !t.faithOnly || faith);
  const byKey = new Map(allowed.map((t) => [t.key, t]));
  const places = input.places.length ? input.places : [{ city: 'your city', state: '' }];
  const best = order.map((k) => byKey.get(k)).filter((t): t is FinderType => Boolean(t)).map((t) => fill(t, places));
  const more = allowed.filter((t) => !order.includes(t.key)).map((t) => fill(t, places));
  return { best, more };
}

/** "Louisville, KY" or "Louisville" (Service Area pages' area_served_name). */
export function parsePlace(name: string | null | undefined, fallbackState: string): { city: string; state: string } | null {
  const raw = (name ?? '').trim();
  if (!raw) return null;
  const [city, state] = raw.split(',').map((s) => s.trim());
  // Regions aren't searchable towns ("Southern Indiana", "Jefferson County").
  if (!city || /\b(online|telehealth|statewide|virtual|northern|southern|eastern|western|central|county|area|region|metro)\b/i.test(city)) return null;
  return { city, state: state || fallbackState };
}

export const FINDER_REMINDERS = [
  'Never offer anything in return for referrals: no gifts, payments or discounts. A thank-you note is fine.',
  'Never tell a partner who was referred to you or who booked, unless the client has signed a release.',
  "Start with people you'd be glad to meet in person. Two good partners do more than twenty names on a list.",
];
