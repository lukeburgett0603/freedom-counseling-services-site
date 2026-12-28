// Every read and write of inquiries (leads, lead_notes, lead_events) from the
// admin and the website forms goes through here, so a practice can move its
// inquiries to the HIPAA service on AWS (aws/inquiries/) by setting two build
// values, with no screen changes:
//
//   PUBLIC_INQUIRY_API_URL       the AWS API address (stack output ApiUrl)
//   PUBLIC_INQUIRY_PRACTICE_ID   this practice's id in the AWS practices list
//
// Not set (every practice today): Supabase, exactly as before. Rows have the
// same fields either way, and errors keep Supabase's `{ message }` shape so
// screens don't care which one answered. Never call supabase.from('leads' /
// 'lead_notes' / 'lead_events') from a screen; add a function here instead
// (scripts/check-inquiry-access.mjs fails the build if one appears). Website
// forms post through inquirySubmit.ts, which doesn't load supabase-js.

import { supabase } from './supabase';

import { INQUIRY_API_URL as API_URL, INQUIRIES_ON_AWS } from './inquirySubmit';

export { INQUIRIES_ON_AWS };

// Loose row type: screens already know the columns they use.
export type InquiryRow = Record<string, any> & { id: string; created_at: string; status: string };
export type InquiryError = { message: string } | null;
export type Result<T> = { data: T | null; error: InquiryError };

const ok = <T>(data: T): Result<T> => ({ data, error: null });
const fail = <T>(message: string): Result<T> => ({ data: null, error: { message } });

async function api<T>(method: string, path: string, body?: unknown): Promise<Result<T>> {
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  if (!token) return fail('Please sign in again.');
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 409) return fail('Someone else just changed this inquiry. Reload to see the latest, then try again.');
      return fail(json.error ?? `Something went wrong (${res.status}).`);
    }
    return ok(json as T);
  } catch {
    return fail('Could not reach the inquiry service. Check your connection and try again.');
  }
}

const sb = <T>(res: { data: unknown; error: { message: string } | null }): Result<T> =>
  res.error ? fail(res.error.message) : ok(res.data as T);

// ---------------------------------------------------------------- reading

/**
 * Inquiries the signed-in person may see, newest first. A counselor login
 * sees only inquiries assigned to them (the AWS service enforces this
 * itself; on Supabase pass their page id, as before).
 *  - requestsOnly: appointment requests, no guide downloads
 *  - guidesOnly: guide downloads only
 *  - columns: on Supabase, fetch only these (keeps egress down); AWS always
 *    returns whole rows
 *  - since: created on or after this time
 *  - partner: 'linked' (came through a referral partner) or 'none'
 *  - sources: "how did you hear" answers to keep
 */
export async function listInquiries(
  opts: { counselorPageId?: string | null; requestsOnly?: boolean; guidesOnly?: boolean; columns?: string; since?: string; partner?: 'linked' | 'none'; sources?: string[] } = {},
): Promise<Result<InquiryRow[]>> {
  if (INQUIRIES_ON_AWS) {
    const res = await api<{ leads: InquiryRow[] }>('GET', '/inquiries');
    if (res.error) return fail(res.error.message);
    return ok(res.data!.leads.filter((l) =>
      (!opts.requestsOnly || !l.lead_magnet_id) &&
      (!opts.guidesOnly || Boolean(l.lead_magnet_id)) &&
      (!opts.since || l.created_at >= opts.since) &&
      (!opts.partner || (opts.partner === 'linked') === Boolean(l.referral_partner_id)) &&
      (!opts.sources || opts.sources.includes(l.lead_source))));
  }
  const rows: InquiryRow[] = [];
  for (let from = 0; ; from += 1000) {
    let q = supabase.from('leads').select(opts.columns ?? '*').order('created_at', { ascending: false }).range(from, from + 999);
    if (opts.counselorPageId) q = q.eq('assigned_counselor_page_id', opts.counselorPageId);
    if (opts.requestsOnly) q = q.is('lead_magnet_id', null);
    if (opts.guidesOnly) q = q.not('lead_magnet_id', 'is', null);
    if (opts.since) q = q.gte('created_at', opts.since);
    if (opts.partner === 'linked') q = q.not('referral_partner_id', 'is', null);
    if (opts.partner === 'none') q = q.is('referral_partner_id', null);
    if (opts.sources) q = q.in('lead_source', opts.sources);
    const { data, error } = await q;
    if (error) return fail(error.message);
    rows.push(...((data ?? []) as unknown as InquiryRow[]));
    if (!data || data.length < 1000) return ok(rows);
  }
}

/**
 * How many appointment requests match, without downloading them on
 * Supabase. status: only these statuses; openOnly: not archived.
 */
export async function countInquiries(
  opts: { counselorPageId?: string | null; statuses?: string[]; openOnly?: boolean; since?: string; preferredOrAssigned?: string } = {},
): Promise<number | null> {
  if (INQUIRIES_ON_AWS) {
    const res = await listInquiries({ requestsOnly: true, since: opts.since });
    if (res.error) return null;
    return res.data!.filter((l) =>
      (!opts.counselorPageId || l.assigned_counselor_page_id === opts.counselorPageId) &&
      (!opts.statuses || opts.statuses.includes(l.status)) &&
      (!opts.openOnly || !l.archived_at) &&
      (!opts.preferredOrAssigned || l.assigned_counselor_page_id === opts.preferredOrAssigned || l.preferred_counselor_page_id === opts.preferredOrAssigned),
    ).length;
  }
  let q = supabase.from('leads').select('id', { count: 'exact', head: true }).is('lead_magnet_id', null);
  if (opts.counselorPageId) q = q.eq('assigned_counselor_page_id', opts.counselorPageId);
  if (opts.statuses) q = q.in('status', opts.statuses);
  if (opts.openOnly) q = q.is('archived_at', null);
  if (opts.since) q = q.gte('created_at', opts.since);
  if (opts.preferredOrAssigned) q = q.or(`assigned_counselor_page_id.eq.${opts.preferredOrAssigned},preferred_counselor_page_id.eq.${opts.preferredOrAssigned}`);
  const { count, error } = await q;
  return error ? null : count ?? 0;
}

/** Notes and timeline events for one inquiry, newest first. */
export async function getTimeline(leadId: string): Promise<Result<{ notes: InquiryRow[]; events: InquiryRow[] }>> {
  if (INQUIRIES_ON_AWS) {
    const res = await api<{ notes: InquiryRow[]; events: InquiryRow[] }>('GET', `/inquiries/${encodeURIComponent(leadId)}`);
    if (res.error) return fail(res.error.message);
    const desc = (a: InquiryRow, b: InquiryRow) => b.created_at.localeCompare(a.created_at);
    return ok({ notes: [...res.data!.notes].sort(desc), events: [...res.data!.events].sort(desc) });
  }
  const [notes, events] = await Promise.all([
    supabase.from('lead_notes').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }),
    supabase.from('lead_events').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }),
  ]);
  if (notes.error) return fail(notes.error.message);
  if (events.error) return fail(events.error.message);
  return ok({ notes: (notes.data ?? []) as InquiryRow[], events: (events.data ?? []) as InquiryRow[] });
}

/** How many notes each inquiry has (the list's note badge). */
export async function noteCounts(): Promise<Map<string, number>> {
  if (INQUIRIES_ON_AWS) {
    const res = await api<{ counts: Record<string, number> }>('GET', '/note-counts');
    return new Map(Object.entries(res.data?.counts ?? {}));
  }
  const counts = new Map<string, number>();
  const { data } = await supabase.from('lead_notes').select('lead_id');
  for (const row of (data as { lead_id: string }[]) ?? []) counts.set(row.lead_id, (counts.get(row.lead_id) ?? 0) + 1);
  return counts;
}

/** "Your data" download: the three inquiry tables, every row. */
export async function exportInquiryTables(): Promise<Result<{ leads: InquiryRow[]; lead_notes: InquiryRow[]; lead_events: InquiryRow[] }>> {
  if (INQUIRIES_ON_AWS) return api('GET', '/export');
  const all = async (table: string) => {
    const rows: InquiryRow[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from(table).select('*').range(from, from + 999);
      if (error) throw new Error(error.message);
      rows.push(...((data ?? []) as InquiryRow[]));
      if (!data || data.length < 1000) return rows;
    }
  };
  try {
    const [leads, lead_notes, lead_events] = await Promise.all([all('leads'), all('lead_notes'), all('lead_events')]);
    return ok({ leads, lead_notes, lead_events });
  } catch (err) {
    return fail((err as Error).message);
  }
}

// ---------------------------------------------------------------- writing

/** Change fields on an inquiry. Returns the saved row (AWS) or null (Supabase). */
export async function updateInquiry(leadId: string, fields: Record<string, unknown>): Promise<Result<InquiryRow | null>> {
  if (INQUIRIES_ON_AWS) {
    const res = await api<{ lead: InquiryRow }>('PATCH', `/inquiries/${encodeURIComponent(leadId)}`, fields);
    return res.error ? fail(res.error.message) : ok(res.data!.lead);
  }
  return sb(await supabase.from('leads').update(fields).eq('id', leadId));
}

/** Add an inquiry by hand (owner/agency). Returns the new row. */
export async function createInquiry(fields: Record<string, unknown>): Promise<Result<InquiryRow>> {
  if (INQUIRIES_ON_AWS) {
    const res = await api<{ lead: InquiryRow }>('POST', '/inquiries', fields);
    return res.error ? fail(res.error.message) : ok(res.data!.lead);
  }
  return sb(await supabase.from('leads').insert(fields).select().single());
}

export async function deleteInquiry(leadId: string): Promise<Result<null>> {
  if (INQUIRIES_ON_AWS) {
    const res = await api('DELETE', `/inquiries/${encodeURIComponent(leadId)}`);
    return res.error ? fail(res.error.message) : ok(null);
  }
  return sb(await supabase.from('leads').delete().eq('id', leadId));
}

export async function addNote(leadId: string, note: string, userId: string | null): Promise<Result<null>> {
  if (INQUIRIES_ON_AWS) {
    const res = await api('POST', `/inquiries/${encodeURIComponent(leadId)}/notes`, { note });
    return res.error ? fail(res.error.message) : ok(null);
  }
  return sb(await supabase.from('lead_notes').insert({ lead_id: leadId, note, created_by: userId }));
}

/** Log a contact (talked / voicemail / no_answer / emailed; stored as kind 'call'). Same effects as 0081's apply_lead_call. */
export async function logCall(leadId: string, outcome: string, userId: string | null): Promise<Result<null>> {
  if (INQUIRIES_ON_AWS) {
    const res = await api('POST', `/inquiries/${encodeURIComponent(leadId)}/calls`, { outcome });
    return res.error ? fail(res.error.message) : ok(null);
  }
  return sb(await supabase.from('lead_events').insert({ lead_id: leadId, kind: 'call', detail: { outcome }, created_by: userId }));
}
