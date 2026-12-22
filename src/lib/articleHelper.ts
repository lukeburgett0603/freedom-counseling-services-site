// Article helper (half-done steps, piece 4; wording approved by Luke
// 2026-12-22, Counselor Marking Co./half-done-steps/copy/04-article-helper.md).
// Five plain questions turn a counselor's own answers into the first draft
// of an article. Two kinds: answer one search question, or teach about a
// topic. No AI. Answers save on content_plan_items.writing_answers (0107).
// Tests: npm run test:articles.

export type ArticleKind = 'answer' | 'teach';
export type KindAnswers = { opening?: string; q1?: string; q2?: string; q3?: string; q4?: string; q5?: string };
export type WritingAnswers = { kind?: ArticleKind; answer?: KindAnswers; teach?: KindAnswers };

export const QUESTION_KEYS = ['q1', 'q2', 'q3', 'q4', 'q5'] as const;

export const ARTICLE_KINDS: { value: ArticleKind; label: string; hint: string }[] = [
  {
    value: 'answer',
    label: 'Answer a question',
    hint: 'It answers one question people type into Google or ask an AI, like "How do I know if I need couples counseling?"',
  },
  {
    value: 'teach',
    label: 'Teach about a topic',
    hint: 'It explains a topic more broadly, like "Understanding grief in teens" or "What to expect in EMDR."',
  },
];

export const HELPER_INTRO =
  "Answer these the way you'd explain it in session. Short answers are fine. Your answers become the first draft, in order, under plain headings you can change.";
export const CLIENT_STORY_REMINDER = 'Write from what you see in general and how you work.';
export const PUT_IN_NOTE =
  "Adds your answers to the post with a heading for each. You'll still want to read it through, add anything you'd say out loud, and write the title and Google description.";
export const ALREADY_HAS_WORDS = 'Your post already has words in it. Add your answers below them, or replace them?';

type Question = { key: (typeof QUESTION_KEYS)[number]; question: string; heading: (practice: string) => string };

export const KIND_QUESTIONS: Record<ArticleKind, { opening: string; questions: Question[] }> = {
  answer: {
    opening: 'In two or three sentences, how would you answer it?',
    questions: [
      { key: 'q1', question: "What do people usually believe about this, and what's true instead?", heading: () => 'What people often get wrong' },
      { key: 'q2', question: 'What do you tell someone in their first session about it?', heading: () => 'What we talk about early on' },
      { key: 'q3', question: "What's one small thing they can try this week?", heading: () => 'One thing to try this week' },
      { key: 'q4', question: 'When should someone call a counselor about it?', heading: () => 'When to talk to a counselor' },
      { key: 'q5', question: 'What would you want them to know about how you work with it?', heading: (p) => `How ${p || 'we'} can help` },
    ],
  },
  teach: {
    opening: 'Who is this for, and why does it matter to them?',
    questions: [
      { key: 'q1', question: 'What is it, in plain words?', heading: () => 'What it is' },
      { key: 'q2', question: 'How does it show up in everyday life?', heading: () => 'How it shows up' },
      { key: 'q3', question: 'What helps? What would you teach someone in session?', heading: () => 'What helps' },
      { key: 'q4', question: 'When is it time to get more help?', heading: () => 'When to get more help' },
      { key: 'q5', question: 'What would you want them to know about how you work with it?', heading: (p) => `How ${p || 'we'} can help` },
    ],
  },
};

/** "Answer a question" when the content plan item has a question, otherwise "Teach about a topic". */
export function defaultKind(saved: WritingAnswers | null | undefined, targetQuestion: string | null | undefined): ArticleKind {
  if (saved?.kind === 'answer' || saved?.kind === 'teach') return saved.kind;
  return targetQuestion && targetQuestion.trim() ? 'answer' : 'teach';
}

/** The question an "Answer a question" article answers: the plan item's question, or its title. */
export function questionFor(targetQuestion: string | null | undefined, title: string): string {
  return (targetQuestion ?? '').trim() || title.trim();
}

const clean = (v: string | undefined) => (v ?? '').replace(/\r\n/g, '\n').trim();

/**
 * The answers as Markdown for the post editor: the opening first with no
 * heading (it sits right under the title), then one "##" section per
 * answered question, in order. Blank answers leave their section out.
 */
export function answersToMarkdown(kind: ArticleKind, answers: KindAnswers | undefined, practice: string): string {
  const a = answers ?? {};
  const parts: string[] = [];
  const opening = clean(a.opening);
  if (opening) parts.push(opening);
  for (const q of KIND_QUESTIONS[kind].questions) {
    const text = clean(a[q.key]);
    if (text) parts.push(`## ${q.heading(practice.trim())}\n\n${text}`);
  }
  return parts.join('\n\n');
}

export const hasAnyAnswer = (answers: KindAnswers | undefined) => Object.values(answers ?? {}).some((v) => clean(v));

export const wordCount = (text: string) => (text.trim().match(/\S+/g) ?? []).length;

// ---------- Search checks (notes while writing, not locks) ----------

export const OPENING_MAX_WORDS = 70;
export const TITLE_MAX_CHARS = 60;
export const OPENING_TOO_LONG =
  'Keep this to two or three sentences. Short, direct answers are the ones Google and AI assistants pick up. Say more in the sections below.';
export const TITLE_KEEP_QUESTION = "Keep the question's main words in the title. It's what people type into Google.";
export const TEACH_TITLE_HINT =
  "Use the topic's main words, then what the reader will learn. For example: Grief in teens: what it looks like and what helps.";
export const TITLE_TOO_LONG = 'Google cuts off long titles. Try to keep it under 60 characters.';

const STOP = new Set(
  'a an and are as at be but by can do does for from how i if in into is it its me my of on or our should so that the their them they this to was we what when where which who why will with you your about after before could would there here been being have has had not no yes'.split(
    ' '
  )
);

/** A question's main words: lower case, no small words, no punctuation. */
export function mainWords(text: string): string[] {
  const words = text.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g) ?? [];
  return [...new Set(words.filter((w) => w.length > 2 && !STOP.has(w)))];
}

// "counseling" and "counselor" share a start: compare the first five letters
// so small changes in word form still count.
const stem = (w: string) => w.slice(0, 5);

/** True when the title keeps at least two-thirds of the question's main words. */
export function titleKeepsQuestion(title: string, question: string): boolean {
  const need = mainWords(question);
  if (need.length === 0) return true;
  const have = new Set(mainWords(title).map(stem));
  const kept = need.filter((w) => have.has(stem(w))).length;
  return kept / need.length >= 2 / 3;
}

export function titleNotes(kind: ArticleKind | null, title: string, question: string): string[] {
  const notes: string[] = [];
  if (kind === 'answer' && title.trim() && question.trim() && !titleKeepsQuestion(title, question)) notes.push(TITLE_KEEP_QUESTION);
  if (title.trim().length > TITLE_MAX_CHARS) notes.push(TITLE_TOO_LONG);
  return notes;
}
