// Talk Builder, phase 1: plan and outline (approved by Luke 2026-12-21;
// Counselor Marking Co./talk-builder/plan.md and
// talk-builder/copy/01-plan-and-outline.md). Everything the Talks screen
// (admin/talks.astro) and its tests need that isn't the screen itself:
// the structures, how minutes scale to a talk's length, the opening and
// closing written from the Plan, the time and takeaway checks, and the
// fixed handout wording. Table: 0106_talks.sql.

export type TalkStatus = 'idea' | 'asked' | 'booked' | 'given';

export const TALK_STATUSES: { value: TalkStatus; label: string; filter: string }[] = [
  { value: 'idea', label: 'Idea', filter: 'Ideas' },
  { value: 'asked', label: 'Asked the host', filter: 'Asked the host' },
  { value: 'booked', label: 'Booked', filter: 'Booked' },
  { value: 'given', label: 'Given', filter: 'Given' },
];
export const talkStatusLabel = (v: string) => TALK_STATUSES.find((s) => s.value === v)?.label ?? v;

export const TALK_LENGTHS = [20, 30, 45, 60, 90];

export const TALK_AUDIENCES: { value: string; label: string }[] = [
  { value: 'parents', label: 'Parents' },
  { value: 'teachers', label: 'Teachers and school staff' },
  { value: 'church', label: 'Church members' },
  { value: 'employees', label: 'Employees' },
  { value: 'students', label: 'Students' },
  { value: 'professionals', label: 'Professionals' },
  { value: 'public', label: 'The general public' },
  { value: 'other', label: 'Someone else' },
];
export const audienceLabel = (value: string, other?: string | null) =>
  value === 'other' ? (other?.trim() || 'Someone else') : TALK_AUDIENCES.find((a) => a.value === value)?.label ?? value;

// Learning objectives show on their own for these; others turn them on.
export const OBJECTIVE_AUDIENCES = new Set(['teachers', 'professionals']);
// "Answer first" is marked Suggested for these.
export const ANSWER_FIRST_AUDIENCES = new Set(['teachers', 'employees', 'professionals']);
export const MAX_OBJECTIVES = 4;
export const MAX_TAKEAWAYS = 3;

export const TALK_QUESTIONS = [
  { key: 'believe', label: 'What do they already believe or do about this?' },
  { key: 'remember', label: "What's the one thing you want them to remember?" },
  { key: 'monday', label: 'What should they do differently on Monday?' },
  { key: 'pushback', label: 'What pushback do you expect, or what do they worry you\'ll say?' },
  { key: 'include', label: 'Did the host ask you to include or avoid anything?' },
] as const;
export type TalkAnswers = Partial<Record<(typeof TALK_QUESTIONS)[number]['key'], string>>;

export const HOST_REQUEST_REMINDER = "Don't include anything about a client here. This box is for what the host asked for.";
export const MADE_UP_EXAMPLE_NOTE = 'A made-up example, built from common patterns. Never a real client, and never a mix of details someone could recognize.';

export type SectionKind = 'opening' | 'closing' | 'example' | 'body';
export type TalkSection = {
  id: string;
  kind: SectionKind;
  title: string;
  minutes: number;
  points: string;
  one_line: string;
  sources: string;
  takeaway: boolean;
};

type StarterSection = { title: string; share: number; kind?: SectionKind };
export type TalkStructure = { key: string; name: string; description: string; sections: StarterSection[] };

export const TALK_STRUCTURES: TalkStructure[] = [
  {
    key: 'what-helps',
    name: "What's happening and what helps",
    description: 'A clear path from the problem to what to do about it.',
    sections: [
      { title: 'Opening', share: 10, kind: 'opening' },
      { title: "What's happening", share: 20 },
      { title: 'Why it happens', share: 20 },
      { title: 'What helps', share: 30 },
      { title: 'When to get more help', share: 10 },
      { title: 'Closing and questions', share: 10, kind: 'closing' },
    ],
  },
  {
    key: 'answer-first',
    name: 'Answer first',
    description: 'Give your answer up front, then three points that back it up. Good for teachers, staff trainings and employers.',
    sections: [
      { title: 'Opening: where things stand, what changed, the question', share: 10, kind: 'opening' },
      { title: 'The answer in one sentence', share: 5 },
      { title: 'Point 1', share: 20 },
      { title: 'Point 2', share: 20 },
      { title: 'Point 3', share: 20 },
      { title: 'Recap', share: 5, kind: 'closing' },
      { title: 'What to do on Monday', share: 10 },
      { title: 'Questions', share: 10 },
    ],
  },
  {
    key: 'myth-fact',
    name: 'Myth and fact',
    description: "Take on three things people believe, and what's true instead.",
    sections: [
      { title: 'Opening', share: 10, kind: 'opening' },
      { title: 'Myth 1 and the fact', share: 20 },
      { title: 'Myth 2 and the fact', share: 20 },
      { title: 'Myth 3 and the fact', share: 20 },
      { title: 'What to do instead', share: 15 },
      { title: 'Closing and questions', share: 15, kind: 'closing' },
    ],
  },
  {
    key: 'three-tools',
    name: 'Three practical tools',
    description: 'Teach three things they can use this week.',
    sections: [
      { title: 'Opening', share: 10, kind: 'opening' },
      { title: 'Why this matters', share: 15 },
      { title: 'Tool 1', share: 20 },
      { title: 'Tool 2', share: 20 },
      { title: 'Tool 3', share: 20 },
      { title: 'Closing and questions', share: 15, kind: 'closing' },
    ],
  },
  {
    key: 'made-up-example',
    name: 'Walk through a made-up example',
    description: 'Follow one made-up person from first signs to getting help.',
    sections: [
      { title: 'Opening', share: 10, kind: 'opening' },
      { title: 'Meet the example', share: 15, kind: 'example' },
      { title: 'What was going on', share: 20 },
      { title: 'What helped', share: 25 },
      { title: 'What you can do', share: 15 },
      { title: 'Closing and questions', share: 15, kind: 'closing' },
    ],
  },
  {
    key: 'mostly-questions',
    name: 'Mostly questions',
    description: 'A short teach, then a long time for their questions.',
    sections: [
      { title: 'Opening', share: 10, kind: 'opening' },
      { title: 'Short teach', share: 30 },
      { title: 'Questions and answers', share: 50 },
      { title: 'Closing', share: 10, kind: 'closing' },
    ],
  },
  {
    key: 'blank',
    name: 'Start blank',
    description: 'Just an opening and a closing.',
    sections: [
      { title: 'Opening', share: 10, kind: 'opening' },
      { title: 'Closing', share: 10, kind: 'closing' },
    ],
  },
];
export const structureByKey = (key: string | null | undefined) => TALK_STRUCTURES.find((s) => s.key === key) ?? null;

export const newSectionId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `s${Math.random().toString(36).slice(2)}`;

export const blankSection = (title = 'New section', minutes = 5): TalkSection => ({
  id: newSectionId(),
  kind: 'body',
  title,
  minutes,
  points: '',
  one_line: '',
  sources: '',
  takeaway: false,
});

// Whole minutes, at least 1 each, from a share of the talk's length.
export const minutesFor = (share: number, length: number) => Math.max(1, Math.round((share * length) / 100));

// Splits a total into whole minutes by share (at least 1 each) so they add
// up exactly: rounding each one alone can run a fresh outline over time.
export function allocateMinutes(shares: number[], total: number): number[] {
  const sum = shares.reduce((n, x) => n + x, 0) || 1;
  const raw = shares.map((x) => (x * total) / sum);
  const out = raw.map((r) => Math.max(1, Math.floor(r)));
  let left = total - out.reduce((n, x) => n + x, 0);
  const order = raw.map((r, i) => ({ i, rem: r - Math.floor(r) })).sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) out[order[k].i]++;
  for (let k = order.length - 1; left < 0 && k >= 0; k--) if (out[order[k].i] > 1) (out[order[k].i]--, left++);
  return out;
}

export function sectionsFromStructure(key: string, length: number, words: OpeningInput): TalkSection[] {
  const s = structureByKey(key);
  if (!s) return [];
  const shareTotal = s.sections.reduce((n, x) => n + x.share, 0);
  const minutes = allocateMinutes(s.sections.map((x) => x.share), Math.max(s.sections.length, Math.round((shareTotal * length) / 100)));
  return s.sections.map((st, i) => ({
    ...blankSection(st.title, minutes[i]),
    kind: st.kind ?? 'body',
    points: st.kind === 'opening' ? buildOpening(words) : st.kind === 'closing' ? buildClosing(words) : '',
  }));
}

// Make another version with a new length: every section keeps its share
// of the old total.
export function rescaleSections(sections: TalkSection[], fromLength: number, toLength: number): TalkSection[] {
  if (!fromLength || fromLength === toLength || !sections.length) return sections.map((s) => ({ ...s }));
  const current = sections.reduce((n, s) => n + (Number(s.minutes) || 0), 0);
  const minutes = allocateMinutes(sections.map((s) => Number(s.minutes) || 1), Math.max(sections.length, Math.round((current * toLength) / fromLength)));
  return sections.map((s, i) => ({ ...s, minutes: minutes[i] }));
}

export type OpeningInput = {
  counselorName?: string | null;
  practice?: string | null;
  host?: string | null;
  title?: string | null;
  answers?: TalkAnswers;
};

const clean = (v?: string | null) => (v ?? '').trim().replace(/[.\s]+$/, '');
// "Teens and screens: for parents" talks about "teens and screens".
const topicOf = (title?: string | null) => {
  const t = clean(title).split(':')[0].trim();
  return t ? t.charAt(0).toLowerCase() + t.slice(1) : '[your topic]';
};

export function buildOpening(w: OpeningInput): string {
  const name = clean(w.counselorName) || '[your name]';
  const practice = clean(w.practice) || '[your practice]';
  const host = clean(w.host);
  const lines = [`Hi, I'm ${name}, a counselor at ${practice}.${host ? ` ${host} asked me to talk with you about ${topicOf(w.title)}.` : ` I'm here to talk with you about ${topicOf(w.title)}.`}`];
  const believe = clean(w.answers?.believe);
  // A note to speak from, not a sentence: answers to "What do they already
  // believe or do?" rarely fit inside a fixed sentence.
  if (believe) lines.push(`[Start from what they already believe or do: ${believe.replace(/[.\s]+$/, '')}.]`);
  return lines.join(' ');
}

export function buildClosing(w: OpeningInput): string {
  const remember = clean(w.answers?.remember);
  const monday = clean(w.answers?.monday);
  const lines: string[] = [];
  if (remember) lines.push(`If you remember one thing today, let it be this: ${remember}.`);
  if (monday) lines.push(`This week, try ${monday.charAt(0).toLowerCase() + monday.slice(1)}.`);
  lines.push("Thank you for having me. I'm happy to take questions.");
  return lines.join(' ');
}

export const totalMinutes = (sections: TalkSection[]) => sections.reduce((n, s) => n + (Number(s.minutes) || 0), 0);

export type TimeCheck = { state: 'over' | 'under' | 'fits'; total: number; message: string };
export function timeCheck(sections: TalkSection[], length: number): TimeCheck {
  const total = totalMinutes(sections);
  const diff = total - length;
  if (diff > 0) return { state: 'over', total, message: `This runs ${diff} minute${diff === 1 ? '' : 's'} over your ${length}-minute slot. Trim a section or shorten a talking point.` };
  if (diff < -5) return { state: 'under', total, message: `You have ${-diff} minutes to spare. Add to a section or leave more time for questions.` };
  return { state: 'fits', total, message: 'Fits your time.' };
}

export const takeawaySections = (sections: TalkSection[]) => sections.filter((s) => s.one_line.trim());
export const chosenTakeaways = (sections: TalkSection[]) => sections.filter((s) => s.takeaway && s.one_line.trim()).map((s) => s.one_line.trim());
export function takeawayWarning(sections: TalkSection[]): string | null {
  const n = chosenTakeaways(sections).length;
  const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  return n > MAX_TAKEAWAYS ? `Three is easier to remember than ${words[n] ?? n}. Pick your best three.` : null;
}

const VAGUE_VERBS = ['understand', 'know', 'learn', 'appreciate'];
// "Understand" is hard to see or measure: returns the word, or null.
export function vagueObjectiveVerb(objective: string): string | null {
  const first = objective.trim().toLowerCase().replace(/^to\s+/, '').split(/[\s,.]+/)[0] ?? '';
  const hit = VAGUE_VERBS.find((v) => first === v || first === `${v}s`);
  return hit ? first : null;
}
export const vagueObjectiveMessage = (word: string) =>
  `"${word.charAt(0).toUpperCase() + word.slice(1)}" is hard to see or measure. Try a verb you could watch someone do: name, describe, explain, list, use, practice.`;

// Fixed on every handout (approved by Luke 2026-12-21).
export const HANDOUT_REACH_OUT = [
  "It's been more than two weeks and it isn't easing.",
  "It's getting in the way of work, school, sleep or relationships.",
  "You're using alcohol, food, screens or something else to get through it.",
  'People close to you have said they\'re worried.',
];
export const HANDOUT_CRISIS = 'Call or text 988, the Suicide and Crisis Lifeline, any time. In an emergency, call 911.';

// The sections' sources, one per line, without repeats.
export function referencesFrom(sections: TalkSection[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of sections)
    for (const line of s.sources.split('\n').map((l) => l.trim()).filter(Boolean)) {
      const k = line.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        out.push(line);
      }
    }
  return out;
}

export type HandoutData = {
  title: string;
  byline: string;
  takeaways: string[];
  try_this: string;
  references: string[];
  page_slug: string | null;
};

// The handout as built from the talk. Once the counselor edits it, the
// edited copy is saved on the talk (talks.handout) and used instead, until
// "Refresh from my talk".
export function handoutFromTalk(t: {
  title: string;
  presenter_name: string | null;
  presenter_credentials: string | null;
  practice: string;
  sections: TalkSection[];
  answers: TalkAnswers;
}): HandoutData {
  const who = [clean(t.presenter_name), clean(t.presenter_credentials)].filter(Boolean).join(', ');
  return {
    title: t.title.trim() || 'Untitled talk',
    byline: [who, t.practice].filter(Boolean).join(' · '),
    takeaways: chosenTakeaways(t.sections).slice(0, 5),
    try_this: (t.answers.monday ?? '').trim(),
    references: referencesFrom(t.sections),
    page_slug: null,
  };
}

// Writing help marks a research claim it can't source this way
// (talk-assist, supabase/functions/_shared/talkRules.ts).
export const NEEDS_SOURCE = '[Needs a source]';
