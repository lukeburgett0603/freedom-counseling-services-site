// Where the public website forms send an inquiry: Supabase's submit-lead
// today, or the HIPAA service on AWS once the practice is switched (see
// inquiries.ts for the two build values). Kept apart from inquiries.ts so
// public pages never load supabase-js.

export const INQUIRY_API_URL = (import.meta.env.PUBLIC_INQUIRY_API_URL ?? '').replace(/\/+$/, '');
const PRACTICE_ID = import.meta.env.PUBLIC_INQUIRY_PRACTICE_ID ?? '';
export const INQUIRIES_ON_AWS = Boolean(INQUIRY_API_URL && PRACTICE_ID);

/** Post a form submission (same payload as submit-lead). */
export function submitInquiry(payload: Record<string, unknown>): Promise<Response> {
  if (INQUIRIES_ON_AWS) {
    return fetch(`${INQUIRY_API_URL}/submit/${encodeURIComponent(PRACTICE_ID)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  return fetch(`${url}/functions/v1/submit-lead`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(payload),
  });
}
