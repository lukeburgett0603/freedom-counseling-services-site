// Page Builder section notes, word for word from the approved wording
// (knowledge base page-builder/copy/01-frameworks-and-notes.md, sections A,
// B, D and E; approved by Luke 12/26/2026). Keyed by framework id and
// section id from src/designs/frameworks.ts. Real terms are allowed here
// with an ⓘ note (TERM_NOTES); StoryBrand is called "Story" and never named.
// Plain .ts so the admin's browser code can import it.

export interface SectionNote {
  why: string;
  change: string;
  leave: string;
  search?: string;
}

export const TERM_NOTES: Record<string, string> = {
  // Framework names on the cards (approved by Luke 12/27/2026).
  PAS: 'Problem, Agitate, Solve. Most marketers say "agitate", meaning turn up the pain. We don\'t. Our middle step names the cost gently, the way you would in a first session.',
  AIDA: 'Attention, Interest, Desire, Action: the four steps a visitor moves through before they reach out.',
  Story: 'The visitor is the hero, not you. They have a struggle, they meet a guide who understands, you give them a simple plan, and the page shows what life could look like after.',
  Framework: 'A proven order for a page\'s sections. Each one answers a visitor\'s questions in the order they tend to have them.',
  FAQ: 'Frequently asked questions. Short, direct answers to what people ask before they book. Google and AI assistants often quote them word for word.',
  Layout: 'How the sections look on the screen: where photos go, how wide the text is, what sits side by side. The framework decides what each section says; the layout decides how it looks.',
  'Above the fold': 'The part of the page someone sees before scrolling. People spend most of their time here, so it has to say who you help and what to do next.',
  'Call to action (CTA)': 'The one button you want visitors to press, like "Request an appointment".',
  Conversion: 'When a visitor takes the step you want, like sending the request form.',
  'Social proof': 'Signs that others trust you: your license, training, colleagues who recommend you, years in practice.',
  'Target search (keyword)': 'The search on Google you want this page to show up for, like "anxiety counseling Louisville".',
  'H1 / page headline': 'The big heading at the top. It\'s the first thing visitors and Google read. Say what help this is, who it\'s for, and where, like "Teen counseling in Louisville, KY". Put your target search first if it reads naturally. Keep it under about 10 words. Every page has exactly one.',
  'Small label above the headline': 'A short line in small capitals above the headline. Use it for one fact the headline doesn\'t say: how you meet ("In person and online"), who it\'s for ("For teens 12 to 18 and their parents"), or where ("Middletown office"). It\'s optional. Google reads it as ordinary text, so don\'t repeat your target search here.',
  'Small label above the name': 'A short line in small capitals above your name. Use it for your main specialties, like "Grief, trauma, anxiety". If you leave it empty, your license shows here from Counselor settings.',
  'H2 / section heading': 'The heading at the start of each section. Google and AI assistants use these to see the page\'s main points.',
  'Google title (title tag)': 'The blue link people click in Google\'s results.',
  'Google snippet (meta description)': 'The two lines under that link. They don\'t change your ranking, but they help people decide to click.',
  'Related searches': 'Other ways people search for the same thing, from Mangools data. Using a few in your headings helps Google match your page to more searches.',
  'Answer first': 'Answering the page\'s main question in the first few sentences. AI assistants quote the first clear answer they find.',
  'Structured data (schema)': 'Hidden labels that tell Google and AI assistants the facts: your license, prices, address, services. The platform writes them from your settings.',
  'Page speed': 'How fast the page appears on a phone. Slow pages lose visitors and rank lower, so every layout is built to load fast.',
  'Search collision (cannibalization)': 'Two of your pages aiming at the same search. Google picks one and often ranks both lower, so the platform won\'t allow it.',
  'Alt text': 'A short description of a photo, read aloud to people who can\'t see it and read by Google.',
};

export const TOP_INTRO = 'The top of the page follows the same rules on every page. It\'s the part people spend the most time on, so it has to answer two questions fast: am I in the right place, and what do I do next?';

/** Notes for each piece of the top of the page (section B). */
export const TOP_NOTES: Record<'headline' | 'eyebrow' | 'eyebrowProfile' | 'subhead' | 'button' | 'trust' | 'photo', SectionNote> = {
  eyebrow: { why: 'It answers a practical question before the visitor even reads the headline.', change: 'One fact, 2 to 6 words. Use · between two short facts.', leave: 'The headline\'s words, slogans, and full sentences. If there\'s nothing to add, leave it empty.', search: 'No search words needed here. They go in the headline.' },
  eyebrowProfile: { why: 'It tells visitors at a glance what you help with.', change: 'Your main specialties, like "Grief, trauma, anxiety".', leave: 'Your license. If you leave this empty, it shows here from Counselor settings.', search: 'No search words needed here. They go in your name and the line under it.' },
  headline: { why: 'Most visitors decide within seconds whether to keep reading.', change: 'Who you help and with what, using your target search, for example "Anxiety counseling in Louisville".', leave: 'Clever slogans. Clear beats clever here.', search: 'Your target search goes here, as close to the start as reads naturally.' },
  subhead: { why: 'It answers "why you?" right after "is this for me?"', change: 'One or two sentences in a client\'s words about what working with you is like.', leave: 'Lists of credentials. They come later.', search: 'Use a related search here if it fits naturally.' },
  button: { why: 'One clear next step gets more people to take it. Two buttons split their attention.', change: 'The words, if you like ("Request an appointment" works well).', leave: 'A second button beside it.' },
  trust: { why: 'A small fact under the button makes pressing it feel safe.', change: 'One line, like "Licensed in Kentucky · In person and online · Usually seen within a week". Only what\'s true.', leave: 'Ratings, review counts and client quotes. Counseling ethics rule them out.' },
  photo: { why: 'A real photo of a real person builds trust faster than words.', change: 'Pick a warm, well-lit photo of a counselor or your office.', leave: 'Stock photos of strangers.', search: 'Describe the photo in its alt text, like "Dana Ellis in her Anytown office".' },
};

const homeStory: Record<string, SectionNote> = {
  struggle: { why: 'People reach out when they feel understood.', change: '3 to 6 lines in clients\' own words, each linking to the right service.', leave: 'Clinical terms.', search: 'Each line links to a service page, which helps Google see your services.' },
  understanding: { why: 'Many visitors have been putting this off. Warmth lowers the fear.', change: 'A short, warm paragraph in your voice.', leave: 'Credentials and service lists.', search: 'Answer first: say plainly what your practice is and who it helps in the first sentence.' },
  team: { why: 'After feeling understood, they ask "can you help?"', change: 'Your counselors, your training, colleagues who recommend you.', leave: 'Client quotes and ratings.', search: 'Name your city here once.' },
  plan: { why: 'A simple plan makes the first step feel easy.', change: 'Three short steps.', leave: 'More than four steps.' },
  cost: { why: 'Cost is one of the first questions.', change: 'Insurance, sliding scale, superbills.', leave: 'The price range (it fills in from your rates).', search: 'Plain prices help AI assistants answer "how much does counseling cost near me".' },
  after: { why: 'A hopeful picture reminds them why they came.', change: 'Everyday moments that could be different.', leave: 'Promises. Write "imagine", never "you will".' },
  refer: { why: 'Honest limits build trust.', change: 'What you refer out and that you\'ll help them find care.', leave: 'A long list.' },
  faq: { why: 'Last doubts get answered before the form.', change: 'At least 3 real questions.', leave: 'Questions nobody asks.', search: 'Each question is a heading Google and AI assistants can read. Use the words people search.' },
  request: { why: 'Every button scrolls here.', change: 'A short, warm heading and one line of reassurance.', leave: 'Extra links.' },
};

const serviceShared: Record<string, SectionNote> = {
  team: { why: 'People choose a person, not a service.', change: 'Which counselors appear and one line on each.', leave: 'Photos and credentials (from Counselor settings).', search: 'The platform links each counselor\'s page for you.' },
  expect: { why: 'Not knowing what comes next stops people.', change: 'The first session, how long, how often.', leave: 'Promises about results or timelines.' },
  cost: { why: 'Cost decides a lot.', change: 'Insurance, sliding scale, superbills.', leave: 'The price range (fills in from the counselors listed).' },
  faq: { why: 'Last doubts.', change: 'At least 3 real questions with direct answers.', leave: 'Questions nobody asks.', search: 'Use the words people search. Related searches are suggested here.' },
  request: { why: 'One clear next step.', change: 'Heading and one line of reassurance. The crisis line wording is optional.', leave: 'Extra links.' },
};

const profileShared: Record<string, SectionNote> = {
  who: { why: 'The first question on a counselor page.', change: 'A few sentences on who you work with.', leave: 'Credentials here.', search: 'Name your city and main specialty once.' },
  how: { why: 'What sessions with you are like.', change: 'Your style, in words a client would use.', leave: 'Lists of every method.' },
  credentials: { why: 'Proof you\'re qualified.', change: 'Nothing here. It fills in from Counselor settings. Change it there and the page updates.', leave: '', search: 'The platform adds these facts to the page\'s structured data.' },
  practical: { why: 'Whether the details work for them.', change: 'Anything the settings don\'t cover, like parking or evening hours.', leave: 'Rate, availability, online (from Counselor settings).' },
  words: { why: 'Hearing your voice helps them imagine sitting with you.', change: 'A sentence or short story in your own words.', leave: 'Slogans or other people\'s quotes.' },
  story: { why: 'Hearing your voice helps them imagine sitting with you.', change: 'A sentence or short story in your own words.', leave: 'Slogans or other people\'s quotes.' },
  request: { why: 'They\'re close to deciding.', change: 'Heading and one line of reassurance.', leave: 'Extra links.' },
};

/** Add-on sections any framework may include (section D, last table). */
const addOns: Record<string, SectionNote> = {
  proof: { why: 'Signs others trust you make reaching out feel safer.', change: 'Credentials, years in practice, memberships, and colleagues who recommend you. Each colleague needs their name and role, and must have agreed to be quoted.', leave: 'Client testimonials, ratings, review counts.' },
  urgency: { why: 'Many people wait months before reaching out. A gentle reason to start now helps.', change: 'Real openings (filled in from your caseload), or what waiting can cost. The 988 crisis line always shows here.', leave: 'Countdowns, "only 2 spots left" unless it\'s true, guarantees, pressure.' },
  faith: { why: 'For many visitors this is a deciding question, so it gets a plain answer.', change: 'Say how faith can be part of this work and that it\'s never forced.', leave: 'Leave both boxes empty if faith isn\'t part of your practice; the section then won\'t show.' },
  facts: { why: 'Practical questions (online or in person, who it\'s for, how soon) come right after "is this for me?"', change: 'Two to four short, true facts, for example "Couples and individuals" or "Online across the state".', leave: 'Ratings, review counts and client quotes. Counseling ethics rule them out here.' },
  related: { why: 'Some visitors want to read more before they reach out. Articles keep them on your site.', change: 'The heading only.', leave: 'The list. It fills in from your articles on this topic.' },
  card: { why: 'This line shows on your card on the homepage, service pages and the counselors page.', change: 'One short line on who you help.', leave: 'Your photo and rate. They come from Counselor settings.' },
};

export const SECTION_NOTES: Record<string, Record<string, SectionNote>> = {
  'home-story': { ...addOns, ...homeStory },
  'home-aida': {
    ...addOns, ...homeStory,
    interest: { why: 'Visitors unsure about counseling need to see what it can do for them.', change: 'What counseling helps with, in everyday words.', leave: 'Jargon.', search: 'Answer first: what your practice offers and where, in the first two sentences.' },
    desire: { why: 'Hope and trust make someone want to reach out.', change: 'Life after, your counselors, your training and colleagues who recommend you.', leave: 'Hype and promises.', search: 'Link each service you mention to its page.' },
  },
  'service-pas': {
    ...addOns, ...serviceShared,
    struggle: { why: 'Seeing their experience described tells visitors you understand.', change: 'Short lines in everyday words, like "You lie awake replaying the day."', leave: 'Diagnoses and checklists.', search: 'Use the target search in the first paragraph.' },
    'costs-them': { why: 'Naming what the struggle takes from them shows you get it.', change: 'Two or three gentle sentences: sleep, work, relationships.', leave: 'Scary or dramatic language. Name the cost; don\'t turn up the pain.' },
    help: { why: 'Once understood, they want to know what counseling looks like with you.', change: 'Your approach in plain words, short paragraphs.', leave: 'Long method histories.', search: 'Answer first: "We help with [problem] by ..." in the first sentence. Use a related search in this heading.' },
  },
  'service-bab': {
    ...addOns, ...serviceShared,
    now: { why: 'Starting where they are shows you see them.', change: 'A few honest lines about how things feel today.', leave: 'Blame. Many visitors feel they caused this.', search: 'Use the target search in the first paragraph.' },
    after: { why: 'A picture of something better is why they\'re searching.', change: 'Everyday moments that could be different.', leave: 'Promises. Write "imagine".' },
    bridge: { why: 'How counseling gets them there.', change: 'Your approach and what sessions focus on.', leave: 'Timelines.', search: 'Answer first in this section\'s first sentence. Use a related search in its heading.' },
  },
  'service-explain': {
    ...addOns, ...serviceShared,
    what: { why: 'Researchers want the answer first.', change: 'Two or three plain sentences: what it is and what it helps with.', leave: 'History and acronyms without explanation.', search: 'Answer first. This is the paragraph AI assistants are most likely to quote. Use the target search.' },
    feels: { why: 'Not knowing what happens is the biggest worry.', change: 'What the counselor does, what the client does, how long it takes.', leave: 'Promises about how many sessions.', search: 'Use a related search like "what does EMDR feel like" as the heading.' },
    helps: { why: 'Helps them see themselves in it.', change: 'The struggles it\'s used for, in everyday words.', leave: 'Claims it fixes everything.', search: 'Link to the service pages for those struggles.' },
    right: { why: 'Helps them decide, which builds trust.', change: 'Who it may not suit, and that you\'ll talk it through.', leave: 'Pressure.' },
  },
  // Same notes as the homepage's Story, focused on this one service.
  'service-story': {
    ...addOns, ...homeStory, ...serviceShared,
    struggle: { why: 'People reach out when they feel understood.', change: 'Short lines in clients\' own words about this struggle.', leave: 'Clinical terms.', search: 'Use the target search in the first paragraph.' },
    help: { why: 'Once understood, they want to know what counseling looks like with you.', change: 'Your approach in plain words, short paragraphs.', leave: 'Long method histories.', search: 'Answer first in this section\'s first sentence. Use a related search in its heading.' },
  },
  'profile-who': { ...addOns, ...profileShared },
  'profile-story': { ...addOns, ...profileShared },
};

export const LAYOUT_INTRO = 'Pick how this section looks. Every option matches your site\'s colors and fonts and loads fast.';
/** The progress checklist beside the steps (approved by Luke 12/27/2026). */
export const PROGRESS_TITLE = 'Your progress';
export const PROGRESS_HINT = 'This fills in as you work through the steps. Red means something needs a fix before the page can go live.';
export const PROGRESS_GROUPS = { write: 'Write each section', google: 'Google and AI search', tips: 'Tips' } as const;
export const EXAMPLE_HINT = 'A made-up practice, shown in this layout. Your page uses your own words, photos and colors.';
export const PUBLISH_HEADER = 'Before this page goes live, we check that it will convert, show up on Google and AI search, and load fast.';
export const PUBLISH_OK = 'Everything checks out. Publish now? Your site updates in about 2 minutes, and you can bring back the last version anytime.';
/** Shown before switching the framework or layout of a page that's live (approved wording, section C). */
export const SWITCH_WARNING = 'This page is showing up on Google. Changing its framework or layout is fine, but rankings can move for a few weeks while Google re-reads it. Your words carry over where the sections match; anything that doesn\'t fit is set aside so you can bring it back.';
export const BRING_BACK = (date: string) => `Bring back the version from ${date}? Your current words are saved as a draft first.`;

/** Small label limits (approved 12/27/2026): a gentle warning, never a block. */
export const EYEBROW_MAX = 45;
const LABEL_SKIP = new Set(['and', 'or', 'the', 'a', 'an', 'in', 'of', 'for', 'to', 'with', 'at', 'on', 'by', 'our', 'your']);
const labelWords = (t: string) => (t.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !LABEL_SKIP.has(w));

/** The warning to show under the small label, or '' when it's fine. */
export function eyebrowWarning(label: string, headline: string): string {
  const words = labelWords(label);
  if (!words.length) return '';
  const head = new Set(labelWords(headline));
  const shared = words.filter((w) => head.has(w)).length;
  if (shared >= 2 && shared / words.length >= 0.6) return 'This repeats most of your headline. Try a fact the headline doesn\'t say.';
  if (label.trim().length > EYEBROW_MAX) return `This is long for a small label. Aim for under ${EYEBROW_MAX} characters.`;
  return '';
}
