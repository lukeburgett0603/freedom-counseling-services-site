// Plain-language guides for each section of a designed page, shown in
// "Your website" (components/PageBlocksEditor.astro) so a practice owner
// learns why the page is built in this order while they edit it (the
// platform teaches marketing: platform-ux/rules.md). Keyed by design id
// (src/designs/site.ts DESIGN_BLOCKS) and the section name used in that
// design's *.blocks.ts. A section without a guide still shows, just
// without the note. Plain .ts so the admin's client script can read it.
//
// Wording rules: practice-facing, plain words, no framework names, no
// em-dashes, no promised outcomes.

export interface SectionGuide {
  /** One line: what this section does for a visitor. Shown in the outline. */
  does: string;
  /** Why it sits here in the page's order. */
  why: string;
  /** What's worth changing. */
  change: string;
  /** What to leave alone. */
  leave: string;
}

/** Shown once above the outline, per design. */
export const PAGE_INTROS: Record<string, string> = {
  home:
    'Your homepage walks a visitor from "Is this the right place for me?" to "I\'ll ask for an appointment." Each section answers the next question they have, so the order stays the same. Open a section to change its words.',
  service:
    'A service page is for someone who already knows what they want help with, like anxiety or couples counseling. It shows them they\'re in the right place, explains how you help, answers cost and fit, then asks them to request a time. Open a section to change its words.',
  page:
    'This layout is used for pages like your counselors, fees, locations and about pages. Every section is optional: fill in the ones this page needs and the rest stay hidden. Open a section to change its words.',
  profile:
    'A counselor\'s page helps a visitor decide "is this the person I want to talk to?" It leads with who they help and their own words, then their training and practical details, and ends with a way to request them. Open a section to change its words.',
  contact:
    'People on this page have mostly decided to reach out. Its job is to make that easy and calm: the form first, other ways to reach you, then what happens after they send it. Open a section to change its words.',
  articles:
    'Your articles page lists everything you\'ve written. You can pick one article to feature at the top.',
  'ai-info':
    'This page is a plain fact sheet for AI assistants like ChatGPT, so they describe your practice correctly when someone asks about you. Facts only, no marketing. Open a section to change its words.',
};

export const SECTION_GUIDES: Record<string, Record<string, SectionGuide>> = {
  home: {
    'Top of page': {
      does: 'Tells a visitor in a few seconds who you help and where.',
      why: 'Most visitors decide within seconds whether to keep reading. The top has to answer "am I in the right place?" right away.',
      change: 'The line under the headline: say who you help and what makes you different, in words a client would use.',
      leave: 'The headline itself (Therapy Marketing Co. looks after it so the page keeps its place on Google).',
    },
    'Facts under the top': {
      does: 'Quick facts that answer practical questions before they\'re asked.',
      why: 'Right after "is this for me?", people want to know the basics: in person or online, location, how soon. Facts here keep them reading.',
      change: 'Keep each fact short and true: online and in person, the city, "usually seen the same week" if it\'s true.',
      leave: 'Ratings, review counts and client quotes. Counseling ethics rule them out here.',
    },
    'What brings you here': {
      does: 'Shows visitors their own struggle, in their own words.',
      why: 'People reach out when they feel understood. Seeing what they\'d actually say ("I can\'t turn my mind off") tells them they\'re in the right place, and each line links to the right service.',
      change: 'The lines: use phrases clients really say in a first session, one per service.',
      leave: 'Clinical terms. "Generalized anxiety disorder" reads like a chart; "I worry all the time" reads like them.',
    },
    'Reaching out': {
      does: 'Acknowledges that asking for help is hard.',
      why: 'Many visitors have been putting this off. A few warm sentences here lower the fear before you ask them to do anything.',
      change: 'A short, warm paragraph in your own voice.',
      leave: 'Credentials and a list of services. They come later on the page.',
    },
    Faith: {
      does: 'Explains how faith fits into counseling with you.',
      why: 'For many visitors this is a deciding question. Answering it plainly, early, helps both people looking for it and people unsure about it.',
      change: 'Say how faith is part of your work and that it\'s never forced.',
      leave: 'Leave every box empty if faith isn\'t part of your practice; the section then won\'t show.',
    },
    Counselors: {
      does: 'Introduces the people a visitor would actually meet.',
      why: 'Once someone feels understood, the next question is "who would I talk to?" Faces and names build trust.',
      change: 'The intro and the line under the cards.',
      leave: 'The cards themselves. They come from each counselor\'s own page, so update a counselor there.',
    },
    'Getting started': {
      does: 'Shows how simple the first steps are.',
      why: 'A visitor who\'s ready can still stall on "what happens next?" Three short steps make it feel easy.',
      change: 'Keep it to three or four steps, each a few words.',
      leave: 'Long explanations. Each step should take a second to read.',
    },
    'What it costs': {
      does: 'Answers the money question openly.',
      why: 'Cost is one of the first things people wonder about. Answering it on the page builds trust and saves calls from people it won\'t work for.',
      change: 'The note and text: insurance, sliding scale, superbills, whatever is true for you.',
      leave: 'The price range. It comes from your counselors\' rates and updates itself.',
    },
    'What could change': {
      does: 'Paints a picture of life after counseling.',
      why: 'After the practical questions, a hopeful picture reminds a visitor why they came.',
      change: 'Describe what could be different, in everyday moments.',
      leave: 'Promises. Write "imagine," never "you will."',
    },
    'When we refer out': {
      does: 'Says honestly who you may not be the right fit for.',
      why: 'Being clear about limits builds trust and means the people who reach out are a good fit.',
      change: 'Name what you refer out (for example, crisis care) and that you\'ll help them find the right place.',
      leave: 'A long list. Two or three plain sentences are enough.',
    },
    'Common questions': {
      does: 'Answers the questions people still have.',
      why: 'Last doubts get answered right before the request form.',
      change: 'The heading only.',
      leave: 'The questions themselves: they\'re edited under FAQs.',
    },
    'Request an appointment': {
      does: 'The one place to ask for an appointment.',
      why: 'By now a visitor has what they need to decide. Every "Request" button on the page scrolls here.',
      change: 'A short, warm heading and one line of reassurance.',
      leave: 'Extra choices or links here. One clear next step works best.',
    },
  },
  service: {
    'Top of page': {
      does: 'Confirms in seconds that this page is about what they need.',
      why: 'Someone who searched for help with something specific wants to know right away they found the right page.',
      change: 'The line under the headline: who this help is for and what it feels like to get it, in a client\'s words.',
      leave: 'The headline itself (Therapy Marketing Co. looks after it so the page keeps its place on Google).',
    },
    'Facts under the top': {
      does: 'Quick facts about this service.',
      why: 'Practical questions (online or in person, who it\'s for, how soon) come right after "is this for me?"',
      change: 'Two to four short, true facts, for example "Couples and individuals" or "Online across the state".',
      leave: 'Ratings, review counts and client quotes. Counseling ethics rule them out here.',
    },
    'You might be here because': {
      does: 'Names what the visitor may be going through.',
      why: 'Seeing their own experience described tells a visitor this page, and this practice, understand them.',
      change: 'Short lines in everyday words, like "You lie awake replaying the day."',
      leave: 'Diagnoses and checklists. This should read like recognition, not a screening form.',
    },
    'Main sections': {
      does: 'Explains how you help with this, in your own words.',
      why: 'Once they feel understood, visitors want to know what counseling for this actually looks like with you.',
      change: 'The headings and text: your approach, what sessions are like, who it helps. Plain words, short paragraphs.',
      leave: 'Faith, counselors and cost. They have their own sections further down.',
    },
    Faith: {
      does: 'Explains how faith fits into this kind of counseling.',
      why: 'For many visitors this is a deciding question, so it gets a plain answer.',
      change: 'Say how faith can be part of this work and that it\'s never forced.',
      leave: 'Leave both boxes empty if faith isn\'t part of your practice; the section then won\'t show.',
    },
    Counselors: {
      does: 'Shows who offers this service.',
      why: 'People choose a person, not a service. Faces and names make the next step feel real.',
      change: 'Which counselors appear, and one line on what each does in this area.',
      leave: 'Their photos and credentials. They come from each counselor\'s own page.',
    },
    'What to expect': {
      does: 'Describes the first sessions.',
      why: 'Not knowing what happens next keeps people from reaching out. A clear picture lowers that worry.',
      change: 'What the first session is like, how long it is, how often people usually come.',
      leave: 'Promises about how long it will take or what will change. Describe the process, not results.',
    },
    'What it costs': {
      does: 'Answers the money question for this service.',
      why: 'Cost decides a lot. Answering it here saves a phone call and builds trust.',
      change: 'Insurance, sliding scale, superbills, whatever is true for this service.',
      leave: 'The price range. It comes from the counselors listed and updates itself.',
    },
    'Good to know': {
      does: 'An optional note for anything that doesn\'t fit elsewhere.',
      why: 'Some services need one honest note, like an age limit or when you refer out.',
      change: 'Use it only if this service needs it. Leave it empty and it won\'t show.',
      leave: 'Sales lines. If it isn\'t useful to know, leave it out.',
    },
    'Common questions': {
      does: 'Answers the questions people still have.',
      why: 'Last doubts get answered right before the request form.',
      change: 'The heading only.',
      leave: 'The questions themselves: they\'re edited under FAQs.',
    },
    'Related articles': {
      does: 'Links to articles on this topic.',
      why: 'Some visitors want to read more before they reach out. Articles keep them on your site.',
      change: 'The heading only.',
      leave: 'The list. It fills in from your articles on this topic.',
    },
    'Request an appointment': {
      does: 'The one place to ask for an appointment.',
      why: 'By now a visitor has what they need to decide. Every "Request" button on the page scrolls here.',
      change: 'A short, warm heading and one line of reassurance. The crisis line wording is optional.',
      leave: 'Extra choices or links here. One clear next step works best.',
    },
  },
  page: {
    'Top of page': {
      does: 'Tells a visitor in a few seconds what this page is for.',
      why: 'Most visitors decide within seconds whether to keep reading.',
      change: 'The line under the headline, and whether your counselors\' photos show beside it.',
      leave: 'The headline itself (Therapy Marketing Co. looks after it so the page keeps its place on Google).',
    },
    'Facts under the top': {
      does: 'Quick facts right under the headline.',
      why: 'A few short facts answer practical questions before a visitor starts reading.',
      change: 'Two to four short, true facts, or leave it empty.',
      leave: 'Ratings, review counts and client quotes. Counseling ethics rule them out here.',
    },
    Links: {
      does: 'Cards that send visitors to the right next page.',
      why: 'Pages like "Services" or a location page help people find the page that fits them. Clear cards make that one click.',
      change: 'Each card\'s title and one line on who that page is for.',
      leave: 'Long descriptions. One line per card is enough.',
    },
    'Second links': {
      does: 'A second group of cards, if the page needs one.',
      why: 'Useful when a page points to two kinds of pages, like services and approaches.',
      change: 'Same as the first group. Leave it empty if one group is enough.',
      leave: 'Repeating the first group\'s links.',
    },
    'Help choosing': {
      does: 'Matches what a visitor needs to the right counselor or service.',
      why: 'Many people don\'t know who to pick. "If you need this, start here" makes the choice easy.',
      change: 'Each line: a need in a client\'s words, then who fits it.',
      leave: 'Clinical terms. Write the need the way a client would say it.',
    },
    'Main sections': {
      does: 'The main text of the page.',
      why: 'This is where the page answers the question it\'s about, like fees or what a location offers.',
      change: 'The headings and text. Short paragraphs, plain words, one idea per section.',
      leave: 'Repeating what the cards or facts already say.',
    },
    'More sections': {
      does: 'Text that comes after the counselor cards.',
      why: 'Some details make more sense once a visitor has seen who they\'d work with.',
      change: 'Optional. Use it for anything that belongs lower on the page.',
      leave: 'The main point of the page. That goes higher up, in Main sections.',
    },
    Faith: {
      does: 'Explains how faith fits into counseling with you.',
      why: 'For many visitors this is a deciding question, so it gets a plain answer.',
      change: 'Say how faith can be part of counseling and that it\'s never forced.',
      leave: 'Leave both boxes empty if faith isn\'t part of your practice. The section then won\'t show.',
    },
    Counselors: {
      does: 'Shows your counselors\' cards: photo, name and rate.',
      why: 'People choose a person, not a page. Faces and names make the next step feel real.',
      change: 'Pick where the cards go, then write the title and one line above them.',
      leave: 'The cards themselves. They fill in from each counselor\'s own page.',
    },
    Rates: {
      does: 'Lists every counselor\'s rate.',
      why: 'Cost is one of the first things people wonder about. Showing it openly builds trust.',
      change: 'The title, and one line below the list.',
      leave: 'The rates. They fill in from Counselor settings.',
    },
    Office: {
      does: 'Shows where you are and how to find you.',
      why: 'Someone coming for the first time is often nervous. Clear directions take away one worry.',
      change: 'The title, and the directions: parking, the entrance, nearby roads.',
      leave: 'Your address and hours. They fill in from Business info.',
    },
    'What to expect and cost': {
      does: 'Explains the first visit and how paying works.',
      why: 'People hold back when they don\'t know what happens next or what it costs.',
      change: 'What the first session is like, and how insurance or payment works.',
      leave: 'The price range. It fills in from your counselors\' rates.',
    },
    'Good to know': {
      does: 'An optional note.',
      why: 'One honest note, like who you refer elsewhere, helps people trust the rest of the page.',
      change: 'Use it only if this page needs it. Leave it empty and it won\'t show.',
      leave: 'Anything already said higher up.',
    },
    'Common questions': {
      does: 'Answers the questions people still have.',
      why: 'Last doubts get answered right before the request form.',
      change: 'The heading only.',
      leave: 'The questions. They\'re written under Common questions, further down this screen.',
    },
    'Request an appointment': {
      does: 'The one place to ask for an appointment.',
      why: 'By now a visitor has what they need to decide. Every "Request" button on the page scrolls here.',
      change: 'A short, warm heading and one line of reassurance.',
      leave: 'Extra choices or links here. One clear next step works best.',
    },
  },
  profile: {
    'Card on other pages': {
      does: 'The short version of this counselor shown on other pages.',
      why: 'Service pages and the counselors page show a small card. One clear line helps a visitor pick who to click.',
      change: 'One line on who they help, in plain words.',
      leave: 'A list of every specialty. Pick the one or two they\'re best known for.',
    },
    'Top of page': {
      does: 'Tells a visitor who this counselor helps.',
      why: 'The first question on a counselor\'s page is "could they help someone like me?"',
      change: 'A sentence or two on who they work with and how it feels to work with them.',
      leave: 'Credentials and degrees here. They appear on the page already.',
    },
    'Their words': {
      does: 'One sentence in the counselor\'s own voice.',
      why: 'Hearing how someone talks helps a visitor imagine sitting with them.',
      change: 'Something they\'d really say to a new client. Warm and natural.',
      leave: 'Slogans or quotes from someone else.',
    },
    'Specialties and approaches': {
      does: 'Lists what they help with and the methods they use.',
      why: 'Visitors scan for their concern. A short list is easy to check.',
      change: 'Specialties in plain words; approaches by their usual names.',
      leave: 'Approaches they aren\'t trained in. List only what\'s true.',
    },
    'Main sections': {
      does: 'Their story and how they work.',
      why: 'After the quick facts, some visitors want to know the person: why they do this and what sessions are like.',
      change: 'The headings and text. Write to the client, not about credentials.',
      leave: 'Long résumés. A few short sections read better.',
    },
    Faith: {
      does: 'How faith fits into their work.',
      why: 'For many visitors this is a deciding question, so it gets a plain answer.',
      change: 'Say how faith can be part of sessions and that it\'s never forced.',
      leave: 'Leave both boxes empty if faith isn\'t part of this counselor\'s work; the section then won\'t show.',
    },
    'Practical details': {
      does: 'The practical facts: availability, formats, fees.',
      why: 'Once someone likes a counselor, they need to know if the details work for them.',
      change: 'When they see clients, in person or online, and any limits.',
      leave: 'Their rate. It comes from their counselor settings and updates itself.',
    },
    'Request an appointment': {
      does: 'The place to ask for this counselor.',
      why: 'A visitor who has read this far is close to deciding. Make the next step easy.',
      change: 'A short, warm heading and one line of reassurance.',
      leave: 'Extra links or choices here. One clear next step works best.',
    },
  },
  contact: {
    'Top of page': {
      does: 'Welcomes people who are ready to reach out.',
      why: 'Reaching out can feel like a big step. A calm, kind line helps.',
      change: 'One line that tells them what to do and that you\'ll reply soon.',
      leave: 'A long welcome. They came to reach you, so keep it short.',
    },
    Form: {
      does: 'The request form.',
      why: 'This is the main way people reach you, so it comes first.',
      change: 'The heading and the line beside the form.',
      leave: 'Promises about how fast you reply unless you always meet them.',
    },
    'Other ways to reach us': {
      does: 'Phone and directions, for people who prefer them.',
      why: 'Some people would rather call. Make that easy too.',
      change: 'The heading and how to find you: parking, entrance, suite.',
      leave: 'Your address and phone. They come from Business info.',
    },
    'What happens next': {
      does: 'Explains what happens after they send the form.',
      why: 'Knowing what comes next makes sending the form feel safe.',
      change: 'The steps (who replies, a short call, the first session) and the cost note.',
      leave: 'Long explanations. Each step should take a second to read.',
    },
    'Good to know': {
      does: 'An optional note.',
      why: 'Useful for one honest note, like a waitlist or crisis information.',
      change: 'Use it only if needed. Leave it empty and it won\'t show.',
      leave: 'Anything that repeats the steps above.',
    },
  },
  articles: {
    'Featured article': {
      does: 'Picks the article shown first.',
      why: 'Featuring your most helpful article gives new visitors a good place to start.',
      change: 'Pick one article, or let the newest one show first.',
      leave: 'The list of articles. It fills in on its own.',
    },
  },
  'ai-info': {
    About: {
      does: 'What the practice is, in two or three sentences.',
      why: 'AI assistants repeat what they read. Plain facts here help them describe you correctly.',
      change: 'Who you are, where, and who you help.',
      leave: 'Marketing language. Facts only.',
    },
    'Who we see': {
      does: 'Who you work with.',
      why: 'When someone asks an assistant "who helps teens near me?", this is what it checks.',
      change: 'One line each: ages, individuals, couples, families.',
      leave: 'Groups you don\'t actually see.',
    },
    Sessions: {
      does: 'Where sessions happen.',
      why: 'Assistants often get online versus in person wrong. Say it plainly.',
      change: 'In person, online, and any limits, like which states online sessions are for.',
      leave: 'Anything that isn\'t true for every counselor, unless you say who it applies to.',
    },
    Fees: {
      does: 'Fees and insurance.',
      why: 'Cost is a common question people ask assistants.',
      change: 'Fees, reduced-fee options, insurance or out-of-network.',
      leave: 'The {rate_range} placeholder. It fills in your current range.',
    },
    Faith: {
      does: 'How faith is offered, if it is.',
      why: 'Helps assistants answer "Christian counselor near me" correctly.',
      change: 'Only if faith is part of the practice.',
      leave: 'Leave it blank if faith isn\'t part of your practice.',
    },
    'Getting started': {
      does: 'How to request an appointment.',
      why: 'Assistants pass this on to someone ready to reach out.',
      change: 'How to request a time and how soon people are usually seen.',
      leave: 'Timelines you can\'t always meet.',
    },
    Limits: {
      does: 'What you don\'t offer.',
      why: 'Clear limits keep assistants from sending you people you can\'t help.',
      change: 'Services, ages or care you don\'t offer, like crisis care or medication.',
      leave: 'Anything that sounds like a sales line.',
    },
    'Describing us': {
      does: 'A few things an assistant should keep in mind.',
      why: 'This is your chance to correct common mix-ups.',
      change: 'A few plain sentences of fact.',
      leave: 'Promises about results.',
    },
  },
};
