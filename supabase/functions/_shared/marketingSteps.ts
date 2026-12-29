// "Your next marketing step" (phase 1, 2026-12-06; plan:
// Counselor Marking Co./next-marketing-step/plan.md).
//
// ONE copy of the step library and the rules that pick the next step,
// shared by the admin (re-exported from src/lib/marketingSteps.ts) and,
// later, Edge Functions (the weekly "Your step this week" email), so they
// always agree. Plain TypeScript (its only import is another shared file), so
// Astro and Deno can both load it. Same pattern as partnerHealth.ts.
//
// How a step is picked (each card says why):
//   1. Someone is waiting for a reply.
//   2. Something is slipping (a partner stopped referring or went cold, a
//      search fell off page 1, an overdue follow-up).
//   3. Time-limited (a seasonal touch, the availability update, a booking).
//   Then the Fill Plan's next thing this month (owners, once a caseload is
//   set): whichever of its three is furthest behind. See applyPlan().
//   4. The basics aren't finished (foundation steps, in this file's order).
//   5. Otherwise, the most useful growth step for the effort, favoring the
//      part of the system that hasn't had attention lately, and what suits
//      how full the caseload is (the Fill Plan's band, BAND_WEIGHT).
//
// Rules for anything written here (Luke's standing rules): plain words, with
// the trade term in brackets only for real jargon; never promise clients,
// rankings or revenue; never ask clients for reviews or testimonials; never
// mention a client to a referral partner; no em-dashes.

import { buildFillPlan, caseloadTotals, totalsBand, targetCaseload, PARTNER_OUTREACH, type CaseloadBand, type CaseloadTotals, type FillPlan, type FillPlanData } from './fillPlan.ts';

export type SystemStep = 'found' | 'chosen' | 'referred' | 'booked' | 'watch';
export const SYSTEM_STEP_LABELS: Record<SystemStep, string> = {
  found: 'Get found',
  chosen: 'Get chosen',
  referred: 'Get referred',
  booked: 'Get booked',
  watch: 'Watch it work',
};

export type Tier = 1 | 2 | 3 | 4 | 5;
export const TIER_REASONS: Record<Tier, string> = {
  1: 'Someone is waiting on you. A fast reply matters more than anything else today.',
  2: "This is slipping. Catching it now is easier than winning it back later.",
  3: "This one has a deadline, so it comes before the rest.",
  4: 'This is one of the basics. Everything else works better once these are done.',
  5: 'The most useful next step for the time it takes.',
};

// How much growth steps (tier 5) count at each caseload band. Many open
// spots: referrals and replies first, since they tend to bring people in
// soonest. Full: protect it. (Fill Plan, 2026-12-17)
const BAND_WEIGHT: Record<CaseloadBand, Record<SystemStep, number>> = {
  open: { referred: 2, booked: 1.6, found: 1, chosen: 1, watch: 0.8 },
  filling: { referred: 1.3, booked: 1.3, found: 1.3, chosen: 1, watch: 1 },
  near: { referred: 0.7, booked: 1, found: 1.4, chosen: 1.4, watch: 1 },
  full: { referred: 1.5, booked: 1, found: 0.7, chosen: 1.2, watch: 1 },
};
/** "Why this step now", with the caseload in mind for growth steps. */
export function stepReason(c: Pick<Candidate, 'tier' | 'step' | 'libraryKey' | 'planNote'>, band: CaseloadBand | null): string {
  if (c.planNote) return c.planNote;
  if (c.tier === 5 && band === 'open' && (c.step === 'referred' || c.step === 'booked')) {
    return 'You have plenty of open spots, and this kind of work tends to bring people in soonest.';
  }
  if (c.tier === 5 && band === 'full' && (c.step === 'referred' || c.step === 'chosen')) {
    return "You're full, so this one protects your caseload instead of chasing new inquiries.";
  }
  return TIER_REASONS[c.tier];
}

/** What the practice did with a step (marketing_step_status, 0096). */
export type StepStatusRow = {
  step_key: string;
  status: 'done' | 'snoozed' | 'not_applicable';
  snoozed_until: string | null;
  done_at: string | null;
  counselor_page_id: string | null;
};

export type CounselorFacts = {
  id: string;
  name: string; // first name or short title
  hasHeadshot: boolean;
  hasRate: boolean;
  caseloadSet: boolean;
  full: boolean;
  // Full, but their page still says they're accepting new clients.
  fullButAccepting: boolean;
};

/** Plain facts the library reads. Built by Today (and later the email). */
export type StepFacts = {
  today: string; // YYYY-MM-DD, local
  isCounselor: boolean; // a counselor login: only their own steps
  counselors: CounselorFacts[]; // in scope (a counselor login: just them)
  caseload: CaseloadTotals; // totals for everyone in scope
  band: CaseloadBand | null; // how full, for everyone in scope (null: no caseload set)
  partnerCount: number; // on the list and not marked inactive (a new one starts as a prospect)
  autoReplyOn: boolean;
  googleMapsUrlSet: boolean;
  lastReviewLog: string | null; // YYYY-MM-DD
  nextArticle: { id: string; title: string; status: string; due: string | null } | null;
  nextLink: { id: string; name: string; due: string | null } | null;
  droppedSearches: { id: string; keyword: string; was: number; now: number | null; checkedOn: string; wasOn: string }[];
  openWithoutNextStep: number;
  clientsMissingSource: number;
  // Done for You (0097): agency-owned steps show as "What we're doing".
  servicePlan: ServicePlan;
  // "Connect your existing site" (0102): the practice keeps its own website.
  siteMode: 'built' | 'connected';
  // The latest "Check it" result for a connected site (null until checked).
  connect: { form: boolean; link: boolean; analytics: boolean; schema: boolean; otherForms: number; checked: boolean };
  // Talk kit (0105): how often the practice wants to give a talk, in days.
  talkEveryDays: number;
};

export type ServicePlan = 'self_guided' | 'done_for_you';
/** Who a step is for: the practice, or Therapy Marketing Co. ("we"). */
export type StepOwner = 'practice' | 'agency';

/** A step the agency or the TMC Assistant filed (marketing_custom_steps, 0097). */
export type CustomStepRow = {
  id: string;
  system_step: SystemStep;
  title: string;
  why: string | null;
  how_to: string[] | null;
  link_href: string | null;
  link_text: string | null;
  owner: StepOwner;
  counselor_page_id: string | null;
  minutes: number | null;
  impact: number;
  due_date: string | null;
  status: 'proposed' | 'active' | 'archived';
  source: 'agency' | 'assistant';
  reason: string | null;
  created_at: string;
};
export const CUSTOM_STEP_COLUMNS =
  'id, system_step, title, why, how_to, link_href, link_text, owner, counselor_page_id, minutes, impact, due_date, status, source, reason, created_at';

/** One step that could be shown, from the library or from Today's people items. */
export type Candidate = {
  key: string; // marketing_step_status.step_key
  step: SystemStep;
  tier: Tier;
  title: string;
  why: string;
  howTo: string[];
  time?: string;
  link?: { href: string; text: string }; // admin path, without the base
  counselorPageId?: string | null;
  // manual: Done writes "done". auto: clears itself when the record changes
  // (Done re-checks). action: Done performs a real action (Today supplies it).
  done: 'manual' | 'auto' | 'action';
  clearHint?: string; // for auto steps: what makes it clear
  canSkip: boolean; // offers "Doesn't apply to us"
  repeatDays?: number; // manual steps that come back
  foundation?: boolean;
  score: number; // impact / sqrt(minutes), for tier 5
  libraryKey?: string;
  owner?: StepOwner; // default practice
  weTitle?: string; // agency steps, as the practice reads them ("Writing your next article")
  due?: string | null; // custom steps: YYYY-MM-DD
  planNote?: string; // why now, when the Fill Plan picked it (applyPlan)
  // Marketing plan page: one row for a counselor step the owner sees for
  // several counselors ("Check each counselor's ..."), with a checklist.
  titleAll?: string;
  alert?: boolean; // something changed and needs a look (a search dropped)
};

type Inst = Partial<Candidate> & { suffix?: string };
type LibraryStep = {
  key: string;
  step: SystemStep;
  scope: 'practice' | 'counselor';
  kind: 'setup' | 'recurring' | 'data';
  foundation?: boolean;
  // Only for one kind of website (0102): 'built' = a site we built and
  // host (page words, footer links); 'connected' = the practice's own site.
  sites?: 'built' | 'connected';
  // Only when this is true (for example, only when the practice is full).
  when?: (f: StepFacts) => boolean;
  impact: number; // 1-5
  minutes: number; // honest estimate
  repeatDays?: number;
  // A practice-chosen repeat (the talk step); wins over repeatDays.
  repeatFor?: (f: StepFacts) => number;
  canSkip?: boolean;
  tier?: Tier; // data steps can raise their own tier
  title: string;
  // Counselor steps seen by the owner of a group practice: "Set Rhonda's ...".
  titleFor?: (name: string) => string;
  // The same step for every counselor at once, as one checklist row.
  titleAll?: string;
  alert?: boolean;
  // Done for You: who does it (default: the practice), and how the practice
  // reads it when we do ("Checking your Google profile's main category").
  dfy?: StepOwner;
  weTitle?: string;
  weTitleFor?: (name: string) => string;
  // Done for You, a step that stays with the practice but changes shape
  // (we post the photos; they send them).
  dfyPractice?: { title: string; why?: string; howTo: string[]; link?: { href: string; text: string } };
  why: string;
  howTo: string[];
  link?: { href: string; text: string };
  clearHint?: string;
  // Data steps: open instances (none = satisfied). Setup/recurring steps:
  // always one instance; the status row decides whether it shows.
  open?: (f: StepFacts, c?: CounselorFacts) => Inst[] | Inst | null;
};

const time = (m: number) => (m < 60 ? `About ${m} minutes` : m === 60 ? 'About an hour' : `About ${Math.round(m / 60)} hours`);

// --------------------------------------------------------------- library
// Foundation steps run in the order they appear here.
export const STEP_LIBRARY: LibraryStep[] = [
  // ---- Connecting the practice's own website (0102). First, because the
  // rest of the platform counts on inquiries landing here.
  {
    key: 'connect-form',
    step: 'booked',
    scope: 'practice',
    kind: 'data',
    sites: 'connected',
    foundation: true,
    impact: 5,
    minutes: 15,
    title: 'Add the inquiry form to your website',
    dfy: 'agency',
    weTitle: 'Adding the inquiry form to your website',
    why: 'Every inquiry from your website then lands in one place, gets the automatic reply, and alerts you right away. Without it, the platform can\'t see who reached out.',
    howTo: [
      'Open Website connection and copy the inquiry form code.',
      'Paste it on your contact page, using the steps for your website builder shown there.',
      'Can\'t add code on your plan? Add a button that links to your form page instead (also on that screen).',
      'Come back and choose Check my website.',
    ],
    link: { href: '/admin/connect', text: 'Open Website connection' },
    clearHint: 'Clears when Check my website finds the form or the button.',
    open: (f) => (f.siteMode === 'connected' && !f.connect.form && !f.connect.link ? {} : null),
  },
  {
    key: 'connect-old-form',
    step: 'booked',
    scope: 'practice',
    kind: 'data',
    sites: 'connected',
    foundation: true,
    impact: 4,
    minutes: 10,
    title: 'Take down your old contact form',
    dfy: 'agency',
    weTitle: 'Taking down your old contact form',
    why: 'If your old form stays up, some inquiries skip the platform: no automatic reply, no reminder, and they never show in your reports.',
    howTo: [
      'Open Website connection to see which pages still have another form.',
      'In your website builder, delete the old contact form block from those pages.',
      'A newsletter sign-up can stay. If that\'s all it found, choose "Doesn\'t apply to us".',
      'Choose Check my website again.',
    ],
    link: { href: '/admin/connect', text: 'Open Website connection' },
    clearHint: 'Clears when Check my website no longer finds another form.',
    open: (f) => (f.siteMode === 'connected' && f.connect.checked && (f.connect.form || f.connect.link) && f.connect.otherForms > 0 ? {} : null),
  },
  {
    key: 'connect-analytics',
    step: 'watch',
    scope: 'practice',
    kind: 'data',
    sites: 'connected',
    foundation: true,
    impact: 3,
    minutes: 10,
    title: 'Add the visit counter to your website',
    dfy: 'agency',
    weTitle: 'Adding the visit counter to your website',
    why: 'It counts visits to your website without cookies or tracking people, so you can see which pages people read before they reach out.',
    howTo: [
      'Open Website connection and copy the visit counter code.',
      'Paste it into your builder\'s header code box (the steps for your builder are on that screen).',
      'Choose Check my website.',
    ],
    link: { href: '/admin/connect', text: 'Open Website connection' },
    clearHint: 'Clears when Check my website finds the visit counter.',
    open: (f) => (f.siteMode === 'connected' && !f.connect.analytics ? {} : null),
  },
  {
    key: 'connect-schema',
    step: 'found',
    scope: 'practice',
    kind: 'data',
    sites: 'connected',
    foundation: true,
    impact: 4,
    minutes: 10,
    title: 'Add your practice details for Google',
    dfy: 'agency',
    weTitle: 'Adding your practice details for Google',
    why: 'It works like an intake form for Google: your name, address, phone and hours in the format Google reads, so it knows exactly who you are and where.',
    howTo: [
      'Open Website connection and copy the practice details code.',
      'Paste it into your builder\'s header code box, the same place as the visit counter.',
      'Choose Check my website.',
    ],
    link: { href: '/admin/connect', text: 'Open Website connection' },
    clearHint: 'Clears when Check my website finds your practice details.',
    open: (f) => (f.siteMode === 'connected' && !f.connect.schema ? {} : null),
  },

  // ---- Foundation
  {
    key: 'auto-reply',
    step: 'booked',
    scope: 'practice',
    kind: 'data',
    foundation: true,
    impact: 5,
    minutes: 5,
    title: 'Turn on the automatic reply to new inquiries',
    dfy: 'agency',
    weTitle: 'Setting up your automatic reply to new inquiries',
    why: 'People often reach out to more than one counselor. An instant, warm reply tells them a real person will be in touch soon.',
    howTo: [
      'Open Emails and find "Automatic reply".',
      'Turn it on and read the message. Keep it short: thank them, say when you will reply, and give the 988 line for a crisis.',
      'Never promise a time you can\'t keep. "Within one business day" is a good default.',
      'Save. Every new inquiry gets it right away.',
    ],
    link: { href: '/admin/emails', text: 'Open Emails' },
    clearHint: 'Turn on the automatic reply in Emails.',
    open: (f) => (f.autoReplyOn ? null : {}),
  },
  {
    key: 'caseload',
    step: 'watch',
    scope: 'counselor',
    kind: 'data',
    foundation: true,
    impact: 4,
    minutes: 5,
    title: 'Set your weekly client target',
    titleFor: (n) => `Set ${n}'s weekly client target`,
    titleAll: "Set each counselor's weekly client target",
    why: 'It turns on the caseload meter, so you can see how many open spots you have and whether your marketing is filling them.',
    howTo: [
      'Open Counselor settings.',
      'Enter how many clients a week you want to see, and how many you see now.',
      'If your mix includes every-other-week clients, set "Active clients when you\'re full" too.',
      'Save. The meter on Today fills in.',
    ],
    link: { href: '/admin/counselor-settings', text: 'Open Counselor settings' },
    clearHint: 'Enter a weekly client target in Counselor settings.',
    open: (_f, c) => (c && !c.caseloadSet ? {} : null),
  },
  {
    // Third on purpose (Fill Plan, 2026-12-17): referrals tend to bring
    // people in sooner than search, so they don't wait for the Google steps.
    key: 'first-partners',
    step: 'referred',
    scope: 'practice',
    kind: 'data',
    foundation: true,
    impact: 5,
    minutes: 20,
    title: 'Add your first 3 referral partners',
    why: 'Doctors, pastors, school counselors and attorneys send people to counselors every week. Writing them down is how you stay the name they think of first.',
    howTo: [
      'Open Referral partners and choose Add partner.',
      'Start with three people who already know you: a doctor, a pastor, a school counselor, an attorney, or another therapist who refers out.',
      'Pick how often to stay in touch with each (every 30, 60 or 90 days).',
      'The platform tells you when each one is due for a touch.',
    ],
    link: { href: '/admin/referral-partners/?find=1', text: 'Find partners near you' },
    clearHint: 'Add partners until you have 3 on your list.',
    open: (f) => (f.partnerCount >= 3 ? null : { title: f.partnerCount ? `Add your first 3 referral partners: ${f.partnerCount} so far` : 'Add your first 3 referral partners' }),
  },
  {
    key: 'gbp-main-category',
    step: 'found',
    scope: 'practice',
    kind: 'setup',
    foundation: true,
    canSkip: true,
    impact: 5,
    minutes: 15,
    title: 'Check your Google profile\'s main category',
    dfy: 'agency',
    weTitle: 'Checking your Google profile\'s main category',
    why: 'Your main category is one of the strongest signals for showing up on the map when people nearby search for a counselor.',
    howTo: [
      'Search Google for the kind of counselor you are plus your city (for example "counselor Louisville KY") and note the main category of the top 3 practices on the map.',
      'Sign in to business.google.com and open your profile. Choose Edit profile, then Business category.',
      'Set the main category to the one that best fits most of your work, usually "Counselor", "Psychotherapist", "Mental health service" or "Psychologist". Match the top practices if it truly fits.',
      'Save. Google may take a few days to review the change.',
    ],
    link: { href: 'https://business.google.com', text: 'Open Google Business Profile' },
  },
  {
    key: 'gbp-more-categories',
    step: 'found',
    scope: 'practice',
    kind: 'setup',
    foundation: true,
    canSkip: true,
    impact: 4,
    minutes: 10,
    title: 'Add the other Google categories that fit',
    dfy: 'agency',
    weTitle: 'Adding the other Google categories that fit',
    why: 'Extra categories let you show up for more of the searches you actually help with, like marriage or family counseling.',
    howTo: [
      'In your Google profile, choose Edit profile, then Business category, then Add another category.',
      'Add only categories that describe real services, for example "Marriage counselor", "Family counselor", "Psychotherapist" or "Mental health clinic".',
      'Leave out anything you don\'t offer. Wrong categories can hurt more than help.',
      'Save.',
    ],
    link: { href: 'https://business.google.com', text: 'Open Google Business Profile' },
  },
  {
    key: 'gbp-basics',
    step: 'found',
    scope: 'practice',
    kind: 'setup',
    foundation: true,
    canSkip: true,
    impact: 4,
    minutes: 20,
    title: 'Fill in your Google profile: hours, services, description, website',
    dfy: 'agency',
    weTitle: 'Filling in your Google profile: hours, services, description, website',
    why: 'A complete profile is easier for Google to show and easier for a nervous first-time client to trust.',
    howTo: [
      'Hours: enter your real office hours, plus special hours for holidays.',
      'Services: add each service you offer, using the same names as the pages on your website.',
      'Description: two or three plain sentences on who you help and how. No phone numbers or links in it.',
      'Website: link to your homepage, and the appointment link to your contact page.',
      'Check the name, address and phone match your website exactly.',
    ],
    link: { href: 'https://business.google.com', text: 'Open Google Business Profile' },
  },
  {
    key: 'gbp-photos',
    step: 'found',
    scope: 'practice',
    kind: 'setup',
    foundation: true,
    canSkip: true,
    impact: 3,
    minutes: 20,
    title: 'Add at least 10 real photos to your Google profile',
    dfyPractice: {
      title: 'Send us at least 10 real photos for your Google profile',
      howTo: [
        'Take photos of the outside of the building, the entrance, the waiting room and an office (no clients in any photo).',
        'Add a headshot of each counselor and your logo.',
        'Email them to your Therapy Marketing Co. contact. We add them to your Google profile.',
        'Daylight photos work best. Never send a photo with a client or anything that could identify one.',
      ],
    },
    why: 'Real photos of your office and team help people picture walking in, which makes the first call less scary.',
    howTo: [
      'Take photos of the outside of the building, the entrance, the waiting room and an office (no clients in any photo).',
      'Add a headshot of each counselor and your logo.',
      'In your Google profile, choose Add photo and upload them. Daylight photos work best.',
      'Never post a photo with a client or anything that could identify one.',
    ],
    link: { href: 'https://business.google.com', text: 'Open Google Business Profile' },
  },
  {
    key: 'find-us-link',
    step: 'chosen',
    scope: 'practice',
    kind: 'data',
    sites: 'built',
    foundation: true,
    impact: 3,
    minutes: 5,
    title: 'Add your "Find us on Google" link',
    dfy: 'agency',
    weTitle: 'Adding your "Find us on Google" link',
    why: 'It puts a quiet link to your Google profile on your website, so visitors can see your reviews without anyone being asked for one.',
    howTo: [
      'Search Google for your practice name and open your profile on Google Maps.',
      'Choose Share and copy the link.',
      'Open the Review program screen and paste it into "Find us on Google".',
      'Save. It shows in your website footer and on the contact page.',
    ],
    link: { href: '/admin/review-program', text: 'Open Review program' },
    clearHint: 'Paste your Google Maps link into the Review program screen.',
    open: (f) => (f.googleMapsUrlSet ? null : {}),
  },
  {
    key: 'listings',
    step: 'found',
    scope: 'practice',
    kind: 'setup',
    foundation: true,
    canSkip: true,
    impact: 3,
    minutes: 45,
    title: 'Make your listings match exactly (name, address, phone)',
    dfy: 'agency',
    weTitle: 'Making your listings match exactly (name, address, phone)',
    why: 'When every directory shows the same name, address and phone, Google trusts your location more. One old phone number can quietly cost you.',
    howTo: [
      'Write down your name, address (with suite) and phone exactly as they appear on your website.',
      'Check each listing: Google profile, Psychology Today, Yelp, Facebook, Apple Maps, Bing Places, your insurance directories and any local chamber or church listing.',
      'Fix anything that differs, even small things like "Ste" vs "Suite" or an old phone number.',
      'Keep a list of where you are listed, so a future move or new number takes one afternoon.',
    ],
  },
  {
    key: 'counselor-page',
    step: 'chosen',
    scope: 'counselor',
    kind: 'data',
    sites: 'built',
    foundation: true,
    impact: 4,
    minutes: 10,
    title: 'Finish your page: headshot and session rate',
    titleAll: "Finish each counselor's page: headshot and session rate",
    why: 'People choose a counselor by face and fit, and a clear price removes a big reason not to reach out.',
    howTo: [
      'Use a recent, friendly headshot in good light, from the shoulders up.',
      'Upload it on your page in Your website, or send it to your Therapy Marketing Co. contact.',
      'Send your full session rate (and any sliding scale) to your Therapy Marketing Co. contact so it shows on your page and the fees page.',
    ],
    link: { href: '/admin/content/page-copy', text: 'Open Your website' },
    clearHint: 'Add the headshot and session rate to the page.',
    open: (f, c) => {
      if (!c || (c.hasHeadshot && c.hasRate)) return null;
      const missing = [!c.hasHeadshot && 'headshot', !c.hasRate && 'session rate'].filter(Boolean).join(' and ');
      const own = f.isCounselor || f.counselors.length === 1;
      return { title: own ? `Finish your page: add your ${missing}` : `Finish ${c.name}'s page: add the ${missing}` };
    },
  },
  {
    key: 'pt-profile',
    step: 'found',
    scope: 'counselor',
    kind: 'recurring',
    foundation: true,
    canSkip: true,
    repeatDays: 182,
    impact: 4,
    minutes: 30,
    title: 'Check your Psychology Today profile against your website',
    dfy: 'agency',
    weTitle: 'Rewriting your Psychology Today profile to match your website',
    weTitleFor: (n) => `Rewriting ${n}'s Psychology Today profile to match the website`,
    titleFor: (n) => `Check ${n}'s Psychology Today profile against the website`,
    titleAll: "Check each counselor's Psychology Today profile against the website",
    why: 'Many people compare your directory profile with your website. When they say the same thing in the same voice, you look like the right fit, not a stranger.',
    howTo: [
      'Open the Psychology Today screen and follow its five steps.',
      'Match your phone, website link, fees and specialties to your page on the website.',
      'Rewrite the first two sentences so they speak to the person you most want to help, in their words.',
      'Add the same headshot you use on the website.',
      'Come back in six months. The platform reminds you.',
    ],
    link: { href: '/admin/psychology-today', text: 'Open the Psychology Today guide' },
  },

  // ---- Growth (after the basics)
  {
    key: 'grow-partners',
    step: 'referred',
    scope: 'practice',
    kind: 'data',
    when: (f) => f.band !== 'full', // a full practice looks after the partners it has
    impact: 5,
    minutes: 30,
    title: 'Grow to 10 referral partners',
    why: 'Any one partner may go months without someone to send. Ten of them means your name comes up far more often.',
    howTo: [
      'List who already sees the people you help: family doctors, pediatricians, school counselors, pastors, divorce attorneys.',
      'Add other therapists too, especially full ones and ones with different specialties. They turn people away every week.',
      'Add two or three to Referral partners and pick how often to stay in touch.',
      'Send each one the introduction email from the outreach kit.',
    ],
    link: { href: '/admin/referral-partners/?find=1', text: 'Find partners near you' },
    clearHint: 'Add partners until you have 10 on your list.',
    open: (f) => (f.partnerCount >= 3 && f.partnerCount < 10 ? { title: `Grow to 10 referral partners: ${f.partnerCount} so far` } : null),
  },
  // Talk kit (half-done steps, piece 3, approved 2026-12-21). Comes back as
  // often as the practice chose in the kit (business.talk_cadence_months).
  // Done for You: stays with the practice (Luke, 2026-12-21).
  {
    key: 'next-talk',
    step: 'referred',
    scope: 'practice',
    kind: 'recurring',
    canSkip: true,
    repeatDays: 91,
    repeatFor: (f) => f.talkEveryDays,
    impact: 3,
    minutes: 45,
    title: 'Plan your next talk',
    why: 'A free talk lets a room of people meet you before they ever need a counselor, and the person who invited you often becomes a referral partner.',
    howTo: [
      'Pick a topic you know well or care about. Many hosts will tell you what they want covered.',
      'Pick a host from the list of places that welcome free talks, and send the ready request email from their partner page.',
      "Once it's booked, build it in Talks: an outline that fits your time, three takeaways and a handout.",
      'After the talk, send the thank-you email to the host, and log the talk on their timeline.',
    ],
    link: { href: '/admin/referral-partners/?talk=1', text: 'Open the talk kit' },
  },
  {
    key: 'full-availability',
    step: 'chosen',
    scope: 'counselor',
    kind: 'data',
    impact: 4,
    minutes: 5,
    title: "You're full: update your availability",
    titleFor: (n) => `${n} is full: update their availability`,
    titleAll: 'Update availability for the counselors who are full',
    why: 'Their page still says "Accepting new clients". People who reach out and get turned away are less likely to try again later.',
    howTo: [
      'Open Counselor settings and choose the counselor.',
      'Change availability to "Not accepting right now", or "Almost full" if a spot is about to open.',
      'Save. The page on your website updates after the next site update.',
      'Switch it back as soon as a spot opens.',
    ],
    link: { href: '/admin/counselor-settings', text: 'Open Counselor settings' },
    clearHint: 'Change the availability in Counselor settings.',
    // A counselor's own login gets this from Today already.
    open: (f, c) => (c?.fullButAccepting && !f.isCounselor ? (f.counselors.length === 1 ? { why: 'Your page still says "Accepting new clients". People who reach out and get turned away are less likely to try again later.' } : {}) : null),
  },
  {
    key: 'full-refer-out',
    step: 'referred',
    scope: 'practice',
    kind: 'recurring',
    repeatDays: 182,
    canSkip: true,
    when: (f) => f.band === 'full',
    impact: 4,
    minutes: 20,
    title: "Know who you'll send people to while you're full",
    why: 'A warm handoff helps the person who reached out, and the counselors you send people to tend to remember you when they fill up.',
    howTo: [
      'Pick two or three counselors you trust who have openings.',
      'Ask each one what they like to see and whether they have room.',
      'Add them to Referral partners so you stay in touch.',
      'When you can\'t take someone, reply the same day with their names and numbers.',
    ],
    link: { href: '/admin/referral-partners', text: 'Open Referral partners' },
  },
  {
    key: 'search-drop',
    step: 'found',
    scope: 'practice',
    kind: 'data',
    tier: 2,
    impact: 4,
    minutes: 20,
    title: 'Keep your tracked searches on Google\'s first page',
    alert: true,
    dfy: 'agency',
    weTitle: 'Watching your tracked searches on Google\'s first page',
    why: 'Most people never look past the first page, so a drop costs visits. Most drops are small and easy to win back when caught early.',
    howTo: [
      'Open Search rankings and find the search.',
      'Search it yourself and look at what now ranks above you: is it a newer page, a longer answer, or a directory?',
      'Check your page for that search still loads and still answers the question in the first paragraph.',
      'Leave the page\'s address and main heading as they are. Changing them can make a drop worse.',
      'Note what you find. Rankings move week to week, so give a change a few weeks before judging it.',
    ],
    link: { href: '/admin/analytics/seo', text: 'Open Search rankings' },
    open: (f) =>
      f.droppedSearches.map((s) => ({
        suffix: `${s.id}@${s.checkedOn}`,
        title: `"${s.keyword}" fell off Google's first page`,
        weTitle: `Looking into why "${s.keyword}" fell off Google's first page`,
        why: `It was #${s.was} at the check on ${mdy(s.wasOn)} and is ${s.now ? `#${s.now}` : 'past the first page'} at the check on ${mdy(s.checkedOn)}. Most drops are small and easy to win back when caught early.`,
      })),
  },
  {
    key: 'next-link',
    step: 'found',
    scope: 'practice',
    kind: 'data',
    impact: 4,
    minutes: 30,
    title: 'Go after your next link',
    why: 'A handful of real local links (a church resource page, a local news quote, a directory) is often what moves a practice up the map and search results.',
    howTo: [
      'Open Links and find this one.',
      'Follow its steps: most are a short form, an email, or asking someone who already knows you.',
      'Update its status when you\'ve asked, and paste the link once it\'s live.',
    ],
    link: { href: '/admin/links', text: 'Open Links' },
    clearHint: 'Update its status on the Links screen.',
    open: (f) =>
      f.nextLink
        ? {
            suffix: f.nextLink.id,
            title: `Next link: ${f.nextLink.name}`,
            tier: f.nextLink.due && f.nextLink.due <= f.today ? 3 : 5,
          }
        : null,
  },
  {
    key: 'next-article',
    step: 'found',
    scope: 'practice',
    kind: 'data',
    impact: 4,
    minutes: 120,
    title: 'Write the next article',
    dfy: 'agency',
    weTitle: 'Writing your next article',
    why: 'Each article answers a question your future clients are already typing into Google, so they find you before they find a directory.',
    howTo: [
      'Open Articles, find this one under "Write these next" and choose "Start writing".',
      'Pick the kind of article and answer the questions. Your answers become the first draft.',
      "Read it through and add anything you'd say out loud. Never use a client's story.",
      'Add a title, a topic and a Google description. The checklist shows what is left, then you can publish.',
    ],
    link: { href: '/admin/content-plan', text: 'Open Articles' },
    clearHint: 'Publish it, or mark it done in its Details.',
    open: (f) =>
      f.nextArticle
        ? {
            suffix: f.nextArticle.id,
            title: `Write the next article: "${f.nextArticle.title}"`,
            weTitle: `Writing your next article: "${f.nextArticle.title}"`,
            tier: f.nextArticle.due && f.nextArticle.due < f.today ? 2 : 5,
          }
        : null,
  },
  {
    key: 'gbp-post',
    step: 'found',
    scope: 'practice',
    kind: 'recurring',
    canSkip: true,
    repeatDays: 30,
    impact: 3,
    minutes: 15,
    title: 'Post an update on your Google profile',
    dfy: 'agency',
    weTitle: 'Posting this month\'s update on your Google profile',
    why: 'A recent post shows Google and visitors that the practice is active, and gives people one more reason to call.',
    howTo: [
      "Open this month's ready post on the Google profile page and copy it (edit it if you like).",
      'In your Google profile, choose Add update and paste it.',
      'Add a real photo and a "Learn more" button to the matching page on your website.',
      'Never mention a client or anything that could identify one.',
    ],
    link: { href: '/admin/analytics/gbp/#posts', text: "See this month's post" },
  },
  {
    key: 'next-step-missing',
    step: 'booked',
    scope: 'practice',
    kind: 'data',
    impact: 3,
    minutes: 10,
    title: 'Set a reminder for every open inquiry',
    why: 'Someone you\'ve contacted with no reminder is the easiest person to lose. A date keeps them from slipping.',
    howTo: [
      'Open Inquiries. Under "Follow up", click "See everyone you\'ve contacted".',
      'Open each person with no reminder and pick a day in step 3.',
      'If they decided not to come, click "They won\'t be booking" and pick the reason.',
    ],
    link: { href: '/admin/crm', text: 'Open Inquiries' },
    clearHint: 'Set a reminder for each person you\'ve contacted.',
    open: (f) =>
      f.openWithoutNextStep
        ? { title: `Set a reminder for ${f.openWithoutNextStep} open ${f.openWithoutNextStep === 1 ? 'inquiry' : 'inquiries'}` }
        : null,
  },
  {
    key: 'missing-source',
    step: 'watch',
    scope: 'practice',
    kind: 'data',
    impact: 2,
    minutes: 10,
    title: 'Mark where your new clients came from',
    why: 'Knowing which source brings clients (Google, a partner, a directory) tells you where to spend your next hour. No more marketing guesswork.',
    howTo: [
      'Open Inquiries and filter to Scheduled.',
      'For each one with no source, ask or check your intake notes, then set "Heard about you from".',
      'Add the partner\'s name when it was a referral, so the partner gets credit.',
    ],
    link: { href: '/admin/crm', text: 'Open Inquiries' },
    clearHint: 'Set "Heard about you from" on each new client.',
    open: (f) =>
      f.clientsMissingSource
        ? { title: `Mark where ${f.clientsMissingSource} new ${f.clientsMissingSource === 1 ? 'client' : 'clients'} came from` }
        : null,
  },
  {
    key: 'review-log',
    step: 'chosen',
    scope: 'practice',
    kind: 'data',
    impact: 2,
    minutes: 5,
    title: 'Log your Google review count',
    dfy: 'agency',
    weTitle: 'Logging your Google review count',
    why: 'A monthly count shows whether your profile is growing on its own, without anyone being asked for a review.',
    howTo: [
      'Look up your practice on Google and note the number of reviews and the star rating.',
      'Open the Review program screen and add them to the log.',
      'Reply to any new review with the HIPAA-safe reply, never confirming the person was a client.',
    ],
    link: { href: '/admin/review-program', text: 'Open Review program' },
    clearHint: 'Add this month\'s count to the review log.',
    open: (f) => {
      if (!f.googleMapsUrlSet) return null;
      if (f.lastReviewLog && daysBetween(f.lastReviewLog, f.today) < 30) return null;
      return {};
    },
  },
  {
    key: 'front-desk-script',
    step: 'chosen',
    scope: 'practice',
    kind: 'setup',
    canSkip: true,
    impact: 2,
    minutes: 15,
    title: 'Read the front-desk script and staff guidelines',
    why: 'Everyone who answers the phone or email sounds the same and stays inside the ethics rules, including never asking a client for a review.',
    howTo: [
      'Open the Review program screen and read the policy, the front-desk script and the staff guidelines.',
      'Share them with anyone who answers the phone or email.',
      'Print the script for the front desk if you have one.',
    ],
    link: { href: '/admin/review-program', text: 'Open Review program' },
  },
  {
    key: 'monthly-report',
    step: 'watch',
    scope: 'practice',
    kind: 'recurring',
    repeatDays: 30,
    impact: 2,
    minutes: 10,
    title: 'Read your monthly report',
    why: 'Ten minutes a month shows what is bringing clients and what isn\'t, so next month\'s time goes where it counts.',
    howTo: [
      'Open the Monthly report.',
      'Look at three things: new clients, where they came from, and your reply time.',
      'Pick one thing to do more of next month.',
    ],
    link: { href: '/admin/analytics/overview', text: 'Open the Monthly report' },
  },
];

// -------------------------------------------------------------- helpers
export function daysBetween(from: string, to: string): number {
  const a = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
  const b = Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}
export function addDays(ymd: string, n: number): string {
  const d = new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10) + n));
  return d.toISOString().slice(0, 10);
}
// Dates as MM/DD/YYYY (platform-ux rules), from YYYY-MM-DD.
export const mdy = (ymd: string) => `${ymd.slice(5, 7)}/${ymd.slice(8, 10)}/${ymd.slice(0, 4)}`;
const score = (impact: number, minutes: number) => impact / Math.sqrt(Math.max(1, minutes));

/** Does this library step apply to this login, website and caseload? */
function applies(s: LibraryStep, f: StepFacts): boolean {
  if (f.isCounselor && s.scope === 'practice') return false; // a counselor login: only their own steps
  if (s.sites && s.sites !== f.siteMode) return false; // one kind of website only (0102)
  return s.when ? s.when(f) : true;
}

/** Who does a library step on this practice's plan. */
function ownerOf(s: LibraryStep, f: StepFacts): StepOwner {
  return f.servicePlan === 'done_for_you' && s.dfy === 'agency' ? 'agency' : 'practice';
}
/** The practice's view of a step we do. */
function weTitleOf(s: LibraryStep, c: CounselorFacts | undefined, f: StepFacts, inst?: Inst): string | undefined {
  if (ownerOf(s, f) !== 'agency') return undefined;
  if (inst?.weTitle) return inst.weTitle;
  const ownerView = Boolean(c && !f.isCounselor && f.counselors.length > 1);
  if (ownerView && s.weTitleFor) return s.weTitleFor(c!.name);
  return s.weTitle;
}
/** Library text, swapped for the Done for You version where it changes shape. */
function textOf(s: LibraryStep, f: StepFacts): Pick<LibraryStep, 'title' | 'why' | 'howTo' | 'link'> {
  if (f.servicePlan === 'done_for_you' && s.dfyPractice) {
    return { title: s.dfyPractice.title, why: s.dfyPractice.why ?? s.why, howTo: s.dfyPractice.howTo, link: s.dfyPractice.link };
  }
  return { title: s.title, why: s.why, howTo: s.howTo, link: s.link };
}

/** Every library step that applies, as candidates (status not applied yet). */
export function libraryCandidates(f: StepFacts): Candidate[] {
  const out: Candidate[] = [];
  for (const s of STEP_LIBRARY) {
    if (!applies(s, f)) continue;
    const scopes: (CounselorFacts | undefined)[] = s.scope === 'counselor' ? f.counselors : [undefined];
    for (const c of scopes) {
      let insts: Inst[];
      if (s.kind === 'data') {
        const r = s.open?.(f, c) ?? null;
        insts = r === null ? [] : Array.isArray(r) ? r : [r];
      } else {
        insts = [{}];
      }
      for (const i of insts) {
        const scopeKey = c ? `@${c.id}` : '';
        const key = `${s.key}${scopeKey}${i.suffix ? `#${i.suffix}` : ''}`;
        const ownerView = Boolean(c && s.scope === 'counselor' && !f.isCounselor && f.counselors.length > 1);
        const txt = textOf(s, f);
        const title = i.title ?? (ownerView ? (s.titleFor ? s.titleFor(c!.name) : `${txt.title} (${c!.name})`) : txt.title);
        out.push({
          key,
          libraryKey: s.key,
          step: s.step,
          tier: i.tier ?? s.tier ?? (s.foundation ? 4 : 5),
          title,
          why: i.why ?? txt.why,
          howTo: txt.howTo,
          time: time(s.minutes),
          link: i.link ?? txt.link,
          owner: ownerOf(s, f),
          weTitle: weTitleOf(s, c, f, i),
          counselorPageId: c?.id ?? null,
          done: s.kind === 'data' && s.key !== 'search-drop' ? 'auto' : 'manual',
          clearHint: s.clearHint,
          canSkip: Boolean(s.canSkip) || s.kind === 'data',
          repeatDays: s.repeatFor ? s.repeatFor(f) : s.repeatDays,
          foundation: s.foundation,
          score: score(s.impact, s.minutes),
          titleAll: s.titleAll,
          alert: s.alert,
        });
      }
    }
  }
  return out;
}

/**
 * Approved custom steps (0097) as candidates. Due within a week (or overdue)
 * counts as a deadline; otherwise they compete as growth steps.
 */
export function customCandidates(rows: CustomStepRow[], f: StepFacts): Candidate[] {
  return rows
    .filter((r) => r.status === 'active')
    .filter((r) => !f.isCounselor || (r.counselor_page_id && f.counselors.some((c) => c.id === r.counselor_page_id)))
    .map((r) => {
      const minutes = r.minutes ?? 30;
      const soon = r.due_date ? daysBetween(f.today, r.due_date) : null;
      return {
        key: `custom:${r.id}`,
        libraryKey: 'custom',
        step: r.system_step,
        tier: (soon != null && soon < 0 ? 2 : soon != null && soon <= 7 ? 3 : 5) as Tier,
        title: r.title,
        weTitle: r.owner === 'agency' ? r.title : undefined,
        why: r.why ?? '',
        howTo: r.how_to ?? [],
        time: time(minutes),
        link: r.link_href ? { href: r.link_href, text: r.link_text || 'Open' } : undefined,
        counselorPageId: r.counselor_page_id,
        done: 'manual' as const,
        canSkip: true,
        score: score(r.impact, minutes),
        owner: r.owner,
        due: r.due_date,
      };
    });
}

/** Steps for one side: what the practice does, or what we do. */
export function forOwner<T extends Candidate>(cands: T[], owner: StepOwner): T[] {
  return cands.filter((c) => (c.owner ?? 'practice') === owner);
}

/** Is a candidate still open, given what the practice did with it? */
export function isOpen(c: Candidate, status: Map<string, StepStatusRow>, today: string): boolean {
  const row = status.get(c.key);
  if (!row) return true;
  if (row.status === 'not_applicable') return false;
  if (row.status === 'snoozed') return !row.snoozed_until || row.snoozed_until <= today;
  // done
  if (c.repeatDays && row.done_at) return daysBetween(row.done_at.slice(0, 10), today) >= c.repeatDays;
  // An auto step that's still open in the data stays open even if someone
  // pressed Done earlier; the data is the truth.
  return c.done === 'auto';
}

/**
 * Orders open candidates; the first is "Your next marketing step".
 * `lastDone` maps each part of the system to the day a step in it was last
 * done, so tier 5 favors the part that hasn't had attention lately.
 * `band`: how full the caseload is (the Fill Plan).
 */
export function rankSteps(cands: Candidate[], status: Map<string, StepStatusRow>, today: string, band: CaseloadBand | null = null): Candidate[] {
  const open = cands.filter((c) => isOpen(c, status, today));
  const lastDone = new Map<SystemStep, string>();
  const stepOf = new Map(cands.map((c) => [c.key, c.step]));
  for (const r of status.values()) {
    const st = stepOf.get(r.step_key);
    if (r.status === 'done' && r.done_at && st) {
      const d = r.done_at.slice(0, 10);
      if (!lastDone.has(st) || lastDone.get(st)! < d) lastDone.set(st, d);
    }
  }
  const foundationOrder = new Map(STEP_LIBRARY.filter((s) => s.foundation).map((s, i) => [s.key, i]));
  const freshness = (c: Candidate) => {
    const d = lastDone.get(c.step);
    const days = d ? daysBetween(d, today) : 60;
    return 1 + Math.min(days, 60) / 60; // 1 to 2
  };
  const growth = (c: Candidate) => c.score * freshness(c) * (band ? BAND_WEIGHT[band][c.step] : 1);
  return open
    .map((c, i) => ({ c, i }))
    .sort((a, b) => {
      if (a.c.tier !== b.c.tier) return a.c.tier - b.c.tier;
      if (a.c.tier === 4) {
        const fa = foundationOrder.get(a.c.libraryKey ?? '') ?? 99;
        const fb = foundationOrder.get(b.c.libraryKey ?? '') ?? 99;
        if (fa !== fb) return fa - fb;
      }
      if (a.c.tier === 5) {
        const d = growth(b.c) - growth(a.c);
        if (Math.abs(d) > 1e-9) return d;
      }
      return a.i - b.i; // keep the caller's order (oldest first, etc.)
    })
    .map((x) => x.c);
}

// ------------------------------------------------- the Fill Plan's steps
// The Fill Plan (top of Caseload) gives an owner three things to do each
// month, and decides the next step: Today's card, Caseload and the Monday
// email all read the same answer (Luke, 2026-12-17).

export type PlanPartner = { id: string; name: string; status: string; archived_at: string | null; next_follow_up?: string | null };
/** This month's website inquiries: how many were due a reply, and answered within a day. */
export type PlanReplies = { asked: number; due: number; onTime: number; waiting: boolean };
export type PlanAction = { key: 'partners' | 'reply' | 'found' | 'availability'; title: string; why: string; n: number; of: number };

/** The three things to do this month, counted from the practice's records, plus the outreach step they call for. */
export function planMonth(i: {
  plan: FillPlan;
  facts: StepFacts;
  status: Map<string, StepStatusRow>;
  custom: CustomStepRow[];
  partners: PlanPartner[];
  lastContact: Map<string, string | null>; // referral_partner_health.last_contact_on
  replies?: PlanReplies; // left out of the email, which never reads inquiries
}): { actions: PlanAction[]; outreach: Candidate | null } {
  const { plan, facts: f } = i;
  const month = `${f.today.slice(0, 8)}01`;
  const actions: PlanAction[] = [];
  let outreach: Candidate | null = null;

  const pool = i.partners.filter((p) => !p.archived_at && p.status !== 'inactive');
  if (pool.length < 3) {
    actions.push({ key: 'partners', title: 'Add your first 3 referral partners', why: 'Start with people who already know you: a doctor, a pastor, another therapist.', n: pool.length, of: 3 });
  } else {
    const last = (p: PlanPartner) => i.lastContact.get(p.id) ?? '';
    const of = Math.min(PARTNER_OUTREACH[plan.band], pool.length);
    const n = Math.min(of, pool.filter((p) => last(p) >= month).length);
    const hello = plan.open === 0 ? "Thank them, and let them know you're full for now." : 'Let them know you have openings.';
    // Active partners first, then whoever has waited longest. Someone with a
    // follow-up date still ahead can wait for it.
    // So can someone just set aside on Today ("Not now").
    const aside = (p: PlanPartner) => ['p', 'r'].some((k) => {
      const row = i.status.get(`move:${k}-${p.id}`);
      return row?.status === 'snoozed' && (row.snoozed_until ?? '') > f.today;
    });
    const next = pool
      .filter((p) => last(p) < month && !(p.next_follow_up && p.next_follow_up > f.today) && !aside(p))
      .sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active') || last(a).localeCompare(last(b)) || a.name.localeCompare(b.name))[0];
    actions.push({ key: 'partners', title: `Reach out to ${of} referral partner${of === 1 ? '' : 's'}`, why: hello, n, of });
    // "Not now" on one partner rests the outreach, not just that person.
    const resting = [...i.status.values()].some((r) => r.step_key.startsWith('plan:outreach:') && r.status === 'snoozed' && (r.snoozed_until ?? '') > f.today);
    if (next && n < of && !resting) {
      outreach = {
        key: `plan:outreach:${month.slice(0, 7)}:${next.id}`,
        step: 'referred',
        tier: 5,
        title: `Reach out to ${next.name}`,
        why: hello,
        howTo: MOVE_HOWTO.partner,
        time: time(10),
        link: { href: `/admin/referral-partners?partner=${next.id}`, text: 'Open' },
        done: 'auto',
        clearHint: 'Log your contact on their record.',
        canSkip: false,
        score: score(3, 10),
      };
    }
  }

  if (i.replies) {
    const r = i.replies;
    actions.push({
      key: 'reply',
      title: 'Answer every inquiry within a day',
      why: r.waiting ? 'Someone is waiting on you now.' : !r.asked ? 'None yet this month.' : plan.open ? 'You have open spots, so every reply counts.' : "A quick, kind reply matters even when you're full.",
      n: r.onTime,
      of: r.due,
    });
  }

  const full = f.counselors.filter((c) => c.full);
  if (plan.open === 0 && full.length) {
    actions.push({ key: 'availability', title: "Make sure your website says you're full", why: "So people don't reach out only to be turned away.", n: full.filter((c) => !c.fullButAccepting).length, of: full.length });
  } else {
    const ours = f.servicePlan === 'done_for_you';
    const found = new Set([...STEP_LIBRARY.filter((s) => s.step === 'found').map((s) => s.key), ...i.custom.filter((c) => c.system_step === 'found').map((c) => `custom:${c.id}`)]);
    const done = [...i.status.values()].some((r) => r.status === 'done' && r.done_at && localDay(new Date(r.done_at)) >= month && found.has(r.step_key.split(/[@#]/)[0]));
    actions.push({
      key: 'found',
      title: ours ? 'We keep your Get found work moving' : 'Finish one Get found step',
      why: ours ? 'Nothing to do here. Therapy Marketing Co. handles it.' : 'Slower to pay off, so keep it moving in the background.',
      n: done ? 1 : 0,
      of: 1,
    });
  }
  return { actions, outreach };
}

/**
 * Lets the Fill Plan choose. Ranked steps stay in order, but the next step
 * for each unfinished plan action moves up, furthest behind first. It goes
 * after people who are waiting, anything overdue or with a deadline (tiers 1
 * to 3), and the two basics the plan stands on: quick replies and the caseload.
 */
export function applyPlan(ranked: Candidate[], actions: PlanAction[]): Candidate[] {
  const before = (c: Candidate) => c.tier <= 3 || c.libraryKey === 'auto-reply' || c.libraryKey === 'caseload';
  const rest = ranked.filter((c) => !before(c));
  const picked: Candidate[] = [];
  const open = actions.filter((a) => a.n < a.of).sort((a, b) => a.n / a.of - b.n / b.of);
  for (const a of open) {
    const c = rest.find((x) => {
      if (a.key === 'partners') return x.key.startsWith('plan:outreach:') || x.libraryKey === 'first-partners';
      if (a.key === 'availability') return x.libraryKey === 'full-availability';
      return a.key === 'found' && x.step === 'found';
    });
    if (!c) continue;
    const note =
      a.key === 'partners'
        ? c.libraryKey === 'first-partners'
          ? `It's next in your Fill Plan. You have ${a.n} of your first 3 partners.`
          : `It's next in your Fill Plan. You've reached ${a.n} of ${a.of} partners this month.`
        : a.key === 'found'
          ? "It's next in your Fill Plan: one Get found step a month."
          : "It's next in your Fill Plan, now that you're full.";
    picked.push({ ...c, planNote: note });
  }
  const keys = new Set(picked.map((c) => c.key));
  return [...ranked.filter(before), ...picked, ...rest.filter((c) => !keys.has(c.key))];
}

/** Foundation progress: done or satisfied, out of all that apply. */
export function foundationProgress(f: StepFacts, status: Map<string, StepStatusRow>, today: string): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const s of STEP_LIBRARY.filter((x) => x.foundation)) {
    if (!applies(s, f)) continue;
    const scopes: (CounselorFacts | undefined)[] = s.scope === 'counselor' ? f.counselors : [undefined];
    for (const c of scopes) {
      const key = `${s.key}${c ? `@${c.id}` : ''}`;
      const row = status.get(key);
      if (row?.status === 'not_applicable') continue;
      total += 1;
      if (s.kind === 'data') {
        const r = s.open?.(f, c) ?? null;
        if (r === null || (Array.isArray(r) && !r.length)) done += 1;
      } else if (row?.status === 'done' && row.done_at && (!s.repeatDays || daysBetween(row.done_at.slice(0, 10), today) < s.repeatDays)) {
        done += 1;
      }
    }
  }
  return { done, total };
}

// ------------------------------------------------- Marketing plan page
export type PlanState = 'open' | 'done' | 'clear' | 'snoozed' | 'skipped';
export type PlanEntry = Candidate & {
  state: PlanState;
  comesBack?: string | null; // recurring steps: when it shows again
  snoozedUntil?: string | null;
  doneAt?: string | null;
  hasRow: boolean; // a status row exists (so "Bring it back" can remove it)
};

/**
 * Every library step in scope with where it stands, in library order
 * (basics first). 'clear' = a data step with nothing waiting (for a basic,
 * that means it's done).
 */
export function planEntries(f: StepFacts, status: Map<string, StepStatusRow>, today: string, custom: CustomStepRow[] = []): PlanEntry[] {
  const open = libraryCandidates(f);
  const out: PlanEntry[] = [];
  for (const s of STEP_LIBRARY) {
    if (!applies(s, f)) continue;
    const scopes: (CounselorFacts | undefined)[] = s.scope === 'counselor' ? f.counselors : [undefined];
    for (const c of scopes) {
      const base = `${s.key}${c ? `@${c.id}` : ''}`;
      const mine = open.filter((x) => x.libraryKey === s.key && (x.counselorPageId ?? null) === (c?.id ?? null));
      if (!mine.length) {
        const ownerView = Boolean(c && !f.isCounselor && f.counselors.length > 1);
        const row = status.get(base);
        const txt = textOf(s, f);
        out.push({
          key: base,
          libraryKey: s.key,
          step: s.step,
          tier: s.foundation ? 4 : 5,
          title: ownerView ? (s.titleFor ? s.titleFor(c!.name) : `${txt.title} (${c!.name})`) : txt.title,
          why: txt.why,
          howTo: txt.howTo,
          time: time(s.minutes),
          link: txt.link,
          owner: ownerOf(s, f),
          weTitle: weTitleOf(s, c, f),
          counselorPageId: c?.id ?? null,
          done: 'auto',
          canSkip: false,
          foundation: s.foundation,
          titleAll: s.titleAll,
          score: 0,
          state: row?.status === 'not_applicable' ? 'skipped' : 'clear',
          doneAt: row?.status === 'done' ? row.done_at : null, // cleared with "I did it"
          hasRow: Boolean(row),
        });
        continue;
      }
      for (const m of mine) {
        const row = status.get(m.key);
        let state: PlanState = 'open';
        let comesBack: string | null = null;
        if (row?.status === 'not_applicable') state = 'skipped';
        else if (row?.status === 'snoozed' && row.snoozed_until && row.snoozed_until > today) state = 'snoozed';
        else if (row?.status === 'done' && !isOpen(m, status, today)) {
          state = 'done';
          if (m.repeatDays && row.done_at) comesBack = addDays(row.done_at.slice(0, 10), m.repeatDays);
        }
        out.push({ ...m, state, comesBack, snoozedUntil: row?.snoozed_until ?? null, doneAt: row?.done_at ?? null, hasRow: Boolean(row) });
      }
    }
  }
  // Approved custom steps, after the library ones.
  for (const m of customCandidates(custom, f)) {
    const row = status.get(m.key);
    let state: PlanState = 'open';
    if (row?.status === 'not_applicable') state = 'skipped';
    else if (row?.status === 'snoozed' && row.snoozed_until && row.snoozed_until > today) state = 'snoozed';
    else if (row?.status === 'done') state = 'done';
    out.push({ ...m, state, comesBack: null, snoozedUntil: row?.snoozed_until ?? null, doneAt: row?.done_at ?? null, hasRow: Boolean(row) });
  }
  return out;
}

/** How-to for Today's people items, by kind. */
export const MOVE_HOWTO: Record<string, string[]> = {
  reply: [
    'Call or email them today. A short, warm reply is better than a perfect one later.',
    'Open the inquiry for words you can use, if you want a starting point.',
    'Check it off once you\'ve reached out. Your reply time is counted from then.',
  ],
  book: [
    'Offer two or three specific times rather than "when works for you?".',
    'Confirm the first session in writing with the address or telehealth link.',
    'Check it off when it\'s on the calendar. They\'re added to the caseload.',
  ],
  followup: [
    'Open the inquiry and read the history.',
    'Reach out the way they prefer (call, text or email).',
    'Click how it went, and we\'ll suggest the next reminder.',
  ],
  partner: [
    'Open their record and read your last note.',
    'Send a short check-in: a thank-you, your current openings, or a new article that fits their patients or members. Never mention a client.',
    'Log it so the clock resets. It clears from here once logged.',
  ],
  seasonal: [
    'Open Referral partners and the seasonal card.',
    'Send a handwritten card or short note to each partner on the list.',
    'Cards and notes only, never a gift in exchange for referrals. Mark each one done as you go.',
  ],
  availability: [
    'Open Referral partners and choose Start on the availability update.',
    'Check the draft: it lists which counselors have openings.',
    'Send it. Each partner is logged as contacted.',
  ],
};

// ------------------------------------------------ facts from the records
// Shared by the admin (src/lib/stepFacts.ts) and the weekly email
// (send-partner-digest), so both see the same step. Phase 4, 2026-12-06.
const DAY_MS = 86_400_000;

/** Local calendar day, YYYY-MM-DD (UTC in Edge Functions). */
export function localDay(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export type StepCounselor = { id: string; title: string; images: { headshot?: { url?: string } } | null; session_rate_usd: number | null; availability_status?: string | null };
export type RankRow = { target_keyword_id: string; position: number | null; checked_at: string };
export type StepCaseload = { counselor_page_id: string; weekly_client_target: number | null; current_active_clients?: number | null; full_caseload?: number | null };

/** Per search: the newest check and the one before it (newest first). */
export function rankChecks(rows: RankRow[], activeIds: Set<string>): Map<string, { position: number | null; day: string }[]> {
  const checks = new Map<string, { position: number | null; day: string }[]>();
  for (const r of [...rows].sort((a, b) => b.checked_at.localeCompare(a.checked_at))) {
    if (!activeIds.has(r.target_keyword_id)) continue;
    const list = checks.get(r.target_keyword_id) ?? [];
    const day = r.checked_at.slice(0, 10);
    if (list.length < 2 && !list.some((x) => x.day === day)) list.push({ position: r.position, day });
    checks.set(r.target_keyword_id, list);
  }
  return checks;
}

export type StepInput = {
  isCounselor: boolean;
  counselors: StepCounselor[]; // already limited to the login's scope
  caseloads: StepCaseload[];
  partnerCount: number;
  business: {
    lead_auto_reply_enabled?: boolean | null;
    google_maps_url?: string | null;
    service_plan?: string | null;
    site_mode?: string | null;
    connected_site_check?: { form?: boolean; link?: boolean; analytics?: boolean; schema?: boolean; other_forms?: number } | null;
    talk_cadence_months?: number | null;
  } | null;
  lastReviewLog: string | null;
  articles: { id: string; title: string; status: string; due_date: string | null; priority: string | null; created_at: string }[];
  links: { id: string; name: string; next_step_date: string | null; created_at: string }[];
  kwNames: Map<string, string>;
  rankRows: RankRow[];
  // Name-free counts (0103 inquiry counts), so no inquiry rows are needed.
  inquiryCounts: StepInquiryCounts;
  today?: string;
};

export function buildStepFacts(i: StepInput): StepFacts {
  const prio: Record<string, number> = { high: 0, medium: 1, low: 2 };
  const articles = [...i.articles].sort(
    (a, b) =>
      (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') ||
      (a.status === 'assigned' ? 0 : 1) - (b.status === 'assigned' ? 0 : 1) ||
      (prio[a.priority ?? 'medium'] ?? 1) - (prio[b.priority ?? 'medium'] ?? 1) ||
      a.created_at.localeCompare(b.created_at)
  );
  const links = [...i.links].sort((a, b) => (a.next_step_date ?? '9999').localeCompare(b.next_step_date ?? '9999') || a.created_at.localeCompare(b.created_at));
  const checks = rankChecks(i.rankRows, new Set(i.kwNames.keys()));
  const droppedSearches = [...checks]
    .filter(([, l]) => l.length === 2 && l[1].position != null && l[1].position <= 10 && (l[0].position == null || l[0].position > 10))
    .map(([id, l]) => ({ id, keyword: i.kwNames.get(id) ?? 'A tracked search', was: l[1].position!, now: l[0].position, checkedOn: l[0].day, wasOn: l[1].day }))
    .sort((a, b) => a.was - b.was);
  const totals = caseloadTotals(i.caseloads, i.counselors.map((c) => c.id));
  return {
    today: i.today ?? localDay(),
    isCounselor: i.isCounselor,
    counselors: i.counselors.map((c) => {
      const cl = i.caseloads.find((x) => x.counselor_page_id === c.id);
      const full = targetCaseload(cl?.weekly_client_target, cl?.full_caseload);
      const isFull = full !== null && cl?.current_active_clients != null && cl.current_active_clients >= full;
      return {
        id: c.id,
        name: c.title.split(',')[0].split(/\s+/)[0],
        hasHeadshot: Boolean(c.images?.headshot?.url),
        hasRate: c.session_rate_usd != null,
        caseloadSet: full !== null,
        full: isFull,
        fullButAccepting: isFull && c.availability_status === 'accepting',
      };
    }),
    caseload: totals,
    band: totalsBand(totals),
    partnerCount: i.partnerCount,
    autoReplyOn: Boolean(i.business?.lead_auto_reply_enabled),
    googleMapsUrlSet: Boolean(i.business?.google_maps_url?.trim()),
    lastReviewLog: i.lastReviewLog,
    nextArticle: articles[0] ? { id: articles[0].id, title: articles[0].title, status: articles[0].status, due: articles[0].due_date } : null,
    nextLink: links[0] ? { id: links[0].id, name: links[0].name, due: links[0].next_step_date } : null,
    droppedSearches,
    openWithoutNextStep: i.inquiryCounts.openWithoutNextStep,
    clientsMissingSource: i.inquiryCounts.clientsMissingSource,
    servicePlan: i.business?.service_plan === 'done_for_you' ? 'done_for_you' : 'self_guided',
    siteMode: i.business?.site_mode === 'connected' ? 'connected' : 'built',
    connect: {
      form: Boolean(i.business?.connected_site_check?.form),
      link: Boolean(i.business?.connected_site_check?.link),
      analytics: Boolean(i.business?.connected_site_check?.analytics),
      schema: Boolean(i.business?.connected_site_check?.schema),
      otherForms: i.business?.connected_site_check?.other_forms ?? 0,
      checked: Boolean(i.business?.connected_site_check),
    },
    talkEveryDays: ({ 3: 91, 6: 182, 12: 365 } as Record<number, number>)[i.business?.talk_cadence_months ?? 3] ?? 91,
  };
}

export const STEP_STATUS_COLUMNS = 'step_key, status, snoozed_until, done_at, counselor_page_id';
export const ARTICLE_COLUMNS = 'id, title, status, due_date, priority, created_at';
export const LINK_COLUMNS = 'id, name, next_step_date, created_at';
export const BUSINESS_STEP_COLUMNS = 'lead_auto_reply_enabled, google_maps_url, service_plan, site_mode, connected_site_check, talk_cadence_months';

/**
 * Loads everything the step library reads, with any supabase-js client (the
 * admin's signed-in client, or the service role in an Edge Function). One
 * set of queries for Today's plan page and the weekly email.
 * `counselorId`: a counselor login (only their steps). `rankRows`: recent
 * rank checks (the admin uses fetchRankHistory; the email its own query).
 */
export type StepInquiryCounts = { openWithoutNextStep: number; clientsMissingSource: number };

/**
 * The two inquiry facts the steps use, from the name-free counts tables
 * (0103), never from inquiry rows. Contacted with no next step or follow-up
 * (now), and clients marked scheduled with no "how did you hear" in the last
 * 90 days. A counselor sees only their own.
 */
// deno-lint-ignore no-explicit-any
export async function loadStepInquiryCounts(db: any, counselorId: string | null): Promise<StepInquiryCounts> {
  const quarterAgoDay = new Date(Date.now() - 90 * DAY_MS).toISOString().slice(0, 10);
  let openQ = db.from('inquiry_open_counts').select('value').eq('metric', 'open_without_next_step');
  let missingQ = db.from('inquiry_daily_counts').select('value').eq('metric', 'clients_missing_source').gte('day', quarterAgoDay);
  if (counselorId) {
    openQ = openQ.eq('counselor_page_id', counselorId);
    missingQ = missingQ.eq('dimension', counselorId);
  }
  const [openRes, missingRes] = await Promise.all([openQ, missingQ.limit(5000)]);
  const sum = (res: { data: { value: number }[] | null }) => (res.data ?? []).reduce((n, r) => n + r.value, 0);
  return { openWithoutNextStep: sum(openRes), clientsMissingSource: sum(missingRes) };
}

// deno-lint-ignore no-explicit-any
export async function loadStepData(db: any, o: { counselorId: string | null; rankRows: Promise<RankRow[]> }): Promise<{
  facts: StepFacts;
  status: Map<string, StepStatusRow>;
  custom: CustomStepRow[];
}> {
  const isCounselor = Boolean(o.counselorId);
  const isFull = !isCounselor;
  const none = Promise.resolve({ data: [] as unknown[] });
  let counselorQ = db.from('pages').select('id, title, images, session_rate_usd, availability_status').eq('page_type', 'Counselor Profile').neq('status', 'archived').order('title');
  let caseQ = db.from('counselor_caseload').select('counselor_page_id, weekly_client_target, current_active_clients, full_caseload');
  if (o.counselorId) {
    counselorQ = counselorQ.eq('id', o.counselorId);
    caseQ = caseQ.eq('counselor_page_id', o.counselorId);
  }
  const [statusRes, counselorRes, caseRes, partnerRes, bizRes, reviewRes, articleRes, linkRes, kwRes, rankRows, inquiryCounts, customRes] = await Promise.all([
    db.from('marketing_step_status').select(STEP_STATUS_COLUMNS).limit(5000),
    counselorQ,
    caseQ,
    isFull ? db.from('referral_partners').select('id', { count: 'exact', head: true }).neq('status', 'inactive').is('archived_at', null) : Promise.resolve({ count: 0 }),
    db.from('business').select(BUSINESS_STEP_COLUMNS).maybeSingle(),
    isFull ? db.from('review_snapshots').select('recorded_on').order('recorded_on', { ascending: false }).limit(1) : none,
    isFull ? db.from('content_plan_items').select(ARTICLE_COLUMNS).in('status', ['idea', 'assigned']).limit(200) : none,
    isFull ? db.from('link_opportunities').select(LINK_COLUMNS).in('status', ['todo', 'in_progress']).eq('owner_party', 'practice').limit(200) : none,
    isFull ? db.from('target_keywords').select('id, keyword').eq('status', 'active') : none,
    isFull ? o.rankRows.catch(() => [] as RankRow[]) : Promise.resolve([] as RankRow[]),
    loadStepInquiryCounts(db, o.counselorId),
    db.from('marketing_custom_steps').select(CUSTOM_STEP_COLUMNS).neq('status', 'archived').order('created_at').limit(500),
  ]);
  if (customRes.error) console.warn('custom steps: not loaded', customRes.error.message);
  const facts = buildStepFacts({
    isCounselor,
    counselors: (counselorRes.data ?? []) as StepCounselor[],
    caseloads: (caseRes.data ?? []) as StepCaseload[],
    partnerCount: (partnerRes as { count?: number | null }).count ?? 0,
    business: (bizRes as { data: StepInput['business'] }).data,
    lastReviewLog: ((reviewRes.data ?? []) as { recorded_on: string }[])[0]?.recorded_on ?? null,
    articles: (articleRes.data ?? []) as StepInput['articles'],
    links: (linkRes.data ?? []) as StepInput['links'],
    kwNames: new Map(((kwRes.data ?? []) as { id: string; keyword: string }[]).map((k) => [k.id, k.keyword])),
    rankRows: rankRows as RankRow[],
    inquiryCounts,
  });
  const status = new Map(((statusRes.data ?? []) as StepStatusRow[]).map((r) => [r.step_key, r]));
  return { facts, status, custom: (customRes.data ?? []) as CustomStepRow[] };
}

/**
 * The practice's step for the week (the weekly email): their own top step
 * from the library and custom steps. People items (a waiting inquiry, a
 * partner due) aren't here: the email lists partners itself, and inquiries
 * get their own instant notice. Plus, on Done for You, what we're doing.
 */
export function weeklySteps(
  facts: StepFacts,
  status: Map<string, StepStatusRow>,
  custom: CustomStepRow[],
  fill?: { data: FillPlanData | null; partners: PlanPartner[]; lastContact: Map<string, string | null> }
): {
  step: Candidate | null;
  weDoing: Candidate[];
  weDone: PlanEntry[];
} {
  const pool = [...libraryCandidates(facts), ...customCandidates(custom, facts)];
  const plan = fill?.data ? buildFillPlan({ ...fill.data, ...facts.caseload }) : null;
  const month = plan ? planMonth({ plan, facts, status, custom, partners: fill!.partners, lastContact: fill!.lastContact }) : null;
  if (month?.outreach) pool.push(month.outreach);
  const rank = (owner: StepOwner) => applyPlan(rankSteps(forOwner(pool, owner), status, facts.today, facts.band), month?.actions ?? []);
  const step = rank('practice')[0] ?? null;
  const weDoing = rank('agency').slice(0, 3);
  const weekAgo = addDays(facts.today, -7);
  const weDone = forOwner(planEntries(facts, status, facts.today, custom), 'agency')
    .filter((e) => (e.state === 'done' || e.state === 'clear') && e.doneAt && e.doneAt.slice(0, 10) >= weekAgo)
    .slice(0, 3);
  return { step, weDoing, weDone };
}
