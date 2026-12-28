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
  // The other page kinds (approved 12/28/2026).
  'Location page': 'A page for one place you serve, like a city or a side of town. It helps people there find you, and it only works if it says something true about that place.',
  'Doorway page': 'A page that copies another one with only the city name changed. Google can rank pages like that lower, or leave them out of its results.',
  'Good Faith Estimate': 'A written estimate of what care will cost. Federal law gives it to people who pay on their own or don\'t use insurance, and asks practices to say so on their website.',
  'Superbill': 'A detailed receipt a client can send to their insurance company to ask for part of the cost back.',
  'Out-of-network': 'When a counselor doesn\'t have a contract with a client\'s insurance company. Some plans still pay back part of the cost.',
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

// The other page kinds, word for word from page-builder/copy/02-other-pages.md
// (approved by Luke 12/28/2026).
const aboutWhy: Record<string, SectionNote> = {
  why: { why: 'People trust a practice that knows why it\'s here.', change: 'The gap you saw and wanted to fill, in 2 or 3 short paragraphs.', leave: 'A list of dates. That\'s what Our history is for.', search: 'Say what your practice is, who it helps and where in the first two sentences.' },
  work: { why: 'It tells visitors what they can count on.', change: '3 to 5 short promises you keep every time, like "Choose your counselor, or let us match you."', leave: 'Promises about results.' },
  serve: { why: 'Visitors are checking whether you see people like them.', change: 'Ages, and whether you see individuals, couples or families.', leave: 'Everyone you could possibly help. Name who you see most.', search: 'Link to the service pages you mention.' },
  team: { why: 'People choose a person, not a practice.', change: 'The heading and one line above the cards.', leave: 'The cards. They fill in for you from each counselor\'s page.' },
  faith: { why: 'Some visitors are looking for it, and some are worried about it.', change: 'What faith looks like in your sessions, and what happens if a client doesn\'t want it.', leave: 'Pressure either way.' },
  history: { why: 'Years in one place are a reason to trust you.', change: 'How long you\'ve been here and who leads the practice.', leave: 'Every milestone. Two or three sentences is enough.' },
};
const aboutBelieve: Record<string, SectionNote> = {
  believe: { why: 'It\'s the reason people choose you, so it goes first.', change: 'Two or three beliefs, in words a client would use.', leave: 'Church or clinical terms without an explanation.', search: 'Say what your practice is, who it helps and where in the first two sentences.' },
  session: { why: 'A belief means more when visitors can picture it.', change: 'What a counselor would and wouldn\'t do in the room.', leave: 'Promises about results.' },
};
const servicesNotes: Record<string, SectionNote> = {
  services: { why: 'Visitors scan for their own situation.', change: 'The group headings, and the heading above them.', leave: 'The cards. Each one fills in from its service page, and new service pages show up here for you.', search: 'Each card links to its page, which helps Google find all of them.' },
  unsure: { why: 'Many visitors don\'t know what to call what they\'re going through.', change: 'One or two sentences telling them they don\'t have to know, and that you\'ll help them figure it out.', leave: 'A quiz or a checklist of symptoms.' },
  work: { why: 'What\'s the same no matter which service they pick.', change: '3 to 5 short points.', leave: 'Repeating your About page word for word.' },
  refer: { why: 'Being honest about your limits builds trust.', change: 'What you don\'t treat, and that you\'ll help them find someone who does.', leave: 'A long list.' },
};
const counselorsNotes: Record<string, SectionNote> = {
  team: { why: 'This is what they came for.', change: 'The heading and one line above the cards.', leave: 'The cards. They fill in from each counselor\'s page and settings.', search: 'Each card links to that counselor\'s page.' },
  choose: { why: 'Picking a stranger to talk to is hard. This makes it easier.', change: 'A need in a client\'s words, like "My teen won\'t talk to me", and the counselor who fits.', leave: 'Ranking your counselors. Every one should fit at least one need.' },
  faith: { why: 'It tells visitors whether every counselor works the same way with faith.', change: 'One short paragraph.', leave: '' },
  cost: { why: 'Rates can decide which counselor someone picks.', change: 'One line about paying, if you need it.', leave: 'The rates. They fill in from Counselor settings.' },
};
const locationNotes: Record<string, SectionNote> = {
  answer: { why: 'People want to know right away that you serve their area.', change: 'Who you help in this place and how they\'d meet with you, in 2 or 3 sentences.', leave: 'Facts about the city that have nothing to do with counseling.', search: 'Use the target search in the first sentence. AI assistants often quote this part.' },
  local: { why: 'It shows you know the area.', change: 'Something true only here: the drive, the neighborhoods you see clients from, parking after work.', leave: 'Anything you could paste onto another city\'s page.', search: 'Name nearby neighborhoods if clients really come from them.' },
  here: { why: 'It sends visitors to the right service.', change: 'The services people from this place ask for most, with a line on each.', leave: 'Every service you offer. The Services page does that.', search: 'Each line links to a service page.' },
  team: { why: 'People choose a person.', change: 'The heading and one line above the cards.', leave: 'The cards. They fill in for you.' },
  office: { why: 'A clear way in takes one worry away.', change: 'Landmarks and parking, the way you\'d tell a friend.', leave: 'The address and hours. They fill in from Business info.', search: 'Your address has to match your Google profile exactly. It does, because both come from Business info.' },
  format: { why: 'They need to know how they\'d meet with you.', change: 'What the drive is like, or how online sessions work.', leave: 'Where online is allowed. It fills in from your counselors\' license states.' },
  expect: { why: 'Not knowing what comes next stops people.', change: 'The first visit, in two or three sentences.', leave: 'Promises about results.' },
  cost: { why: 'Cost is one of the first questions.', change: 'One line about paying, if you need it.', leave: 'The price range. It fills in for you.' },
};
const locationsNotes: Record<string, SectionNote> = {
  places: { why: 'It sends visitors to the right page.', change: 'The heading and one line above the list.', leave: 'The list. It fills in from your location pages.' },
  formats: { why: 'The rules can be different in each state.', change: 'One line, if something needs explaining.', leave: 'Which states allow online. It fills in from your counselors\' licenses.' },
};
const feesNotes: Record<string, SectionNote> = {
  rates: { why: 'It\'s the question they came with.', change: 'One line under the list, like how long a session is.', leave: 'The rates. They fill in from Counselor settings, so every page shows the same number.', search: 'Clear prices help AI assistants answer "how much does counseling cost".' },
  lower: { why: 'Someone worried about money may leave without asking.', change: 'What you offer: a student counselor, a sliding scale, or a conversation about hardship.', leave: 'Options you can\'t always offer.' },
  insurance: { why: 'It\'s the second question almost everyone has.', change: 'Whether you bill insurance. If you don\'t, explain the superbill and what to ask their insurance company.', leave: 'Promises about what a plan will pay back.', search: 'Say yes or no in the first sentence.' },
  paying: { why: 'It removes small surprises later.', change: 'How and when people pay, and your cancellation policy.', leave: 'Legal wording. Plain sentences are enough.' },
  gfe: { why: 'Federal law asks you to post this for people who pay on their own.', change: 'A sentence of your own after the notice, if you want one.', leave: 'The notice. It stays on this page.' },
};
const contactNotes: Record<string, SectionNote> = {
  top: { why: 'They\'re ready, so nothing should be in the way.', change: 'The heading and one line of reassurance.', leave: 'Extra questions. Each one gives people a reason to stop.' },
  ways: { why: 'Some people would rather call.', change: 'When someone answers, and how soon you call back. Only what\'s true.', leave: 'Phone, email, address and hours. They fill in from Business info.', search: 'These match your Google profile, which helps Google trust them.' },
  next: { why: 'Knowing the next step makes pressing the button easier.', change: 'Three short steps, from sending the form to the first session.', leave: 'Times you can\'t keep.' },
  cost: { why: 'It saves them a question.', change: 'One line about paying, if you need it.', leave: 'The price range. It fills in for you.' },
  refer: { why: 'Someone may need care you don\'t offer.', change: 'What you don\'t treat, and that you\'ll help them find it.', leave: '' },
  crisis: { why: 'Someone in danger may land on this page.', change: 'Nothing here.', leave: 'The crisis line. It\'s always on this page.' },
};
const serviceCardNote: SectionNote = { why: 'This line shows under the service\'s name on your Services page, so visitors can tell your services apart.', change: 'One short line on who it\'s for.', leave: 'The name. It fills in from this page.' };

/** Questions and Request use the notes already approved for the homepage. */
const closing = { faq: homeStory.faq, request: homeStory.request };

export const SECTION_NOTES: Record<string, Record<string, SectionNote>> = {
  'home-story': { ...addOns, ...homeStory },
  'home-aida': {
    ...addOns, ...homeStory,
    interest: { why: 'Visitors unsure about counseling need to see what it can do for them.', change: 'What counseling helps with, in everyday words.', leave: 'Jargon.', search: 'Answer first: what your practice offers and where, in the first two sentences.' },
    desire: { why: 'Hope and trust make someone want to reach out.', change: 'Life after, your counselors, your training and colleagues who recommend you.', leave: 'Hype and promises.', search: 'Link each service you mention to its page.' },
  },
  'service-pas': {
    ...addOns, ...serviceShared, card: serviceCardNote,
    struggle: { why: 'Seeing their experience described tells visitors you understand.', change: 'Short lines in everyday words, like "You lie awake replaying the day."', leave: 'Diagnoses and checklists.', search: 'Use the target search in the first paragraph.' },
    'costs-them': { why: 'Naming what the struggle takes from them shows you get it.', change: 'Two or three gentle sentences: sleep, work, relationships.', leave: 'Scary or dramatic language. Name the cost; don\'t turn up the pain.' },
    help: { why: 'Once understood, they want to know what counseling looks like with you.', change: 'Your approach in plain words, short paragraphs.', leave: 'Long method histories.', search: 'Answer first: "We help with [problem] by ..." in the first sentence. Use a related search in this heading.' },
  },
  'service-bab': {
    ...addOns, ...serviceShared, card: serviceCardNote,
    now: { why: 'Starting where they are shows you see them.', change: 'A few honest lines about how things feel today.', leave: 'Blame. Many visitors feel they caused this.', search: 'Use the target search in the first paragraph.' },
    after: { why: 'A picture of something better is why they\'re searching.', change: 'Everyday moments that could be different.', leave: 'Promises. Write "imagine".' },
    bridge: { why: 'How counseling gets them there.', change: 'Your approach and what sessions focus on.', leave: 'Timelines.', search: 'Answer first in this section\'s first sentence. Use a related search in its heading.' },
  },
  'service-explain': {
    ...addOns, ...serviceShared, card: serviceCardNote,
    what: { why: 'Researchers want the answer first.', change: 'Two or three plain sentences: what it is and what it helps with.', leave: 'History and acronyms without explanation.', search: 'Answer first. This is the paragraph AI assistants are most likely to quote. Use the target search.' },
    feels: { why: 'Not knowing what happens is the biggest worry.', change: 'What the counselor does, what the client does, how long it takes.', leave: 'Promises about how many sessions.', search: 'Use a related search like "what does EMDR feel like" as the heading.' },
    helps: { why: 'Helps them see themselves in it.', change: 'The struggles it\'s used for, in everyday words.', leave: 'Claims it fixes everything.', search: 'Link to the service pages for those struggles.' },
    right: { why: 'Helps them decide, which builds trust.', change: 'Who it may not suit, and that you\'ll talk it through.', leave: 'Pressure.' },
  },
  // Same notes as the homepage's Story, focused on this one service.
  'service-story': {
    ...addOns, ...homeStory, ...serviceShared, card: serviceCardNote,
    struggle: { why: 'People reach out when they feel understood.', change: 'Short lines in clients\' own words about this struggle.', leave: 'Clinical terms.', search: 'Use the target search in the first paragraph.' },
    help: { why: 'Once understood, they want to know what counseling looks like with you.', change: 'Your approach in plain words, short paragraphs.', leave: 'Long method histories.', search: 'Answer first in this section\'s first sentence. Use a related search in its heading.' },
  },
  'about-why': { ...addOns, ...closing, ...aboutWhy },
  'about-believe': { ...addOns, ...closing, ...aboutWhy, ...aboutBelieve },
  'services-facing': { ...addOns, ...closing, ...servicesNotes },
  'services-who': { ...addOns, ...closing, ...servicesNotes },
  'counselors-choose': { ...addOns, ...closing, ...counselorsNotes },
  'location-fit': { ...addOns, ...closing, ...locationNotes },
  'locations-list': { ...addOns, ...closing, ...locationsNotes },
  'fees-clear': { ...addOns, ...closing, ...feesNotes },
  'contact-reach': { ...addOns, ...contactNotes },
  'profile-who': { ...addOns, ...profileShared },
  'profile-story': { ...addOns, ...profileShared },
};

/** In place of the framework cards on kinds with one structure (approved 12/28/2026). */
export const BUILT_TITLE = 'How this page is built';
/** In place of the layout cards on Locations overview, Fees and Contact. */
export const SITE_LAYOUT_NOTE = 'This page follows your homepage\'s layout, so your site looks like one site.';
export const LEGAL_NOTE = 'This page is one plain text, like a privacy policy. Have a lawyer review the wording.';
/** Location pages: the real reason for the page. */
export const LOCATION_REASONS = { office: 'We have an office here.', drive: 'People here drive to our office.', online: 'We see people here online.' } as const;

/** Words that fill in by themselves and can't be typed over (section E). */
export const GFE = {
  heading: 'Your right to a Good Faith Estimate',
  body: 'Under federal law, if you don\'t have insurance or you\'re paying on your own, you have the right to a Good Faith Estimate of what your care will cost. You can ask for one before you schedule, or at any time. Learn more at [cms.gov/nosurprises](https://www.cms.gov/nosurprises).',
};
export const CRISIS = {
  heading: 'If you\'re in crisis',
  body: 'Call or text **988** (Suicide & Crisis Lifeline), or call **911**. Please don\'t use this form in an emergency.',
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
