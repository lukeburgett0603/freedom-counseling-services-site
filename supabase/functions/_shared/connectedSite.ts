// "Check it" for a connected site (0102; plan: Counselor Marking Co./
// connect-existing-site/plan.md). Reads the practice's own website and
// reports whether each "paste this in" setup step is in place:
//   form       our embed script (or a frame of our /inquiry/ page)
//   link       a link to our hosted /inquiry/ page (the fallback)
//   analytics  the Cloudflare visit counter
//   schema     practice details for Google (JSON-LD naming the practice)
//   other_forms  forms that aren't ours (an old builder form splits inquiries)
//
// Best effort: it reads the HTML the site serves. Some builders draw parts of
// the page with JavaScript afterwards (Wix embeds, some form apps), so a
// "not found" can be wrong; the admin screen says so and TMC can confirm by
// hand. Plain TypeScript with no imports (Deno and Node both load it), same
// pattern as marketingSteps.ts. Used by publish-site (action
// check-connected-site) and scripts/test-connected-site.mjs.

export type PageCheck = { url: string; status: number | null; form: boolean; link: boolean; other_forms: number };
export type ConnectedSiteCheck = {
  checked_at: string;
  url: string;
  form: boolean;
  link: boolean;
  analytics: boolean;
  schema: boolean;
  other_forms: number;
  pages: PageCheck[];
  error?: string | null;
  // Set by TMC on the admin screen when the check can't see an embed that
  // is really there (e.g. inside a Wix embed box).
  form_confirmed_by_hand?: boolean;
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Form markup from builders and plugins (not ours). */
const BUILDER_FORM_MARKERS = [
  /class="[^"]*\bform-block\b/i, // Squarespace form block
  /\bwixui-form\b|\bwix-forms\b|data-testid="form-/i, // Wix Forms
  /\bwpcf7\b/i, // Contact Form 7
  /\bwpforms-form\b/i, // WPForms
  /\bgform_wrapper\b/i, // Gravity Forms
  /\bnf-form-cont\b/i, // Ninja Forms
  /\belementor-form\b/i, // Elementor
  /\bfrm_forms\b/i, // Formidable
  /\bjotform\b|\bform\.jotform\.com\b/i,
  /\btypeform\.com\/to\//i,
];

/**
 * Checks one page's HTML. `portalHost` is where this practice's dashboard
 * lives (e.g. portal.example.com); `practiceName` is matched in JSON-LD.
 */
export function analyzeHtml(
  html: string,
  o: { portalHost: string; practiceName: string; beaconToken?: string | null }
): { form: boolean; link: boolean; analytics: boolean; schema: boolean; other_forms: number } {
  const host = esc(o.portalHost.toLowerCase());
  const lower = html.toLowerCase();
  const form =
    new RegExp(`<script[^>]+src=["'][^"']*${host}[^"']*/embed\\.js`, 'i').test(html) ||
    new RegExp(`<iframe[^>]+src=["'][^"']*${host}[^"']*/inquiry/`, 'i').test(html) ||
    /data-tmc-inquiry/.test(html);
  const link = new RegExp(`<a[^>]+href=["'][^"']*${host}[^"']*/inquiry/?["'?#]`, 'i').test(html);
  const analytics =
    lower.includes('static.cloudflareinsights.com/beacon.min.js') &&
    (!o.beaconToken || lower.includes(o.beaconToken.toLowerCase()));

  let schema = false;
  const name = o.practiceName.trim().toLowerCase();
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const body = m[1].toLowerCase();
    if (name && body.includes(name) && /"@type"/.test(body)) {
      schema = true;
      break;
    }
  }

  // Forms that aren't ours: real <form> tags (minus search boxes and
  // newsletter-only sign-ups are still counted; the screen lists them), plus
  // builder form markup that is drawn later.
  let other = 0;
  for (const m of html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) {
    const attrs = m[1].toLowerCase();
    const inner = m[2].toLowerCase();
    const isSearch = /role=["']search/.test(attrs) || /action=["'][^"']*search/.test(attrs) || /type=["']search/.test(inner) || /name=["']s["']/.test(inner);
    if (!isSearch) other++;
  }
  if (other === 0 && BUILDER_FORM_MARKERS.some((re) => re.test(html))) other = 1;
  return { form, link, analytics, schema, other_forms: other };
}

/** Same-site links that look like a contact or appointment page, up to `max`. */
export function contactLinks(html: string, pageUrl: string, max = 3): string[] {
  const base = new URL(pageUrl);
  const out: string[] = [];
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let u: URL;
    try {
      u = new URL(m[1], base);
    } catch {
      continue;
    }
    if (u.host !== base.host || !/^https?:$/.test(u.protocol)) continue;
    const text = m[2].replace(/<[^>]+>/g, ' ').toLowerCase();
    const path = u.pathname.toLowerCase();
    if (!/contact|appointment|schedule|book|get-started|reach-out|request|consult/.test(path + ' ' + text)) continue;
    u.search = '';
    const s = u.toString();
    if (s !== base.toString() && !out.includes(s)) out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

/** Fetches a page with a timeout and a size cap. */
export async function fetchPage(url: string, timeoutMs = 12000): Promise<{ status: number | null; html: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TMC-site-check/1.0)', Accept: 'text/html' },
    });
    // Wix pages run 1.5 to 2.5 MB before any content (checked 2026-12-10), so leave room.
    const text = (await res.text()).slice(0, 10_000_000);
    return { status: res.status, html: text };
  } catch {
    return { status: null, html: '' };
  } finally {
    clearTimeout(timer);
  }
}

/** The whole check: the homepage plus up to three contact-type pages. */
export async function checkConnectedSite(o: {
  siteUrl: string;
  portalHost: string;
  practiceName: string;
  beaconToken?: string | null;
  formConfirmedByHand?: boolean;
  fetcher?: (url: string) => Promise<{ status: number | null; html: string }>;
}): Promise<ConnectedSiteCheck> {
  const get = o.fetcher ?? ((u: string) => fetchPage(u));
  const checked_at = new Date().toISOString();
  const home = await get(o.siteUrl);
  const result: ConnectedSiteCheck = {
    checked_at,
    url: o.siteUrl,
    form: false,
    link: false,
    analytics: false,
    schema: false,
    other_forms: 0,
    pages: [],
    error: null,
    form_confirmed_by_hand: Boolean(o.formConfirmedByHand),
  };
  if (!home.html) {
    result.error = home.status ? `The website answered with an error (${home.status}).` : "We couldn't reach the website.";
    return result;
  }
  const opts = { portalHost: o.portalHost, practiceName: o.practiceName, beaconToken: o.beaconToken };
  const h = analyzeHtml(home.html, opts);
  result.analytics = h.analytics;
  result.schema = h.schema;
  result.pages.push({ url: o.siteUrl, status: home.status, form: h.form, link: h.link, other_forms: h.other_forms });
  for (const url of contactLinks(home.html, o.siteUrl)) {
    const p = await get(url);
    const a = p.html ? analyzeHtml(p.html, opts) : { form: false, link: false, other_forms: 0 };
    result.pages.push({ url, status: p.status, form: a.form, link: a.link, other_forms: a.other_forms });
  }
  result.form = result.pages.some((p) => p.form) || result.form_confirmed_by_hand === true;
  result.link = result.pages.some((p) => p.link);
  result.other_forms = result.pages.reduce((n, p) => n + p.other_forms, 0);
  return result;
}
