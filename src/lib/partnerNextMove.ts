// Referral partners: which message to suggest, and when to remind the
// practice next (approved by Luke 12/28/2026, plan in Counselor Marking Co./
// platform-ux/screens/referral-partners). Pure, no imports, tested by
// scripts/test-partner-next-move.mjs (npm run test:partners).
//
// Confidentiality: nothing here may look at WHEN a referral came in. A
// thank-you sent right after a referral can tell the partner that person
// called, so thank-yous are general and never timed to one.

/** What to write to this partner next. Keys are the outreach kit's, or 'blank'. */
export function suggestMessage(p: {
  status: string;
  stoppedReferring: boolean;
  hasReferred: boolean; // have they ever sent anyone
  hasReplied: boolean; // have they ever answered
  hasMet?: boolean; // has the meeting happened
  thankedDaysAgo: number | null;
}): 'intro_email' | 'follow_up_email' | 'drop_off_note' | 'thank_you_note' | 'check_in' | 'blank' {
  if (p.status === 'prospect') return 'intro_email';
  if (p.status === 'contacted') return p.hasReplied ? 'blank' : 'follow_up_email';
  if (p.status === 'meeting' && !p.hasMet) return 'drop_off_note';
  if (p.status === 'active' && !p.stoppedReferring && p.hasReferred && (p.thankedDaysAgo === null || p.thankedDaysAgo >= 90)) return 'thank_you_note';
  return 'check_in';
}

function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const t = new Date(y, m - 1, d + days);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

/** Days until the next reminder, counted from the contact. */
export function reminderDays(p: { status: string; rhythm: number; hasReplied: boolean; justReplied?: boolean }): number {
  if (p.status === 'active') return p.rhythm;
  // They answered and nothing is set up yet: don't let it go quiet.
  if (p.justReplied) return 7;
  return p.status === 'meeting' || p.hasReplied ? p.rhythm : 14;
}

/**
 * The reminder date after a contact, or null to leave things as they are:
 * a later date already set stays, and so does the day of a coming meeting
 * (until they've met).
 */
export function nextReminder(p: {
  status: string;
  archived: boolean;
  rhythm: number;
  hasReplied: boolean;
  justReplied?: boolean;
  justMet?: boolean;
  current: string | null;
  contactedOn: string;
  today: string;
}): string | null {
  if (p.archived || p.status === 'inactive') return null;
  const counted = addDays(p.contactedOn, reminderDays(p));
  // A contact logged long after the fact can't ask for a day already gone.
  const suggested = counted < p.today ? p.today : counted;
  if (p.current && (p.current >= suggested || (p.status === 'meeting' && !p.justMet && p.current > p.today))) return null;
  return suggested;
}
