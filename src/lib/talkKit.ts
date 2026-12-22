// Talk kit (half-done steps, piece 3; wording approved by Luke 2026-12-21:
// Counselor Marking Co./half-done-steps/copy/03-talk-kit.md). The small
// part of giving a community talk: the rules, who to ask, and the host
// emails (in outreachKit.ts). Building and giving the talk itself is the
// Talk Builder, its own project (talk-builder/plan.md).
//
// Shown from the "Plan a talk" button on Referral partners (also ?talk=1,
// the link on the "Plan your next talk" step).

export const TALK_INTRO =
  'A free talk lets a room of people meet you before they ever need a counselor, and the person who invited you often becomes a referral partner. Pick a topic you know well or care about (many hosts will tell you what they want covered), then pick a host below and send the request from their partner page.';

export const TALK_RULES: { lead: string; text: string }[] = [
  { lead: "Never tell a client's story,", text: 'even with details changed. Use general examples ("Many parents tell me...") instead.' },
  {
    lead: "It's a talk, not a session.",
    text: 'If someone shares something personal, thank them, and offer to talk after, or give them the handout with your number. If anyone may be in danger, point them to 988 (call or text).',
  },
  { lead: "Teach, don't sell.", text: 'One mention of the practice at the start and one at the end is enough. The handout does the rest.' },
  {
    lead: 'Reviews:',
    text: 'you may invite the whole room to review the event, using the event card in Reviews. Never ask one person, and never ask anyone to review your counseling.',
  },
  { lead: 'No referral payments.', text: 'Speaking for free is fine. Never offer the host anything in exchange for sending people to you.' },
];

export type TalkHost = {
  key: string;
  label: string;
  contact: string;
  wants: string;
  // The partner type used by "Add as a partner" (referralPartners.ts).
  category: string;
  faithOnly?: boolean;
};

// Best match first, in the approved order. Christian schools only for
// practices that offer faith-integrated counseling (as in the partner
// finder); churches for every practice.
export const TALK_HOSTS: TalkHost[] = [
  { key: 'schools', label: 'Schools (public and private)', contact: 'The school counselor or the PTA/PTO president', wants: 'A parent night on stress, anxiety or screens', category: 'school' },
  { key: 'christian-schools', label: 'Christian schools', contact: 'The principal or the school counselor', wants: 'A parent night or a staff talk', category: 'school', faithOnly: true },
  { key: 'churches', label: 'Churches', contact: "The care or family pastor, or the women's or men's ministry leader", wants: 'A Sunday evening or small-group night on stress, grief or marriage', category: 'church' },
  { key: 'employers', label: 'Employers', contact: 'HR or the wellness lead', wants: 'A lunch-and-learn on stress and burnout', category: 'employer' },
  { key: 'libraries', label: 'Libraries', contact: 'The adult programs librarian', wants: 'A free evening talk open to the public', category: 'other' },
  { key: 'community', label: 'Community and senior centers', contact: 'The program coordinator', wants: 'Grief, loneliness, or caring for an aging parent', category: 'other' },
  { key: 'colleges', label: 'Colleges', contact: 'Student life or the counseling center', wants: 'Stress and exams, or a talk for student leaders', category: 'school' },
  { key: 'parent-groups', label: 'Parent groups (MOPS, homeschool co-ops)', contact: 'The group leader', wants: 'Parenting and family stress', category: 'other' },
  { key: 'civic', label: 'Civic groups (Rotary, chamber of commerce)', contact: 'The program chair', wants: 'A 20-minute talk on stress at work', category: 'other' },
];

export function talkHosts(offersFaith: boolean): TalkHost[] {
  return TALK_HOSTS.filter((h) => !h.faithOnly || offersFaith);
}

export const TALK_SEND_HINT =
  'Already a partner? Open them and choose "Ask to give a talk" in Email or message. Not yet? Add them first, then send it from their page.';

export const TALK_AFTER: string[] = [
  'Log it on the host\'s timeline (the "Talk: thank you to the host" email logs itself).',
  'Invite the whole room to review the event, if you like, with the event card in Reviews. Never ask anyone one-on-one.',
  "If the host isn't an Active partner yet, move them along.",
];

// "How often would you like to give a talk?" (Luke, 2026-12-21: the
// practice chooses). Stored as business.talk_cadence_months (0105).
export const TALK_CADENCES: { months: number; label: string }[] = [
  { months: 3, label: 'Every 3 months' },
  { months: 6, label: 'Every 6 months' },
  { months: 12, label: 'Once a year' },
];

// "for {audience}" in the request email, by partner type.
export function talkAudience(category: string): string {
  switch (category) {
    case 'school':
      return 'your parents';
    case 'church':
      return 'your congregation';
    case 'employer':
      return 'your team';
    default:
      return 'your group';
  }
}
