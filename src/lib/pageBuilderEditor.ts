// Page Builder screen (admin/content/page-builder.astro). Approved by Luke
// 12/26/2026 (knowledge base page-builder/plan.md and copy/01-...md).
//
// The owner picks a framework (with its teaching card) and a layout, then
// writes section by section with each section's note beside it. Everything
// is saved as a draft (page_drafts, migration 0110); nothing reaches the
// live site until Publish, which runs the publish checks
// (src/lib/pageChecks.ts) first. Bring back restores an earlier published
// version (page_versions). New pages are created only for a search that
// passed check-page-target.
//
// Who can do what (enforced by the database, mirrored here so the screen
// never offers something that will fail):
// - owner and TMC: everything; the headline, Google title and snippet only
//   on a new page until it's first published;
// - a counselor (staff linked to their own profile): the words on their own
//   page, not its framework or layout;
// - on Done for You, TMC prepares the draft and the owner publishes it.
import { supabase, type AdminUser } from './adminAuth';
import { triggerRebuild } from './publishFunction';
import { uploadImage } from './imageUpload';
import { withBase } from './url';
import type { BlockDef, ListFieldDef } from './blocks';
import {
  FRAMEWORK_BY_ID, frameworksFor, pageKindOf, recommendedFramework, carryOver, fitFramework, fromOriginal, guessServiceGroup,
  SERVICE_GROUPS, SITE_LAYOUT_KINDS, SEARCH_KINDS, type ServiceGrouping,
  type Framework, type FrameworkSection, type PageKind,
} from '../designs/frameworks';
import {
  LAYOUTS, LAYOUT_BY_ID, DEFAULT_LAYOUT, STYLE_OPTIONS, resolveStyles, topStylesFor, topDefault,
  TOP_STYLE_LABELS, LIST_STYLE_LABELS, SURFACE_LABELS, type SectionStyle,
} from '../designs/layouts';
import {
  SECTION_NOTES, TERM_NOTES, TOP_INTRO, TOP_NOTES, eyebrowWarning, PROGRESS_TITLE, PROGRESS_HINT, PROGRESS_GROUPS, EXAMPLE_HINT, LAYOUT_INTRO, PUBLISH_OK, SWITCH_WARNING, BRING_BACK,
  BUILT_TITLE, SITE_LAYOUT_NOTE, LOCATION_REASONS, GFE, CRISIS,
} from '../designs/frameworkNotes';
import { LAYOUT_EXAMPLES, LAYOUT_EXAMPLES_VERSION } from '../designs/layoutExamples';
import { runPageChecks, canPublish, difficultyLabel, AUTO_KINDS, type PageCheck } from './pageChecks';
import { STATES, canMeetOnline, closestCopy, formatSentence, pageSentences, stateName } from './places';
import { placeWords, sameMeaning } from '../../supabase/functions/_shared/searchTargets';
import { optionsHtml } from '../designs/fieldChoices';
import { initPageBlocksEditor, hasDesignedBlocks, isLegalPage, opensInPageBuilder } from './pageBlocksEditor';
import { initRichTextEditor } from './richTextEditor';
import { initPageWordHistory } from './pageWordHistory';
import { initPageGuide, loadPageGuide, type PageGuideEditor } from './pageGuideEditor';

interface PageRow {
  id: string; title: string; slug: string; page_type: string; status: string;
  h1: string | null; meta_title: string | null; meta_description: string | null; focus_keyword: string | null;
  framework: string | null; layout: string | null; section_styles: Record<string, SectionStyle> | null;
  topic_kind: 'problem' | 'goal' | 'approach' | null; created_in_builder: boolean; faqs: { question: string; answer: string }[];
  nav_order: number; nav_placement: string; footer_column: string | null; copy: string | null;
  area_served_name: string | null; location_reason: string | null; location_state: string | null;
}
/** What the builder needs to know about the practice's other pages. */
interface SitePage {
  id: string; title: string; slug: string; page_type: string; status: string; nav_order: number; focus_keyword: string | null;
  topic_kind: string | null; layout: string | null; area_served_name: string | null; location_state: string | null;
  license_state: string | null; telehealth_available: boolean | null; in_person: boolean | null; session_rate_usd: number | null;
}
const SITE_PAGE_COLUMNS = 'id, title, slug, page_type, status, nav_order, focus_keyword, topic_kind, layout, area_served_name, location_state, license_state, telehealth_available, in_person, session_rate_usd';
const stateOptions = (now: string) => `<option value="">Choose a state</option>${Object.values(STATES).map((n) => `<option${n === now ? ' selected' : ''}>${n}</option>`).join('')}`;
interface DraftRow {
  page_id: string; framework: string | null; layout: string | null; section_styles: Record<string, SectionStyle>;
  topic_kind: string | null; blocks: Record<string, unknown>; h1: string | null; meta_title: string | null;
  meta_description: string | null; updated_at: string; updated_by: string | null;
}
interface VersionRow { id: string; published_at: string; framework: string | null }

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const mdy = (iso: string) => { const d = new Date(iso); return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`; };
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** The ⓘ button for a real term; tapping it opens the plain-words note (tap, not hover). */
export function infoButton(term: string): string {
  const note = TERM_NOTES[term];
  if (!note) return '';
  return `<button type="button" class="pb-i" data-term="${esc(term)}" aria-label="What is ${esc(term)}?" aria-expanded="false">ⓘ</button>`;
}

export function initPageBuilder(user: AdminUser) {
  const params = new URLSearchParams(location.search);
  const pageId = params.get('page');
  const isOwnerish = user.role === 'owner' || user.role === 'agency';

  // Tap an ⓘ to open its note; tap again (or elsewhere) to close.
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if ((e.key === 'Enter' || e.key === ' ') && t.matches?.('span.pb-i')) { e.preventDefault(); e.stopPropagation(); t.click(); }
  });
  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.pb-i');
    document.querySelectorAll('.pb-pop').forEach((p) => { if (!btn || p.previousElementSibling !== btn) { p.remove(); p.previousElementSibling?.setAttribute('aria-expanded', 'false'); } });
    if (!btn) return;
    if (btn.nextElementSibling?.classList.contains('pb-pop')) { btn.nextElementSibling.remove(); btn.setAttribute('aria-expanded', 'false'); return; }
    const pop = document.createElement('span');
    pop.className = 'pb-pop';
    pop.setAttribute('role', 'note');
    pop.textContent = TERM_NOTES[btn.dataset.term ?? ''] ?? '';
    btn.after(pop);
    btn.setAttribute('aria-expanded', 'true');
  });

  if (!pageId) return void initNewPage(user);
  void openPage(pageId, user, isOwnerish);
}

// ---------------------------------------------------------------------------
// Building one page

/** The page kind in plain words, above the page's name. */
function pageLabel(page: PageRow): string {
  if (isLegalPage(page)) return 'Legal page';
  if (page.slug === 'fees') return 'Fees page';
  return ({
    'Service Hub': 'Service page', 'Counselor Profile': 'Counselor page', About: 'About page', Contact: 'Contact page',
    'Services Overview': 'Services overview', 'Counselors Overview': 'Counselors overview',
    'Service Area': 'Location page', 'Service Areas Overview': 'Locations overview', 'Service Page': 'Service page',
  } as Record<string, string>)[page.page_type] ?? page.page_type;
}

/** A legal page's one text. Saves straight away, or sends a suggestion when TMC looks after the words. */
function initLegalEditor(page: PageRow, canEdit: boolean, userId: string) {
  const editor = initRichTextEditor('pb-legal-copy');
  editor.setMarkdown(page.copy);
  let stored = editor.getMarkdown();
  const status = $('pb-legal-status');
  const button = $<HTMLButtonElement>('pb-legal-save');
  button.textContent = canEdit ? 'Save and publish' : 'Suggest these changes';
  const isDirty = () => editor.getMarkdown() !== stored;
  editor.editor.addEventListener('input', () => { status.textContent = 'Not saved yet.'; });
  button.addEventListener('click', async () => {
    // A "Last updated" line typed into the text moves to today; without one,
    // the page shows the date by itself (src/designs/legal.astro).
    const typed = editor.getMarkdown();
    const next = typed === stored ? typed : typed.replace(/(last updated:?\**\s*)(\w+ \d{1,2},? \d{4}|\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})/i, (_m, a) => `${a}${mdy(new Date().toISOString())}`);
    if (next === stored) { status.textContent = 'Nothing has changed.'; return; }
    if (!next.trim()) { status.textContent = 'This page needs some words before you can save it.'; return; }
    button.disabled = true;
    status.textContent = 'Saving...';
    const { error } = canEdit
      ? await supabase.from('pages').update({ copy: next, date_modified: new Date().toLocaleDateString('en-CA') }).eq('id', page.id)
      : await supabase.from('content_suggestions').insert({ page_id: page.id, field_name: 'copy', current_value: page.copy ?? '', suggested_value: next, submitted_by: userId });
    button.disabled = false;
    if (error) { status.textContent = `Couldn't save: ${error.message}`; return; }
    editor.setMarkdown(next); stored = editor.getMarkdown();
    if (!canEdit) { status.textContent = 'Sent to Therapy Marketing Co. for review.'; return; }
    page.copy = next;
    document.dispatchEvent(new Event('page-words-saved'));
    const rebuilt = await triggerRebuild();
    status.textContent = rebuilt.ok ? 'Saved. The live page updates in about 2 minutes.' : 'Saved. The site didn\'t start updating; save again in a minute.';
  });
  return { isDirty };
}

async function openPage(pageId: string, user: AdminUser, isOwnerish: boolean) {
  const root = $('pb-root');
  const [{ data: page }, { data: draft }, { data: blockRows }, { data: siteRows }, { data: versions }, { data: biz }, pageGuide] = await Promise.all([
    supabase.from('pages').select('id, title, slug, page_type, status, h1, meta_title, meta_description, focus_keyword, framework, layout, section_styles, topic_kind, created_in_builder, faqs, nav_order, nav_placement, footer_column, copy, area_served_name, location_reason, location_state').eq('id', pageId).maybeSingle<PageRow>(),
    supabase.from('page_drafts').select('*').eq('page_id', pageId).maybeSingle<DraftRow>(),
    supabase.from('content_blocks').select('block_key, value').eq('page_id', pageId),
    supabase.from('pages').select(SITE_PAGE_COLUMNS).neq('status', 'archived').neq('page_type', 'Blog Post').order('nav_order'),
    supabase.from('page_versions').select('id, published_at, framework').eq('page_id', pageId).order('published_at', { ascending: false }).limit(5),
    supabase.from('business').select('service_plan, content_permission_level, telephone, street_address, address_locality, opening_hours').limit(1).maybeSingle(),
    loadPageGuide(pageId),
  ]);
  if (!page) { root.innerHTML = '<p class="i-muted">This page wasn\'t found.</p>'; return; }
  // Legal pages have no framework: they open for their one text only. `kind`
  // is then only a stand-in that nothing on screen shows.
  const frameworkKind = pageKindOf(page.page_type, page.slug);
  const wordsOnly = !frameworkKind;
  if (wordsOnly && !opensInPageBuilder(page)) { root.innerHTML = '<p class="i-muted">This page isn\'t edited in the Page Builder. Open it from Your website.</p>'; return; }
  const kind: PageKind = frameworkKind ?? 'service';
  const site = (siteRows ?? []) as unknown as SitePage[];
  const allPages = site.filter((p) => p.page_type === 'Counselor Profile');
  const published = (p: SitePage) => p.status === 'content-complete';
  const services = site.filter((p) => ['Service Hub', 'Service Page'].includes(p.page_type) && published(p));
  const team = allPages.filter(published);
  const oneStructure = frameworksFor(kind).length === 1;
  const siteLayout = SITE_LAYOUT_KINDS.includes(kind);
  const officeCity = biz?.street_address ? biz.address_locality as string | null : null;
  const isLegal = wordsOnly && isLegalPage(page);
  // Contact and legal pages have no Common questions.
  const showsFaqs = !wordsOnly && kind !== 'contact';
  if (user.role === 'staff' && user.linked_counselor_page_id !== page.id) { root.innerHTML = '<p class="i-muted">You can build your own counselor page.</p>'; return; }

  const { data: check } = page.focus_keyword
    ? await supabase.from('page_target_checks').select('related, result, checked_at').eq('search_norm', page.focus_keyword.trim().toLowerCase().replace(/\s+/g, ' ')).order('checked_at', { ascending: false }).limit(1).maybeSingle()
    : { data: null };
  const related = ((check?.related as { search: string }[] | undefined) ?? []).map((r) => r.search);

  // One page per search: another page with the same meaning, unless the search
  // check already found that Google keeps the two apart.
  const passed = ['ok', 'low_demand'].includes(String((check as { result?: string } | null)?.result ?? ''));
  const sameSearch = page.focus_keyword && !passed && SEARCH_KINDS.includes(kind)
    ? (sameMeaning(page.focus_keyword, site.filter((p) => p.id !== page.id && p.focus_keyword) as never, placeWords(biz?.address_locality ?? null))[0] as { title: string } | undefined) ?? null
    : null;
  // Location pages: the words on the other location pages, for the copy check.
  const otherPlaces = kind === 'location' ? site.filter((p) => p.page_type === 'Service Area' && p.id !== page.id) : [];
  const { data: otherRows } = otherPlaces.length
    ? await supabase.from('content_blocks').select('page_id, block_key, value').in('page_id', otherPlaces.map((p) => p.id))
    : { data: [] };
  const otherCopy = otherPlaces.map((p) => ({ title: p.title, sentences: pageSentences(new Map((otherRows ?? []).filter((r) => r.page_id === p.id).map((r) => [r.block_key, r.value]))) }));
  const cityOf = (n: string | null) => (n ?? '').split(',')[0].trim();
  const placeNames = () => [page.area_served_name, page.title, ...otherPlaces.map((p) => p.area_served_name), biz?.address_locality].map((n) => cityOf(n as string | null)).concat([page.location_state, ...otherPlaces.map((p) => p.location_state)].map((n) => n ?? '')).filter((n) => n.length > 2);

  const live = new Map<string, unknown>((blockRows ?? []).map((r) => [r.block_key, r.value]));
  const isDraftPage = page.status === 'placeholder';
  const searchFieldsOpen = isOwnerish && page.created_in_builder && isDraftPage;
  const canSwitch = isOwnerish;
  const doneForYou = biz?.service_plan === 'done_for_you';

  // State: the draft if there is one, else what's live.
  const state = {
    framework: (draft?.framework ?? page.framework ?? recommendedFramework(kind, page.topic_kind).id) as string,
    layout: ((siteLayout ? site.find((p) => p.page_type === 'Homepage')?.layout : draft?.layout ?? page.layout) ?? DEFAULT_LAYOUT) as string,
    styles: { ...(page.section_styles ?? {}), ...(draft?.section_styles ?? {}) } as Record<string, SectionStyle>,
    blocks: new Map<string, unknown>([...live, ...Object.entries(draft?.blocks ?? {})]),
    h1: draft?.h1 ?? page.h1 ?? '',
    metaTitle: draft?.meta_title ?? page.meta_title ?? '',
    metaDescription: draft?.meta_description ?? page.meta_description ?? '',
    enabled: new Set<string>(),
    open: 'top',
    dirty: false,
    draftSavedAt: draft?.updated_at ?? null,
    draftBy: draft?.updated_by ?? null,
  };
  const wholeFw = () => FRAMEWORK_BY_ID[state.framework] ?? recommendedFramework(kind, page.topic_kind);
  const fw = () => fitFramework(wholeFw(), { reason: page.location_reason, counselors: team.length });
  // Optional sections show when they have words, or once switched on.
  const hasWords = (s: FrameworkSection) => s.blocks.some((b) => b.kind !== 'image' && JSON.stringify(state.blocks.get(b.key) ?? '').replace(/["[\]{}]/g, '').trim().length > 0);
  for (const s of fw().sections) if (s.optional && hasWords(s)) state.enabled.add(s.id);

  const draftByTmc = !!state.draftBy && state.draftBy !== user.id && doneForYou;

  // Opening an existing page (Luke, 12/27/2026): it opens on "Write each
  // section"; steps 1 and 2 fold into "Choose a new framework" and "Choose a
  // new layout" for a full rebuild. A live page still on its original design
  // keeps that design while its words change; picking a new framework or
  // layout switches it to the framework sections.
  const isLive = page.status !== 'placeholder';
  let legacy = wordsOnly || (isLive && !page.framework && !draft?.framework && hasDesignedBlocks(page as never));
  const canEditWords = user.role === 'agency'
    || (user.role === 'owner' && biz?.content_permission_level === 'full')
    || (user.role === 'staff' && user.linked_counselor_page_id === page.id);
  // TMC changes the headline and Google settings of a live page here.
  const tmcEdit = user.role === 'agency' && isLive && !searchFieldsOpen;
  const ORIGINAL = "Your site's original design";
  const nowFramework = () => FRAMEWORK_BY_ID[page!.framework ?? '']?.name ?? ORIGINAL;
  const nowLayout = () => (page!.framework ? LAYOUT_BY_ID[page!.layout ?? '']?.name ?? LAYOUT_BY_ID[DEFAULT_LAYOUT].name : ORIGINAL);
  const stepTitle = (n: number, text: string) => (isLive ? text : `${n}. ${text}`);
  const fold = (id: string, title: string, now: string, body: string) => isLive
    ? `<details class="t-card pb-step pb-fold" id="${id}"><summary><h2>${esc(title)}</h2><span class="pb-now" id="${id}-now">Now: ${esc(now)}</span></summary>${body}</details>`
    : `<section class="t-card pb-step" id="${id}">${body}</section>`;

  // The page's guide, when it slipped on Google (page_guides, 0112).
  let guide: PageGuideEditor | null = null;
  const sectionKeys = (s: FrameworkSection) => [...s.blocks.map((b) => b.key), ...(s.kind === 'faq' ? ['faqs'] : [])];

  root.innerHTML = `
    <div class="pb-head t-card">
      <div>
        <p class="pb-kicker">${esc(pageLabel(page))}</p>
        <h2 class="pb-title">${esc(page.title)}</h2>
        <p class="pb-status" id="pb-status">${isDraftPage ? 'Not published yet.' : 'Live.'} ${state.draftSavedAt ? `Draft saved ${mdy(state.draftSavedAt)}.` : ''}</p>
        <p class="pb-banner" id="pb-mode-banner"${legacy || (!page.framework && isLive) ? '' : ' hidden'}>${legacy
          ? wordsOnly ? 'This page keeps its design while you change its words.' : 'This page keeps its current design while you change its words. To rebuild the whole page, open "' + (oneStructure ? BUILT_TITLE : 'Choose a new framework') + '" below.'
          : 'This page uses your site\'s original design. Nothing changes until you publish here. Publishing moves it to the framework and layout you pick, and your words carry over.'}</p>
        ${draftByTmc ? '<p class="pb-banner">Therapy Marketing Co. prepared this draft. Look it over, then publish it when you\'re happy with it.</p>' : ''}
      </div>
      <div class="pb-actions">
        ${page.status !== 'placeholder' ? `<a class="a-btn" href="${withBase(`/${page.slug}/`)}" target="_blank" rel="noopener">See the live page</a>` : ''}
        <button type="button" class="a-btn" id="pb-save"${legacy ? ' hidden' : ''}>Save draft</button>
        <button type="button" class="a-btn a-btn-primary" id="pb-publish"${legacy ? ' hidden' : ''}>Publish</button>
      </div>
    </div>
    <section class="t-card pg-banner" id="pb-guide-banner" hidden></section>
    <div class="pb-grid">
      <div class="pb-main">
        <div ${wordsOnly ? 'hidden' : 'style="display: contents"'}>
        ${oneStructure ? fold('pb-step-framework', BUILT_TITLE, page.framework ? wholeFw().name : ORIGINAL, `
          ${isLive ? '' : `<h2>1. ${BUILT_TITLE}</h2>`}
          <p class="pb-built">${esc(wholeFw().builtText)}</p>
          ${legacy && canSwitch ? '<button type="button" class="a-btn i-btn pb-legacy-only" id="pb-rebuild">Rebuild this page this way</button>' : ''}
          <div id="pb-frameworks" hidden></div>
          <p class="pb-note" id="pb-setaside" hidden></p>`) : fold('pb-step-framework', 'Choose a new framework', nowFramework(), `
          ${isLive ? '' : `<h2>1. Choose a framework ${infoButton('Framework')}</h2>`}
          <p class="i-hint">The order your page's sections follow. We recommend one, and you can pick another.${isLive ? ` ${infoButton('Framework')}` : ''}</p>
          <div class="pb-cards" id="pb-frameworks"></div>
          <p class="pb-note" id="pb-setaside" hidden></p>`)}
        ${siteLayout ? `<section class="t-card pb-step" id="pb-step-layout"><h2>${isLive ? 'Layout' : '2. Layout'} ${infoButton('Layout')}</h2><p class="pb-built">${esc(SITE_LAYOUT_NOTE)}</p><div id="pb-layouts" hidden></div></section>` : fold('pb-step-layout', 'Choose a new layout', nowLayout(), `
          ${isLive ? '' : `<h2>2. Choose a layout ${infoButton('Layout')}</h2>`}
          <p class="i-hint">How the sections look. Every layout works with every framework.${isLive ? ` ${infoButton('Layout')}` : ''}</p>
          <div class="pb-cards pb-layouts" id="pb-layouts"></div>`)}
        </div>
        ${kind === 'location' && !wordsOnly ? placeCard() : ''}
        <section class="t-card pb-step" id="pb-step-write">
          <h2>${isLegal ? 'Words on the page' : wordsOnly ? 'Write each section' : stepTitle(3, 'Write each section')}</h2>
          <p class="i-hint" id="pb-write-hint"${legacy ? ' hidden' : ''}>Top to bottom, in the order visitors see them. Open a section to write it.</p>
          <div id="pb-legacy-slot"></div>
          <ol class="pb-sections" id="pb-sections"${legacy ? ' hidden' : ''}></ol>
        </section>
        <section class="t-card pb-step" id="faqs"${showsFaqs ? '' : ' hidden'}>
          <h2>Common questions<span id="pb-faqs-tag"></span></h2>
          <div id="pb-faqs-advice"></div>
          <div id="pb-faqs-body"></div>
        </section>
        <section class="t-card pb-step" id="pb-google">
          <h2>${wordsOnly ? 'Check how it shows on Google' : stepTitle(4, 'Check how it shows on Google')}</h2>
          <div id="pb-google-body"></div>
        </section>
        <div id="pb-history-slot"></div>
      </div>
      <aside class="pb-side">
        <section class="t-card pg-panel" id="pb-guide" hidden></section>
        <section class="t-card pb-fw-only"${legacy ? ' hidden' : ''}>
          <h2>${esc(PROGRESS_TITLE)}</h2>
          <p class="i-hint">${esc(PROGRESS_HINT)}</p>
          <div id="pb-checks"></div>
        </section>
        <section class="t-card pb-fw-only"${legacy ? ' hidden' : ''}>
          <h2>Quick preview</h2>
          <p class="i-hint">A rough sketch of the page. Publish to see it in your site's design.</p>
          <div class="pb-wire" id="pb-wire"></div>
        </section>
        ${legacy ? '<section class="t-card pb-legacy-only"><h2>Changing words only</h2><p class="i-hint">' + (isLegal ? '' : 'Each section opens with why it\'s there, what to change and what to leave alone. ') + 'Save and publish puts your new words on the live page. The design stays the same.</p></section>' : ''}
        ${versions?.length ? `<section class="t-card"><h2>Earlier versions</h2><ul class="pb-versions">${versions.map((v: VersionRow) => `<li><span>${mdy(v.published_at)}</span><button type="button" class="a-link" data-version="${v.id}" data-date="${mdy(v.published_at)}">Bring back</button></li>`).join('')}</ul></section>` : ''}
      </aside>
    </div>`;

  // ---- Location pages: the place, and the real reason for the page. Saved
  // right away: sections, counselors and the in person or online line depend
  // on it.
  function placeCard() {
    const can = canSwitch;
    const reasons = Object.entries(LOCATION_REASONS).filter(([k]) => k !== 'online' || page!.location_reason === 'online' || canMeetOnline(page!.location_state ?? '', team).length > 0);
    return `<section class="t-card pb-step" id="pb-sec-place">
      <h2>What's true about serving this place?</h2>
      <p class="i-hint">Google wants a real reason for a page like this. Pick the one that fits.</p>
      <div class="pb-place-row">
        <div class="pb-field"><label for="pb-place">Place</label><input class="a-input" id="pb-place" value="${esc(page!.area_served_name ?? '')}" maxlength="60" placeholder="A city, a town or a part of town" ${can ? '' : 'disabled'} /></div>
        <div class="pb-field"><label for="pb-place-state">State</label><select class="a-input" id="pb-place-state" ${can ? '' : 'disabled'}>${stateOptions(stateName(page!.location_state))}</select></div>
      </div>
      <div class="pb-seg pb-reasons" id="pb-place-reason">${reasons.map(([k, l]) => `<button type="button" data-reason="${k}" aria-pressed="${page!.location_reason === k}" ${can ? '' : 'disabled'}>${esc(l)}</button>`).join('')}</div>
      <p class="i-hint" id="pb-place-status" role="status"></p>
    </section>`;
  }
  async function savePlace(change: Partial<PageRow>) {
    $('pb-place-status').textContent = 'Saving...';
    const { error } = await supabase.from('pages').update(change).eq('id', page!.id);
    if (error) { $('pb-place-status').textContent = `Couldn't save: ${error.message}`; return; }
    Object.assign(page!, change);
    // Online isn't offered where nobody is licensed.
    if (page!.location_reason === 'online' && !canMeetOnline(page!.location_state ?? '', team).length) {
      await supabase.from('pages').update({ location_reason: null }).eq('id', page!.id);
      page!.location_reason = null;
    }
    $('pb-sec-place').outerHTML = placeCard();
    $('pb-place-status').textContent = isLive ? 'Saved. The live page changes the next time you publish.' : 'Saved.';
    if (!legacy) { renderSections(); refreshSide(); }
  }
  root.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'pb-place') void savePlace({ area_served_name: el.value.trim() || null });
    if (el.id === 'pb-place-state') void savePlace({ location_state: el.value || null });
  });
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-reason]');
    if (b && kind === 'location') void savePlace({ location_reason: b.dataset.reason! });
    if ((e.target as HTMLElement).id === 'pb-rebuild') leaveOriginalDesign();
  });

  const markDirty = () => { state.dirty = true; $('pb-status').textContent = 'Changes not saved yet.'; refreshSide(); };

  // ---- 1. Frameworks
  function renderFrameworks() {
    const rec = recommendedFramework(kind!, page!.topic_kind).id;
    // The recommended framework always comes first.
    $('pb-frameworks').innerHTML = [...frameworksFor(kind!)].sort((a, b) => Number(b.id === rec) - Number(a.id === rec)).map((f) => `
      <button type="button" class="pb-card${!legacy && f.id === state.framework ? ' is-on' : ''}" data-framework="${f.id}" ${canSwitch ? '' : 'disabled'} aria-pressed="${!legacy && f.id === state.framework}">
        <span class="pb-card-top"><b>${esc(f.name)}</b>${TERM_NOTES[f.name] ? `<span class="pb-i" role="button" tabindex="0" data-term="${esc(f.name)}" aria-label="What is ${esc(f.name)}?" aria-expanded="false">ⓘ</span>` : ''}${f.id === rec ? '<span class="pb-rec">Recommended</span>' : ''}</span>
        <span class="pb-card-what">${esc(f.card.what)}</span>
        <span class="pb-card-row"><i>Best for</i> ${esc(f.card.when)}</span>
        <span class="pb-card-row"><i>Watch for</i> ${esc(f.card.weak)}</span>
      </button>`).join('');
    if (!canSwitch) $('pb-frameworks').insertAdjacentHTML('beforeend', '<p class="i-hint">The practice owner picks the framework and layout.</p>');
  }
  $('pb-frameworks').addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('.pb-i')) return;
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-framework]');
    if (!b || (!legacy && b.dataset.framework === state.framework)) return;
    const wasLegacy = legacy;
    if (legacy && !leaveOriginalDesign()) return;
    const next = FRAMEWORK_BY_ID[b.dataset.framework!];
    // Leaving the original design already asked.
    if (!wasLegacy && page!.status !== 'placeholder' && page!.focus_keyword && !confirm(SWITCH_WARNING)) return;
    const { kept, setAside } = carryOver(wholeFw(), next, new Map([...state.blocks].filter(([, v]) => v !== '' && v !== null)));
    state.framework = next.id;
    state.enabled = new Set(next.sections.filter((s) => s.optional && hasWords(s)).map((s) => s.id));
    const note = $('pb-setaside');
    // Coming from an original design, the note already names what has no place.
    if (wasLegacy && !['home', 'service', 'profile'].includes(kind)) {
      // Words the first pass placed, but this framework has no section for.
      for (const k of setAside) if (k.endsWith('.heading') && !originalKeys.has(k)) leftOver.push(String(state.blocks.get(k)));
      sayLeftOver(); renderFrameworks(); renderSections(); markDirty(); return; }
    note.hidden = setAside.length === 0;
    note.textContent = `${kept.length} pieces of your words carry over. ${setAside.length} don't fit this framework and are set aside: nothing is deleted, and switching back brings them back.`;
    renderFrameworks(); renderSections(); markDirty();
  });

  // ---- 2. Layouts (small sketches built from the layout's own settings)
  function renderLayouts() {
    $('pb-layouts').innerHTML = LAYOUTS.map((l) => `
      <div class="pb-layout-wrap">
        <button type="button" class="pb-card pb-layout${!legacy && l.id === state.layout ? ' is-on' : ''}" data-layout="${l.id}" ${canSwitch ? '' : 'disabled'} aria-pressed="${!legacy && l.id === state.layout}">
          <img class="pb-thumb-img" src="${withBase(`/admin/layout-examples/${l.id}-top.webp`)}?v=${LAYOUT_EXAMPLES_VERSION}" alt="" width="600" height="360" loading="lazy" />
          <span class="pb-layout-text"><b>${esc(l.name)}</b><span class="pb-card-what">${esc(l.description)}</span></span>
        </button>
        <button type="button" class="a-link pb-example" data-example="${l.id}">See an example</button>
      </div>`).join('');
  }
  // "See an example": the whole example page, with numbered labels.
  function openExample(id: string) {
    const l = LAYOUT_BY_ID[id];
    const ex = LAYOUT_EXAMPLES[id];
    if (!l || !ex) return;
    let dlg = document.getElementById('pb-example') as HTMLDialogElement | null;
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'pb-example'; dlg.className = 'pb-dialog'; document.body.append(dlg); }
    dlg.innerHTML = `
      <div class="pb-dlg-head">
        <div><h2>${esc(l.name)}</h2><p class="i-hint">${esc(EXAMPLE_HINT)}</p></div>
        <label class="pb-dlg-toggle"><input type="checkbox" id="pb-ex-labels" checked /> Show labels</label>
        <button type="button" class="a-btn i-btn" data-close>Close</button>
      </div>
      <div class="pb-dlg-body">
        <div class="pb-ex-page is-labeled" id="pb-ex-page">
          <img src="${withBase(`/admin/layout-examples/${id}.webp`)}?v=${LAYOUT_EXAMPLES_VERSION}" alt="An example service page for a made-up practice, Riverbend Counseling, in the ${esc(l.name)} layout." width="900" height="${ex.height}" />
          ${ex.pins.map((p) => `<span class="pb-pin" style="top:${p.y}%">${p.n}</span>`).join('')}
        </div>
        <ol class="pb-ex-legend" id="pb-ex-legend">${ex.pins.map((p) => `<li><span class="pb-pin">${p.n}</span><div><b>${esc(p.title)}</b><span>${esc(p.text)}</span></div></li>`).join('')}</ol>
      </div>
      <div class="pb-dlg-foot">
        ${canSwitch && (legacy || state.layout !== id) ? `<button type="button" class="a-btn" data-use="${id}">Use this layout</button>` : ''}
      </div>`;
    dlg.showModal();
  }
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const ex = t.closest<HTMLElement>('[data-example]');
    if (ex) { openExample(ex.dataset.example!); return; }
    const dlg = document.getElementById('pb-example') as HTMLDialogElement | null;
    if (!dlg?.open) return;
    if (t === dlg || t.closest('[data-close]')) { dlg.close(); return; }
    const use = t.closest<HTMLElement>('[data-use]');
    if (use) { dlg.close(); ($('pb-layouts').querySelector(`[data-layout="${use.dataset.use}"]`) as HTMLButtonElement | null)?.click(); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.id === 'pb-ex-labels') { $('pb-ex-page').classList.toggle('is-labeled', t.checked); $('pb-ex-legend').hidden = !t.checked; }
  });
  $('pb-layouts').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-layout]');
    if (!b || (!legacy && b.dataset.layout === state.layout)) return;
    if (legacy) { if (!leaveOriginalDesign()) return; }
    else if (page!.status !== 'placeholder' && page!.focus_keyword && !confirm(SWITCH_WARNING)) return;
    state.layout = b.dataset.layout!;
    renderLayouts(); renderSections(); markDirty();
  });

  // ---- 3. Sections
  const drawnSections = () => fw().sections.filter((s) => s.kind !== 'card' || kind === 'profile' || kind === 'service');
  function sectionEmpty(s: FrameworkSection) {
    if (s.kind !== 'top' && s.kind !== 'card' && AUTO_KINDS.includes(s.kind)) return false;
    return !hasWords(s);
  }
  function renderSections() {
    const notes = SECTION_NOTES[fw().id] ?? {};
    const styles = resolveStyles(LAYOUT_BY_ID[state.layout] ?? LAYOUT_BY_ID[DEFAULT_LAYOUT], kind!, fw().sections.filter((s) => s.kind !== 'card'), state.styles);
    let n = 0;
    $('pb-sections').innerHTML = drawnSections().map((s) => {
      const on = !s.optional || state.enabled.has(s.id);
      if (s.optional && !on) {
        return `<li class="pb-sec is-off"><div class="pb-sec-head"><span class="pb-num">+</span><span class="pb-sec-name">${esc(s.name)}</span><span class="pb-sec-does">Optional</span>
          <button type="button" class="a-btn i-btn" data-enable="${s.id}">Add this section</button></div>
          ${notes[s.id] ? `<p class="pb-sec-why">${esc(notes[s.id].why)}</p>` : ''}</li>`;
      }
      n++;
      const open = state.open === s.id;
      const note = s.id === 'top' ? null : notes[s.id];
      const empty = sectionEmpty(s);
      return `<li class="pb-sec${open ? ' is-open' : ''}" data-sec="${s.id}" id="pb-sec-${s.id}">
        <button type="button" class="pb-sec-head" data-toggle="${s.id}" aria-expanded="${open}">
          <span class="pb-num">${n}</span><span class="pb-sec-name">${esc(s.name)}</span>
          ${empty && s.required ? '<span class="pb-chip">Empty</span>' : ''}
          ${s.optional ? '<span class="pb-sec-does">Optional</span>' : ''}
          ${guide?.tag(sectionKeys(s)) ?? ''}
        </button>
        ${open ? `<div class="pb-sec-body">
          ${guide?.advice(sectionKeys(s)) ?? ''}
          ${s.id === 'top' ? topBody() : ''}
          ${note ? noteHtml(note) : ''}
          ${styleChoices(s, styles[s.id])}
          ${s.kind === 'credentials' ? `<p class="pb-auto">This fills in from Counselor settings. <a class="a-link" href="${withBase('/admin/counselor-settings')}">Open Counselor settings</a></p>` : ''}
          ${s.kind === 'faq' ? `<p class="pb-auto">The questions are written under Common questions, below the sections. <a class="a-link" href="#faqs">Go to Common questions</a>${related.length ? `<br>People also search: ${related.slice(0, 5).map(esc).join(', ')}` : ''}</p>` : ''}
          ${s.kind === 'related' ? '<p class="pb-auto">The list fills in from your articles on this topic.</p>' : ''}
          ${s.kind === 'urgency' ? '<p class="pb-auto">The number of counselors taking new clients and the 988 crisis line are added for you.</p>' : ''}
          ${s.kind === 'gfe' ? `<div class="pb-auto"><b>${esc(GFE.heading)}</b><br>${esc(GFE.body.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'))}</div>` : ''}
          ${s.kind === 'crisis' ? `<div class="pb-auto"><b>${esc(CRISIS.heading)}</b><br>${esc(CRISIS.body.replace(/\*/g, ''))}</div>` : ''}
          ${s.kind === 'format' ? `<p class="pb-auto">${esc(formatSentence(page!.location_state, team, officeCity) || 'Nothing fills in yet. Choose the state above, and check that each counselor\'s license state is set in Counselor settings.')}</p>` : ''}
          ${s.kind === 'formats' && !team.some((c) => c.license_state) ? '<p class="pb-auto">Nothing fills in yet. Set each counselor\'s license state in Counselor settings.</p>' : ''}
          <div class="pb-fields">${s.blocks.filter((b) => !(s.id === 'top' && (b.key === 'hero.eyebrow' || (b.key === 'hero.image' && kind === 'profile')))).map(fieldHtml).join('')}</div>
          ${s.optional ? `<button type="button" class="a-link pb-remove" data-disable="${s.id}">Take this section off the page</button>` : ''}
        </div>` : ''}
      </li>`;
    }).join('');
    growAll();
  }
  function noteHtml(nt: { why: string; change: string; leave: string; search?: string }) {
    return `<dl class="pb-note-dl">
      <div><dt>Why it's here</dt><dd>${esc(nt.why)}</dd></div>
      <div><dt>What to change</dt><dd>${esc(nt.change)}</dd></div>
      ${nt.leave ? `<div><dt>Leave alone</dt><dd>${esc(nt.leave)}</dd></div>` : ''}
      ${nt.search ? `<div class="is-search"><dt>Google and AI search ${infoButton('Answer first')}</dt><dd>${esc(nt.search)}</dd></div>` : ''}
    </dl>`;
  }
  function eyebrowField() {
    const profile = kind === 'profile';
    const n = profile ? TOP_NOTES.eyebrowProfile : TOP_NOTES.eyebrow;
    const v = String(state.blocks.get('hero.eyebrow') ?? '');
    const warn = eyebrowWarning(v, state.h1 || page!.title);
    return `<div class="pb-field">
        <label for="pb-f-eyebrow">${profile ? 'Small label above the name (optional)' : 'Small label above the headline (optional)'} ${infoButton(profile ? 'Small label above the name' : 'Small label above the headline')}</label>
        <input class="a-input" id="pb-f-eyebrow" data-block="hero.eyebrow" value="${esc(v)}" maxlength="70" />
        <p class="i-hint pb-warn" id="pb-eyebrow-warn" role="status"${warn ? '' : ' hidden'}>${esc(warn)}</p>
        <p class="i-hint"><b>Why:</b> ${esc(n.why)} <b>Change:</b> ${esc(n.change)} <b>Leave:</b> ${esc(n.leave)} <b>Search:</b> ${esc(n.search ?? '')}</p>
      </div>`;
  }
  function updateEyebrowWarn() {
    const el = document.getElementById('pb-eyebrow-warn');
    if (!el) return;
    const w = eyebrowWarning(String(state.blocks.get('hero.eyebrow') ?? ''), state.h1 || page!.title);
    el.textContent = w; el.hidden = !w;
  }
  function topBody() {
    const h = TOP_NOTES.headline;
    return `<p class="pb-intro">${esc(TOP_INTRO)} ${infoButton('Above the fold')}</p>
      ${eyebrowField()}
      <div class="pb-field">
        <label for="pb-h1">Page headline ${infoButton('H1 / page headline')}</label>
        ${searchFieldsOpen
          ? `<input class="a-input" id="pb-h1" value="${esc(state.h1)}" maxlength="90" />`
          : `<p class="pb-locked">${esc(state.h1 || page!.title)}</p><p class="i-hint">${tmcEdit ? 'Change it under "Check how it shows on Google".' : 'Locked once a page is live, so it keeps its place on Google. Therapy Marketing Co. can change it for you.'}</p>`}
        <p class="i-hint"><b>Why:</b> ${esc(h.why)} <b>Change:</b> ${esc(h.change)} <b>Leave:</b> ${esc(h.leave)} <b>Search:</b> ${esc(h.search ?? '')}</p>
      </div>
      <p class="i-hint"><b>Button:</b> ${esc(TOP_NOTES.button.why)} ${infoButton('Call to action (CTA)')}</p>`;
  }
  function styleChoices(s: FrameworkSection, st: Required<SectionStyle> | undefined) {
    const opts = STYLE_OPTIONS[s.kind] ?? [];
    if (!opts.length || !st || !canSwitch) return '';
    const group = (key: keyof SectionStyle, labels: Record<string, string>, values: string[]) => `
      <div class="pb-style"><span>${key === 'top' ? 'Top of page' : key === 'list' ? 'List style' : 'Background'}</span>
        <div class="pb-seg" role="group">${values.map((v) => `<button type="button" data-style="${s.id}" data-key="${key}" data-value="${v}" aria-pressed="${st[key] === v}">${esc(labels[v])}</button>`).join('')}</div></div>`;
    return `<div class="pb-styles"><p class="i-hint">${esc(LAYOUT_INTRO)}</p>${opts.map((k) =>
      k === 'top' ? group('top', TOP_STYLE_LABELS, topStylesFor(kind!))
        : k === 'list' ? group('list', LIST_STYLE_LABELS, ['cards', 'rows', 'steps'])
          : k === 'surface' ? group('surface', SURFACE_LABELS, ['plain', 'tint']) : '').join('')}</div>`;
  }
  function fieldHtml(b: BlockDef) {
    const v = state.blocks.get(b.key);
    const id = `pb-f-${b.key.replace(/\W/g, '-')}`;
    const help = b.help ? `<p class="i-hint">${esc(b.help)}</p>` : '';
    const max = b.maxLength ? ` maxlength="${b.maxLength}"` : '';
    if (b.kind === 'image') {
      const img = (v ?? {}) as { url?: string; alt?: string };
      return `<div class="pb-field"><label>${esc(b.label)}</label>
        ${img.url ? `<img class="pb-photo" src="${esc(img.url)}" alt="" />` : ''}
        <label class="a-btn i-btn pb-upload">${img.url ? 'Choose a different photo' : 'Upload a photo'}<input type="file" accept="image/*" data-upload="${b.key}" hidden /></label>
        <span class="i-hint" data-upload-status="${b.key}"></span>
        <input class="a-input" data-block="${b.key}" data-part="url" placeholder="Or paste a photo address (https://...)" value="${esc(img.url ?? '')}" />
        <input class="a-input" data-block="${b.key}" data-part="alt" placeholder="Describe the photo (alt text)" value="${esc(img.alt ?? '')}" />
        <p class="i-hint">${esc(TOP_NOTES.photo.search ?? '')} ${infoButton('Alt text')}</p>${help}</div>`;
    }
    // Services overview: one row per service page, with its group.
    const by = b.key.match(/^services\.(facing|who)_groups$/)?.[1] as ServiceGrouping | undefined;
    if (by) {
      const chosen = (Array.isArray(v) ? v : []) as { slug: string; group: string }[];
      return `<div class="pb-field"><label>${esc(b.label)}</label>
        ${services.length ? `<ul class="pb-groups">${services.map((p) => {
          const now = chosen.find((c) => c.slug === p.slug)?.group ?? guessServiceGroup(by, p);
          return `<li><span>${esc(p.title)}</span><select class="a-input" data-group="${b.key}" data-slug="${esc(p.slug)}" aria-label="Group for ${esc(p.title)}">${SERVICE_GROUPS[by].map((g) => `<option value="${g.id}"${g.id === now ? ' selected' : ''}>${esc(g.label)}</option>`).join('')}</select></li>`;
        }).join('')}</ul>` : '<p class="i-hint">No service pages yet.</p>'}</div>`;
    }
    if (b.kind === 'list') {
      const rows = (Array.isArray(v) ? v : []) as Record<string, string>[];
      const fields = b.fields ?? [{ key: 'text', label: 'Line', kind: 'text' as const }];
      return `<div class="pb-field"><label>${esc(b.label)}</label>${help}
        <ol class="pb-list" data-list="${b.key}">${rows.map((r, i) => listRow(b.key, fields, r, i, rows.length)).join('')}</ol>
        <button type="button" class="a-btn i-btn" data-add="${b.key}">Add a line</button></div>`;
    }
    const long = b.kind === 'rich' || (b.maxLength ?? 0) > 140;
    return `<div class="pb-field"><label for="${id}">${esc(b.label)}</label>
      ${long ? `<textarea class="a-input pb-grow" id="${id}" data-block="${b.key}" rows="3"${max}>${esc(v ?? '')}</textarea>`
        : `<input class="a-input" id="${id}" data-block="${b.key}" value="${esc(v ?? '')}"${max}${typeof b.fallback === 'string' && b.fallback ? ` placeholder="${esc(b.fallback)}"` : ''} />`}${help}</div>`;
  }
  function listRow(key: string, fields: ListFieldDef[], r: Record<string, string>, i: number, total: number) {
    return `<li class="pb-row">${fields.map((f) => {
      if (key === 'team.items' && f.key === 'slug') {
        return `<select class="a-input" data-row="${key}" data-i="${i}" data-field="slug" aria-label="Counselor"><option value="">Choose a counselor</option>${(allPages ?? []).map((p) => `<option value="${esc(p.slug)}"${p.slug === r.slug ? ' selected' : ''}>${esc(p.title)}</option>`).join('')}</select>`;
      }
      if (f.from === 'icons') {
        const drawn = document.querySelector(`#pt-icons [data-icon="${CSS.escape(r.icon || 'check-circle')}"]`)?.innerHTML ?? '';
        return `<span class="pt-iconpick"><span class="pt-iconshow" aria-hidden="true">${drawn}</span><select class="a-input" data-row="${key}" data-i="${i}" data-field="${f.key}" aria-label="${esc(f.label)}">${optionsHtml('icons', r[f.key] ?? '', f.empty ?? 'Choose an icon', [])}</select></span>`;
      }
      if (f.from === 'pages') {
        return `<select class="a-input" data-row="${key}" data-i="${i}" data-field="${f.key}" aria-label="${esc(f.label)}">${optionsHtml('pages', r[f.key] ?? '', f.empty ?? 'Choose a page', site as never)}</select>`;
      }
      const choices = key === 'here.items' && f.key === 'slug' ? services.map((p) => [p.slug, p.title])
        : key === 'chooser.items' && f.key === 'href' ? [...allPages, ...services].map((p) => [`/${p.slug}`, p.title]) : null;
      if (choices) {
        const known = choices.some(([c]) => c === r[f.key]);
        return `<select class="a-input" data-row="${key}" data-i="${i}" data-field="${f.key}" aria-label="${esc(f.label)}"><option value="">Choose a page</option>${r[f.key] && !known ? `<option value="${esc(r[f.key])}" selected>${esc(r[f.key])}</option>` : ''}${choices.map(([c, l]) => `<option value="${esc(c)}"${c === r[f.key] ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      }
      const long = f.kind === 'rich';
      return long
        ? `<textarea class="a-input pb-grow" rows="2" data-row="${key}" data-i="${i}" data-field="${f.key}" placeholder="${esc(f.label)}" aria-label="${esc(f.label)}">${esc(r[f.key] ?? '')}</textarea>`
        : `<input class="a-input" data-row="${key}" data-i="${i}" data-field="${f.key}" placeholder="${esc(f.label)}" aria-label="${esc(f.label)}" value="${esc(r[f.key] ?? '')}" />`;
    }).join('')}
      <span class="pb-row-tools">
        <button type="button" class="pb-icon" data-move="${key}" data-i="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
        <button type="button" class="pb-icon" data-move="${key}" data-i="${i}" data-dir="1" ${i === total - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
        <button type="button" class="pb-icon" data-del="${key}" data-i="${i}" aria-label="Remove this line">×</button>
      </span></li>`;
  }

  const sections = $('pb-sections');
  sections.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const toggle = t.closest<HTMLElement>('[data-toggle]');
    if (toggle) { state.open = state.open === toggle.dataset.toggle ? '' : toggle.dataset.toggle!; renderSections(); return; }
    const en = t.closest<HTMLElement>('[data-enable]');
    if (en) { state.enabled.add(en.dataset.enable!); state.open = en.dataset.enable!; renderSections(); markDirty(); return; }
    const dis = t.closest<HTMLElement>('[data-disable]');
    if (dis) {
      const s = fw().sections.find((x) => x.id === dis.dataset.disable)!;
      for (const b of s.blocks) state.blocks.set(b.key, b.kind === 'list' ? [] : '');
      state.enabled.delete(s.id); renderSections(); markDirty(); return;
    }
    const style = t.closest<HTMLElement>('[data-style]');
    if (style) {
      const cur = state.styles[style.dataset.style!] ?? {};
      state.styles[style.dataset.style!] = { ...cur, [style.dataset.key!]: style.dataset.value };
      renderSections(); markDirty(); return;
    }
    const list = (k: string) => [...((state.blocks.get(k) as Record<string, string>[] | undefined) ?? [])];
    const add = t.closest<HTMLElement>('[data-add]');
    if (add) { state.blocks.set(add.dataset.add!, [...list(add.dataset.add!), {}]); renderSections(); markDirty(); return; }
    const del = t.closest<HTMLElement>('[data-del]');
    if (del) { const l = list(del.dataset.del!); l.splice(Number(del.dataset.i), 1); state.blocks.set(del.dataset.del!, l); renderSections(); markDirty(); return; }
    const mv = t.closest<HTMLElement>('[data-move]');
    if (mv) {
      const l = list(mv.dataset.move!); const i = Number(mv.dataset.i); const j = i + Number(mv.dataset.dir);
      [l[i], l[j]] = [l[j], l[i]]; state.blocks.set(mv.dataset.move!, l); renderSections(); markDirty();
    }
  });
  sections.addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const key = input.dataset.upload;
    const file = input.files?.[0];
    if (!key || !file) return;
    const status = sections.querySelector<HTMLElement>(`[data-upload-status="${key}"]`);
    if (status) status.textContent = 'Uploading...';
    // Shrunk to web size first (lib/imageUpload.ts).
    const { url, error } = await uploadImage(supabase, 'site-images', 'content', file);
    if (error || !url) { if (status) status.textContent = `The upload didn't work: ${error}`; return; }
    const img = { ...((state.blocks.get(key) as Record<string, string> | null) ?? {}), url };
    state.blocks.set(key, img);
    renderSections(); markDirty();
  });
  sections.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'pb-h1') { state.h1 = el.value; updateEyebrowWarn(); markDirty(); return; }
    if (el.dataset.block) {
      if (el.dataset.part) {
        const img = { ...((state.blocks.get(el.dataset.block) as Record<string, string> | null) ?? {}) };
        img[el.dataset.part] = el.value;
        state.blocks.set(el.dataset.block, img.url || img.alt ? img : null);
      } else state.blocks.set(el.dataset.block, el.value);
      if (el.dataset.block === 'hero.eyebrow') updateEyebrowWarn();
      markDirty(); return;
    }
    if (el.dataset.row) {
      const drawn = el.parentElement?.querySelector('.pt-iconshow');
      if (drawn) drawn.innerHTML = document.querySelector(`#pt-icons [data-icon="${CSS.escape(el.value || 'check-circle')}"]`)?.innerHTML ?? '';
      const l = [...((state.blocks.get(el.dataset.row) as Record<string, string>[] | undefined) ?? [])];
      l[Number(el.dataset.i)] = { ...l[Number(el.dataset.i)], [el.dataset.field!]: el.value };
      state.blocks.set(el.dataset.row, l); markDirty();
    }
  });
  $('pb-sections').addEventListener('change', (e) => {
    const el = e.target as HTMLSelectElement;
    if (!el.dataset.group) return;
    const rows = ((state.blocks.get(el.dataset.group) as { slug: string; group: string }[] | undefined) ?? []).filter((x) => x.slug !== el.dataset.slug);
    state.blocks.set(el.dataset.group, [...rows, { slug: el.dataset.slug!, group: el.value }]); markDirty();
  });
  function growAll() {
    document.querySelectorAll<HTMLTextAreaElement>('textarea.pb-grow').forEach((t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; });
  }
  document.addEventListener('input', (e) => { const t = e.target as HTMLTextAreaElement; if (t.classList?.contains('pb-grow')) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; } });

  // ---- 4. Google
  function renderGoogle() {
    if (tmcEdit) return renderGoogleTmc();
    const lockNote = '<p class="i-hint">Locked once a page is live, so it keeps its place on Google. Changes go through Therapy Marketing Co.</p>';
    $('pb-google-body').innerHTML = `
      <div class="pb-field"${SEARCH_KINDS.includes(kind) ? '' : ' hidden'}><label>Target search ${infoButton('Target search (keyword)')}</label>
        <p class="pb-locked">${esc(page!.focus_keyword ?? 'Not set yet')}</p>
        ${related.length ? `<p class="i-hint">Related searches ${infoButton('Related searches')}: ${related.slice(0, 8).map(esc).join(', ')}</p>` : ''}</div>
      <div class="pb-field"><label for="pb-title">Google title ${infoButton('Google title (title tag)')}</label>
        ${searchFieldsOpen ? `<input class="a-input" id="pb-title" value="${esc(state.metaTitle)}" maxlength="70" /><p class="i-hint" id="pb-title-n"></p>` : `<p class="pb-locked">${esc(state.metaTitle)}</p>${lockNote}`}</div>
      <div class="pb-field"><label for="pb-desc">Google snippet ${infoButton('Google snippet (meta description)')}</label>
        ${searchFieldsOpen ? `<textarea class="a-input pb-grow" id="pb-desc" rows="2" maxlength="200">${esc(state.metaDescription)}</textarea><p class="i-hint" id="pb-desc-n"></p>` : `<p class="pb-locked">${esc(state.metaDescription)}</p>${lockNote}`}</div>
      <p class="i-hint">The page's facts (license, prices, address, services) are added for Google automatically ${infoButton('Structured data (schema)')}. Every layout is built to load fast on a phone ${infoButton('Page speed')}.</p>`;
    const counts = () => {
      const t = document.getElementById('pb-title-n'); if (t) t.textContent = `${state.metaTitle.length} characters (aim for 50 to 60)`;
      const d = document.getElementById('pb-desc-n'); if (d) d.textContent = `${state.metaDescription.length} characters (aim for 140 to 160)`;
    };
    counts();
    $('pb-google-body').addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement;
      if (el.id === 'pb-title') state.metaTitle = el.value;
      if (el.id === 'pb-desc') state.metaDescription = el.value;
      counts(); markDirty();
    });
  }

  // TMC (agency login) changes a live page's headline and Google settings
  // here, saved straight to the page, as on the old Your website screen.
  function renderGoogleTmc() {
    const isProfile = kind === 'profile';
    $('pb-google-body').innerHTML = `
      <p class="i-hint">Therapy Marketing Co. only: these save straight to the live page.</p>
      ${isProfile ? '' : `<div class="pb-field"><label for="pb-tmc-h1">Page headline ${infoButton('H1 / page headline')}</label><input class="a-input" id="pb-tmc-h1" value="${esc(page!.h1 ?? '')}" maxlength="90" /></div>`}
      <div class="pb-field"><label for="pb-tmc-kw">Target search ${infoButton('Target search (keyword)')}</label><input class="a-input" id="pb-tmc-kw" value="${esc(page!.focus_keyword ?? '')}" maxlength="120" />
        ${related.length ? `<p class="i-hint">Related searches ${infoButton('Related searches')}: ${related.slice(0, 8).map(esc).join(', ')}</p>` : ''}</div>
      <div class="pb-field"><label for="pb-tmc-title">Google title ${infoButton('Google title (title tag)')}</label><input class="a-input" id="pb-tmc-title" value="${esc(page!.meta_title ?? '')}" maxlength="70" /><p class="i-hint" id="pb-tmc-title-n"></p></div>
      <div class="pb-field"><label for="pb-tmc-desc">Google snippet ${infoButton('Google snippet (meta description)')}</label><textarea class="a-input pb-grow" id="pb-tmc-desc" rows="2" maxlength="200">${esc(page!.meta_description ?? '')}</textarea><p class="i-hint" id="pb-tmc-desc-n"></p></div>
      ${page!.nav_placement === 'footer' ? `<div class="pb-field"><label for="pb-tmc-footer">Footer column</label><select class="a-input" id="pb-tmc-footer">${[['explore', 'Explore'], ['company', 'Company'], ['legal', 'Legal']].map(([v, l]) => `<option value="${v}"${(page!.footer_column ?? 'explore') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
      <div class="pb-faq-actions"><button type="button" class="a-btn" id="pb-tmc-save">Save headline and Google settings</button><span class="i-hint" id="pb-tmc-status" role="status"></span></div>`;
    const v = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value.trim() ?? '';
    const counts = () => {
      $('pb-tmc-title-n').textContent = `${v('pb-tmc-title').length} characters (aim for 50 to 60)`;
      $('pb-tmc-desc-n').textContent = `${v('pb-tmc-desc').length} characters (aim for 140 to 160)`;
    };
    counts();
    $('pb-google-body').addEventListener('input', counts);
    $('pb-tmc-save').addEventListener('click', async () => {
      const update: Record<string, string | null> = { focus_keyword: v('pb-tmc-kw') || null, meta_title: v('pb-tmc-title') || null, meta_description: v('pb-tmc-desc') || null };
      if (!isProfile) update.h1 = v('pb-tmc-h1') || null;
      if (page!.nav_placement === 'footer') update.footer_column = v('pb-tmc-footer');
      $('pb-tmc-status').textContent = 'Saving...';
      const { error } = await supabase.from('pages').update(update).eq('id', page!.id);
      if (error) { $('pb-tmc-status').textContent = `Couldn't save: ${error.message}`; return; }
      Object.assign(page!, update);
      if (!isProfile) state.h1 = page!.h1 ?? '';
      state.metaTitle = page!.meta_title ?? ''; state.metaDescription = page!.meta_description ?? '';
      const rebuilt = await triggerRebuild();
      $('pb-tmc-status').textContent = rebuilt.ok ? 'Saved. The live page updates in about 2 minutes.' : 'Saved. The site didn\'t start updating; save again in a minute.';
      if (!legacy) { renderSections(); refreshSide(); }
    });
  }

  // ---- Common questions (page.faqs), on every page
  let faqs = [...(page.faqs ?? [])] as { question: string; answer: string }[];
  function renderFaqs() {
    const body = $('pb-faqs-body');
    if (!canEditWords) {
      body.innerHTML = `<p class="i-hint">Questions visitors ask before they book. Therapy Marketing Co. changes these on your plan.</p>
        ${faqs.length ? `<ol class="pb-faq-list">${faqs.map((f) => `<li><b>${esc(f.question)}</b><span>${esc(f.answer)}</span></li>`).join('')}</ol>` : '<p class="i-hint">No questions yet.</p>'}`;
      return;
    }
    body.innerHTML = `<p class="i-hint">Questions visitors ask before they book, answered in two or three sentences. They show near the bottom of the page, and Google can show them in search results ${infoButton('FAQ')}.</p>
      <ol class="pb-faq-list">${faqs.map((f, i) => `<li>
        <input class="a-input" data-faq="${i}" data-part="question" value="${esc(f.question)}" placeholder="The question" aria-label="Question ${i + 1}" />
        <textarea class="a-input pb-grow" rows="2" data-faq="${i}" data-part="answer" placeholder="The answer" aria-label="Answer ${i + 1}">${esc(f.answer)}</textarea>
        <span class="pb-faq-tools">
          <button type="button" class="pb-icon" data-faq-move="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
          <button type="button" class="pb-icon" data-faq-move="${i}" data-dir="1" ${i === faqs.length - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
          <button type="button" class="pb-icon" data-faq-del="${i}" aria-label="Remove this question">×</button>
        </span></li>`).join('')}</ol>
      <div class="pb-faq-actions">
        <button type="button" class="a-btn i-btn" id="pb-faq-add">Add a question</button>
        <button type="button" class="a-btn" id="pb-faq-save">Save questions</button>
        <span class="i-hint" id="pb-faq-status" role="status"></span>
      </div>`;
    growAll();
  }
  $('pb-faqs-body').addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (!el.dataset.faq) return;
    const i = Number(el.dataset.faq);
    faqs[i] = { ...faqs[i], [el.dataset.part!]: el.value };
    $('pb-faq-status').textContent = 'Not saved yet.';
  });
  $('pb-faqs-body').addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    if (t.id === 'pb-faq-add') { faqs.push({ question: '', answer: '' }); renderFaqs(); return; }
    const del = t.closest<HTMLElement>('[data-faq-del]');
    if (del) { faqs.splice(Number(del.dataset.faqDel), 1); renderFaqs(); $('pb-faq-status').textContent = 'Not saved yet.'; return; }
    const mv = t.closest<HTMLElement>('[data-faq-move]');
    if (mv) { const i = Number(mv.dataset.faqMove); const j = i + Number(mv.dataset.dir); [faqs[i], faqs[j]] = [faqs[j], faqs[i]]; renderFaqs(); $('pb-faq-status').textContent = 'Not saved yet.'; return; }
    if (t.id !== 'pb-faq-save') return;
    const clean = faqs.map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })).filter((f) => f.question || f.answer);
    if (clean.some((f) => !f.question || !f.answer)) { $('pb-faq-status').textContent = 'Each question needs an answer, and each answer a question.'; return; }
    $('pb-faq-status').textContent = 'Saving...';
    const { error } = await supabase.from('pages').update({ faqs: clean }).eq('id', page!.id);
    if (error) { $('pb-faq-status').textContent = `Couldn't save: ${error.message}`; return; }
    faqs = clean; page!.faqs = clean;
    document.dispatchEvent(new Event('page-words-saved'));
    const rebuilt = isLive ? await triggerRebuild() : { ok: true };
    renderFaqs();
    $('pb-faq-status').textContent = !isLive ? 'Saved. They go live when the page is published.' : rebuilt.ok ? 'Saved. The live page updates in about 2 minutes.' : 'Saved. The site didn\'t start updating; save again in a minute.';
    if (!legacy) refreshSide();
  });

  // ---- A live page on its original design: its own sections (step 3)
  let wordsEditor: { isDirty(): boolean } | null = null;
  if (legacy) {
    $('pb-history-slot').append($('words-history'));
    if (isLegal) {
      $('pb-legacy-slot').append($('pb-legal-editor'));
      wordsEditor = initLegalEditor(page, canEditWords, user.id);
    } else {
      $('pb-legacy-slot').append($('pb-legacy-editor'));
      const blocksEditor = initPageBlocksEditor({ canEdit: canEditWords });
      void blocksEditor.open(page as never).then(() => markOriginalSections());
      wordsEditor = blocksEditor;
    }
    initPageWordHistory({
      canRestore: canEditWords,
      isDirty: () => !!wordsEditor?.isDirty(),
      onRestored: async () => { location.reload(); },
    }).show(page as never);
  }
  /** Headings from the original design that have no place in the framework. */
  let leftOver: string[] = [];
  let originalKeys = new Set<string>();
  function sayLeftOver() {
    const one = leftOver.length === 1;
    $('pb-setaside').hidden = leftOver.length === 0;
    $('pb-setaside').textContent = leftOver.length ? `${one ? 'This part' : 'These parts'} of your page ${one ? 'has' : 'have'} no place here and ${one ? 'is' : 'are'} set aside: ${leftOver.join(', ')}. Nothing is deleted.` : '';
  }
  /** Picking a new framework or layout on an original-design page. */
  function leaveOriginalDesign(): boolean {
    if (!canSwitch) return false;
    if (wordsEditor?.isDirty() && !confirm('You have word changes that aren\'t saved. Leave them and rebuild this page with a framework?')) return false;
    if (page!.focus_keyword && !confirm(SWITCH_WARNING)) return false;
    legacy = false;
    if (!['home', 'service', 'profile'].includes(kind)) {
      originalKeys = new Set(state.blocks.keys());
      const from = fromOriginal(kind, state.blocks, wholeFw());
      state.blocks = from.blocks; leftOver = from.left;
      for (const s of fw().sections) if (s.optional && hasWords(s)) state.enabled.add(s.id);
      sayLeftOver();
      state.dirty = true;
    }
    $('pb-legacy-src').append($('pb-legacy-editor'), $('words-history'));
    $('pb-sections').hidden = false; $('pb-write-hint').hidden = false;
    $('pb-save').hidden = false; $('pb-publish').hidden = false;
    document.querySelectorAll<HTMLElement>('.pb-fw-only').forEach((n) => { n.hidden = false; });
    document.querySelectorAll<HTMLElement>('.pb-legacy-only').forEach((n) => { n.hidden = true; });
    const banner = $('pb-mode-banner');
    banner.hidden = false;
    banner.textContent = 'Rebuilding this page. Nothing changes on your live site until you publish. Your words carry over where they fit.';
    renderFrameworks(); renderLayouts(); renderSections(); refreshSide();
    return true;
  }

  // ---- Side: checks and sketch
  let checks: PageCheck[] = [];
  let triedPublish = false;
  function refreshSide() {
    const f = fw();
    checks = runPageChecks({
      pageKind: kind!, h1: state.h1 || page!.title, metaTitle: state.metaTitle, metaDescription: state.metaDescription,
      targetSearch: page!.focus_keyword ?? '', framework: f, blocks: state.blocks, faqs: page!.faqs ?? [],
      related, enabledOptional: [...state.enabled], sameSearch, live: isLive,
      facts: {
        reason: page!.location_reason && page!.location_state ? page!.location_reason : null, place: cityOf(page!.area_served_name),
        hasRates: team.some((c) => typeof c.session_rate_usd === 'number'), hasPhone: !!biz?.telephone,
        hasAddress: !!biz?.street_address, hasHours: Array.isArray(biz?.opening_hours) && biz.opening_hours.length > 0,
      },
      copy: kind === 'location' ? closestCopy(pageSentences(state.blocks, new Set(f.sections.flatMap((x) => x.blocks.map((b) => b.key)))), otherCopy, placeNames()) : null,
    });
    // In page order: the top of the page first, then each section.
    const steps = checks.filter((c) => c.level === 'block').sort((a, b) => Number(b.id === 'top:subhead') - Number(a.id === 'top:subhead'));
    const done = steps.filter((c) => c.ok).length;
    const tips = checks.filter((c) => c.level === 'warn' && !c.ok);
    const row = (c: PageCheck) => {
      const state3 = c.ok ? 'done' : c.todo && !triedPublish ? 'todo' : 'fix';
      const text = state3 === 'fix' ? c.message : c.label ?? c.message;
      const link = c.ok || !c.fix ? '' : c.fix.href ? `<a class="a-link" href="${withBase(c.fix.href)}">Fix it</a>` : `<button type="button" class="a-link" data-fix-section="${c.fix.section ?? ''}" data-fix-field="${c.fix.field ?? ''}">${state3 === 'fix' ? 'Fix it' : 'Go to it'}</button>`;
      return `<li class="pb-step-row is-${state3}"><span class="pb-dot" aria-hidden="true">${state3 === 'done' ? '✓' : state3 === 'fix' ? '!' : ''}</span>
        <p><span class="a-sr">${state3 === 'done' ? 'Done: ' : state3 === 'fix' ? 'Needs a fix: ' : 'To do: '}</span>${esc(text)}${state3 === 'fix' && c.term ? ` ${infoButton(c.term)}` : ''}</p>${link}${state3 === 'fix' && c.sentences?.length ? `<ul class="pb-same">${c.sentences.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</li>`;
    };
    const group = (title: string, items: PageCheck[]) => items.length ? `<h3 class="pb-group">${esc(title)}</h3><ul class="pb-steps">${items.map(row).join('')}</ul>` : '';
    $('pb-checks').innerHTML = `
      <p class="pb-progress"><b>${done} of ${steps.length} done</b><span class="pb-bar"><i style="width:${steps.length ? Math.round((done / steps.length) * 100) : 0}%"></i></span></p>
      ${done === steps.length && tips.length === 0 ? `<p class="pb-allset">${esc(PUBLISH_OK)}</p>` : ''}
      ${group(PROGRESS_GROUPS.write, steps.filter((c) => !c.id.startsWith('search:')))}
      ${group(PROGRESS_GROUPS.google, steps.filter((c) => c.id.startsWith('search:')))}
      ${tips.length ? `<h3 class="pb-group">${esc(PROGRESS_GROUPS.tips)}</h3><ul class="pb-tips">${tips.map((c) => `<li><p>${esc(c.message)}</p>${c.fix?.href ? `<a class="a-link" href="${withBase(c.fix.href)}">Fix it</a>` : c.fix ? `<button type="button" class="a-link" data-fix-section="${c.fix.section ?? ''}" data-fix-field="${c.fix.field ?? ''}">Show me</button>` : ''}</li>`).join('')}</ul>` : ''}`;
    // Sketch
    const lay = LAYOUT_BY_ID[state.layout] ?? LAYOUT_BY_ID[DEFAULT_LAYOUT];
    const drawn = f.sections.filter((s) => s.kind !== 'card' && (!s.optional || state.enabled.has(s.id)));
    const st = resolveStyles(lay, kind!, drawn, state.styles);
    const topStyle = st.top?.top ?? topDefault(lay, kind);
    $('pb-wire').innerHTML = drawn.map((s) => {
      const head = s.id === 'top' ? (state.h1 || page!.title) : String(state.blocks.get(s.blocks.find((b) => b.key.endsWith('.heading'))?.key ?? '') ?? '') || s.name;
      if (s.kind === 'top') return `<div class="wf wf-top wf-${topStyle}"><b>${esc(head)}</b><span>${esc(String(state.blocks.get('hero.subhead') ?? ''))}</span>${topStyle === 'form' ? '<i>Form</i>' : '<i>Button</i>'}</div>`;
      if (s.kind === 'request' && topStyle === 'form') return '<div class="wf wf-close">Closing band, links up to the form</div>';
      return `<div class="wf wf-${s.kind}${st[s.id]?.surface === 'tint' || s.kind === 'faith' ? ' is-tint' : ''}${sectionEmpty(s) && s.required ? ' is-empty' : ''}">${esc(head)}</div>`;
    }).join('');
  }
  $('pb-checks').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fix-section], [data-fix-field]');
    if (!b) return;
    const field = b.dataset.fixField;
    if (field === 'meta_title' || field === 'meta_description') { $('pb-google').scrollIntoView({ behavior: 'smooth' }); document.getElementById(field === 'meta_title' ? 'pb-title' : 'pb-desc')?.focus(); return; }
    if (b.dataset.fixSection === 'place') { $('pb-sec-place').scrollIntoView({ behavior: 'smooth' }); return; }
    if (field === 'faqs') { $('faqs').scrollIntoView({ behavior: 'smooth' }); return; }
    state.open = field === 'h1' ? 'top' : b.dataset.fixSection || 'top';
    renderSections();
    document.getElementById(`pb-sec-${state.open}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (field === 'h1') document.getElementById('pb-h1')?.focus();
  });

  // ---- Save, publish, bring back
  function draftRow() {
    const blocks: Record<string, unknown> = {};
    for (const [k, v] of state.blocks) blocks[k] = v;
    return {
      page_id: page!.id, framework: state.framework, layout: state.layout, section_styles: state.styles,
      topic_kind: page!.topic_kind, blocks, updated_at: new Date().toISOString(), updated_by: user.id,
      h1: searchFieldsOpen ? state.h1 : null, meta_title: searchFieldsOpen ? state.metaTitle : null,
      meta_description: searchFieldsOpen ? state.metaDescription : null,
    };
  }
  async function saveDraft(): Promise<boolean> {
    const { error } = await supabase.from('page_drafts').upsert(draftRow());
    if (error) { $('pb-status').textContent = `Couldn't save the draft: ${error.message}`; return false; }
    state.dirty = false; state.draftSavedAt = new Date().toISOString(); $('pb-status').textContent = `Draft saved ${mdy(new Date().toISOString())}. Nothing on your live site has changed.`;
    return true;
  }
  $('pb-save').addEventListener('click', () => void saveDraft());
  $('pb-publish').addEventListener('click', async () => {
    refreshSide();
    if (!canPublish(checks)) {
      guide?.hide();
      triedPublish = true; refreshSide();
      $('pb-checks').scrollIntoView({ behavior: 'smooth' });
      $('pb-status').textContent = 'A few things are needed before this page can go live. They\'re marked in red under "Your progress".';
      return;
    }
    // First publish of a live page from its original design is a switch too.
    if (!page!.framework && page!.status !== 'placeholder' && page!.focus_keyword && !confirm(SWITCH_WARNING)) return;
    if (!confirm(PUBLISH_OK)) return;
    if (!(await saveDraft())) return;
    const { error } = await supabase.rpc('publish_page_draft', { p_page_id: page!.id });
    if (error) { $('pb-status').textContent = `Couldn't publish: ${error.message}`; return; }
    const rebuilt = await triggerRebuild();
    $('pb-status').textContent = rebuilt.ok ? 'Published. Your site updates in about 2 minutes.' : 'Published. The site didn\'t start updating; try Publish again in a minute.';
    page!.status = page!.status === 'placeholder' ? 'content-complete' : page!.status;
    page!.framework = state.framework;
    state.draftSavedAt = null;
    await guide?.published();
  });
  root.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-version]');
    if (!b || !confirm(BRING_BACK(b.dataset.date!))) return;
    const { error } = await supabase.rpc('bring_back_page_version', { p_version_id: b.dataset.version });
    if (error) { $('pb-status').textContent = `Couldn't bring it back: ${error.message}`; return; }
    await triggerRebuild();
    location.reload();
  });
  window.addEventListener('beforeunload', (e) => { if (state.dirty || wordsEditor?.isDirty()) e.preventDefault(); });

  // ---- The guide for a page that slipped: marks on the sections, both for
  // framework sections (drawn in renderSections) and the original design's own.
  const originalForm = () => document.querySelector<HTMLElement>('#pb-legacy-slot .pt-form:not([hidden])');
  function markOriginalSections() {
    if (!legacy || !guide) return;
    originalForm()?.querySelectorAll<HTMLElement>('.pt-sec').forEach((sec) => {
      const keys = [...sec.querySelectorAll<HTMLElement>('.pt-field')].map((f) => f.dataset.key!);
      sec.querySelectorAll('.pg-tag, .pg-advice').forEach((n) => n.remove());
      sec.querySelector('.pt-chev')!.insertAdjacentHTML('beforebegin', guide!.tag(keys));
      sec.querySelector('.pt-sec-body')!.insertAdjacentHTML('afterbegin', guide!.advice(keys));
    });
  }
  if (pageGuide) {
    const sectionWith = (block: string) => fw().sections.find((s) => s.blocks.some((b) => b.key === block));
    const originalField = (block: string) => originalForm()?.querySelector<HTMLElement>(`.pt-field[data-key="${CSS.escape(block)}"]`);
    guide = initPageGuide(pageGuide, {
      canWork: canEditWords && (user.role === 'agency' || !doneForYou),
      weDoIt: user.role !== 'agency' && doneForYou,
      has: (block) => (block === 'faqs' ? showsFaqs : legacy ? !!originalField(block) : !!sectionWith(block)),
      go: (block) => {
        if (block === 'faqs') { $('faqs').scrollIntoView({ behavior: 'smooth' }); return; }
        if (legacy) {
          const sec = originalField(block)?.closest<HTMLElement>('.pt-sec');
          if (!sec) return;
          if (!sec.classList.contains('is-open')) sec.querySelector<HTMLElement>('.pt-sec-head')!.click();
          sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        const s = sectionWith(block);
        if (!s) return;
        if (s.optional) state.enabled.add(s.id);
        state.open = s.id;
        renderSections();
        document.getElementById(`pb-sec-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
      unpublished: () => (legacy ? !!wordsEditor?.isDirty() : state.dirty || !!state.draftSavedAt) || JSON.stringify(faqs) !== JSON.stringify(page!.faqs ?? []),
      redraw: () => {
        if (!guide) return;
        $('pb-faqs-tag').innerHTML = guide.tag(['faqs']); $('pb-faqs-advice').innerHTML = guide.advice(['faqs']);
        markOriginalSections();
        if (!legacy) renderSections();
      },
    });
    // Words saved straight to the live page (an original design, or the questions).
    document.addEventListener('page-words-saved', () => void guide?.published());
  }
  renderFrameworks(); renderLayouts(); renderSections(); renderGoogle(); renderFaqs(); refreshSide();
  if (guide) { $('pb-faqs-tag').innerHTML = guide.tag(['faqs']); $('pb-faqs-advice').innerHTML = guide.advice(['faqs']); markOriginalSections(); }
}

// ---------------------------------------------------------------------------
// Creating a page (owner and TMC only)

interface CheckResult {
  result: 'ok' | 'low_demand' | 'collision' | 'overlap'; search: string; monthly_searches: number | null; difficulty: number | null;
  conflict: { page_id: string; title: string; slug: string; search: string } | null; shared_results: number | null;
  related: { search: string; monthly_searches: number | null }[]; suggestions: { search: string; monthly_searches: number | null }[];
}

function initNewPage(user: AdminUser) {
  const root = $('pb-root');
  if (!(user.role === 'owner' || user.role === 'agency')) { root.innerHTML = '<p class="i-muted">The practice owner creates new pages.</p>'; return; }
  const dfy = supabase.from('business').select('service_plan').limit(1).maybeSingle().then(({ data }) => data?.service_plan === 'done_for_you');
  const st: { kind: PageKind; topic: 'problem' | 'goal' | 'approach'; name: string; check: CheckResult | null; reason: string } = { kind: 'service', topic: 'problem', name: '', check: null, reason: '' };
  root.innerHTML = `
    <section class="t-card pb-new">
      <h2>Create a page</h2>
      <p class="i-hint">Every new page aims at one search on Google that none of your other pages aim at. We check it with real search data before the page is created.</p>
      <div class="pb-field"><label>What kind of page?</label>
        <div class="pb-seg" id="pb-kind"><button type="button" data-kind="service" aria-pressed="true">A service</button><button type="button" data-kind="profile" aria-pressed="false">A counselor</button><button type="button" data-kind="location" aria-pressed="false">A place you serve</button></div></div>
      <div id="pb-place-wrap" class="pb-new-place" hidden>
        <div class="pb-place-row">
          <div class="pb-field"><label for="pb-new-place">Which place is this page for?</label><input class="a-input" id="pb-new-place" maxlength="60" /><p class="i-hint">A city, a town or a part of town.</p></div>
          <div class="pb-field"><label for="pb-new-state">State</label><select class="a-input" id="pb-new-state">${stateOptions('')}</select></div>
        </div>
        <div class="pb-field"><label>What's true about serving this place?</label>
          <p class="i-hint">Google wants a real reason for a page like this. Pick the one that fits.</p>
          <div class="pb-seg pb-reasons" id="pb-new-reason">${Object.entries(LOCATION_REASONS).map(([k, l]) => `<button type="button" data-why="${k}" aria-pressed="false"${k === 'online' ? ' hidden' : ''}>${esc(l)}</button>`).join('')}<button type="button" data-why="none" aria-pressed="false">None of these fit.</button></div></div>
        <p class="pb-warnbox" id="pb-new-none" hidden></p>
        <div class="pb-field" id="pb-new-fact-wrap"><label for="pb-new-fact">Tell us one thing that's true only here.</label>
          <p class="i-hint">The drive, a landmark, the neighborhoods clients come from. This becomes the start of your page.</p>
          <textarea class="a-input" id="pb-new-fact" rows="3" maxlength="500"></textarea></div>
      </div>
      <div class="pb-field" id="pb-topic-wrap"><label>What's this page about?</label>
        <p class="i-hint">Is this page about a struggle (like anxiety), a goal (like a stronger marriage), or a type of therapy (like EMDR)? We'll recommend the framework that fits.</p>
        <div class="pb-seg" id="pb-topic"><button type="button" data-topic="problem" aria-pressed="true">A struggle</button><button type="button" data-topic="goal" aria-pressed="false">A goal</button><button type="button" data-topic="approach" aria-pressed="false">A type of therapy</button></div></div>
      <div id="pb-rest" class="pb-new-place"><div class="pb-field"><label for="pb-name">Page name</label><input class="a-input" id="pb-name" placeholder="Grief Counseling" maxlength="70" /></div>
      <div class="pb-field"><label for="pb-search">What should it show up for on Google? ${infoButton('Target search (keyword)')}</label>
        <p class="i-hint">Type what someone would search, or pick a suggestion. We show how many people search it each month in your area and how hard it is to rank for.</p>
        <div class="pb-inline"><input class="a-input" id="pb-search" placeholder="grief counseling louisville" maxlength="120" /><button type="button" class="a-btn" id="pb-check">Check this search</button></div></div>
      <div id="pb-result" aria-live="polite"></div>
      <div class="pb-field" id="pb-create-wrap" hidden><label for="pb-slug">Page address</label><input class="a-input" id="pb-slug" />
        <button type="button" class="a-btn a-btn-primary" id="pb-create">Create the page</button><p class="i-hint" id="pb-create-status"></p></div></div>
    </section>`;
  const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const seg = (id: string, attr: string, set: (v: string) => void) => $(id).addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>(`[data-${attr}]`); if (!b) return;
    $(id).querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); set(b.getAttribute(`data-${attr}`)!);
  });
  const val = (id: string) => ($(id) as HTMLInputElement).value.trim();
  let nameTyped = false;
  let searchTyped = false;
  // The practice's counselors (for licenses) and its main location page.
  let team: SitePage[] = [];
  let mainPlace: { title: string; id: string } | null = null;
  void Promise.all([
    supabase.from('pages').select(SITE_PAGE_COLUMNS).in('page_type', ['Counselor Profile', 'Service Area', 'Service Areas Overview', 'Homepage']).eq('status', 'content-complete').order('nav_order'),
    supabase.from('business').select('address_locality, address_region').limit(1).maybeSingle(),
  ]).then(([{ data: rows }, { data: b }]) => {
    const all = (rows ?? []) as unknown as SitePage[];
    team = all.filter((p) => p.page_type === 'Counselor Profile');
    const areas = all.filter((p) => p.page_type === 'Service Area');
    const home = String(b?.address_locality ?? '').toLowerCase();
    mainPlace = (home && areas.find((p) => (p.area_served_name ?? p.title).toLowerCase().includes(home))) || areas[0] || all.find((p) => p.page_type === 'Service Areas Overview') || all.find((p) => p.page_type === 'Homepage') || null;
    if (!val('pb-new-state')) ($('pb-new-state') as HTMLSelectElement).value = stateName(b?.address_region);
    placeChanged();
  });
  const mainLink = () => (mainPlace ? `<a class="a-link" href="${withBase(`/admin/content/page-builder/?page=${mainPlace.id}`)}">${esc(mainPlace.title)}</a>` : 'main location');
  const resetCheck = () => { st.check = null; $('pb-result').innerHTML = ''; $('pb-create-wrap').hidden = true; };
  function placeChanged() {
    if (st.kind !== 'location') return;
    const online = $('pb-new-reason').querySelector<HTMLElement>('[data-why="online"]')!;
    online.hidden = !canMeetOnline(val('pb-new-state'), team).length;
    if (online.hidden && st.reason === 'online') { st.reason = ''; online.setAttribute('aria-pressed', 'false'); }
    const none = st.reason === 'none';
    $('pb-new-none').hidden = !none; $('pb-new-fact-wrap').hidden = none; $('pb-rest').hidden = none;
    $('pb-new-none').innerHTML = `Then this place doesn't need its own page yet. Mention it on your ${mainLink()} page instead.`;
    const place = val('pb-new-place');
    if (place && !nameTyped) { ($('pb-name') as HTMLInputElement).value = `Counseling in ${place}`; ($('pb-slug') as HTMLInputElement).value = slugify(`${place} counseling`); }
    if (place && !searchTyped) {
      const code = Object.entries(STATES).find(([, n]) => n === val('pb-new-state'))?.[0] ?? '';
      const next = `counseling ${place} ${code}`.trim().toLowerCase();
      if (val('pb-search') !== next) { ($('pb-search') as HTMLInputElement).value = next; resetCheck(); }
    }
  }
  $('pb-new-place').addEventListener('input', placeChanged);
  $('pb-new-state').addEventListener('change', placeChanged);
  $('pb-name').addEventListener('input', () => { nameTyped = !!val('pb-name'); });
  $('pb-search').addEventListener('input', () => { searchTyped = !!val('pb-search'); });
  seg('pb-new-reason', 'why', (v) => { st.reason = v; placeChanged(); });
  seg('pb-kind', 'kind', (v) => {
    st.kind = v as PageKind;
    $('pb-topic-wrap').hidden = v !== 'service'; $('pb-place-wrap').hidden = v !== 'location'; $('pb-rest').hidden = v === 'location' && st.reason === 'none';
    // Words filled in for another kind of page don't carry over.
    if (!nameTyped) { ($('pb-name') as HTMLInputElement).value = ''; ($('pb-slug') as HTMLInputElement).value = ''; }
    if (!searchTyped) { ($('pb-search') as HTMLInputElement).value = ''; resetCheck(); }
    placeChanged();
  });
  seg('pb-topic', 'topic', (v) => { st.topic = v as typeof st.topic; });
  $('pb-name').addEventListener('input', () => { ($('pb-slug') as HTMLInputElement).value = slugify(($('pb-name') as HTMLInputElement).value); });

  const fmt = (n: number | null) => (n === null ? 'Not enough data' : `${n.toLocaleString()} a month`);
  async function check(search: string) {
    const out = $('pb-result');
    out.innerHTML = '<p class="i-hint">Checking Google...</p>';
    $('pb-create-wrap').hidden = true;
    const { data, error } = await supabase.functions.invoke('check-page-target', { body: { search } });
    if (error) {
      const ctx = (error as { context?: Response }).context;
      const body = ctx ? await ctx.json().catch(() => null) : null;
      out.innerHTML = body?.error === 'search_data_down'
        ? '<p class="pb-check is-block">We couldn\'t reach the search data just now, so this search isn\'t checked yet. Try again in a few minutes.</p>'
        : body?.error === 'daily_limit'
        ? `<p class="pb-check is-warn">You've checked ${esc(body.checked_today)} searches today. You can check more tomorrow, or pick one you've already checked.</p>`
        : `<p class="pb-check is-block">${esc(body?.error ?? 'The check didn\'t work. Try again in a minute.')}</p>`;
      return;
    }
    const r = data as CheckResult; st.check = r;
    const facts = `<p class="pb-facts"><b>${esc(r.search)}</b>: ${fmt(r.monthly_searches)} · ${esc(difficultyLabel(r.difficulty))}${r.difficulty !== null ? ` (${r.difficulty})` : ''}</p>`;
    const sugg = r.suggestions.length ? `<ul class="pb-sugg">${r.suggestions.map((s) => `<li><button type="button" class="a-link" data-try="${esc(s.search)}">${esc(s.search)}</button> <span class="i-muted">${fmt(s.monthly_searches)}</span></li>`).join('')}</ul>` : '<p class="i-hint">Try adding who it\'s for or where, like "for teens" or your neighborhood.</p>';
    if (r.result === 'collision' || r.result === 'overlap') {
      const name = esc(r.conflict?.title ?? 'another');
      out.innerHTML = `${facts}<div class="pb-block">
        <p><b>Your ${name} page already aims at this search.</b></p>
        <p>${r.result === 'overlap'
          ? `Google treats "${esc(r.search)}" and "${esc(r.conflict?.search)}" as the same: ${esc(r.shared_results)} of the top 10 results are the same pages. Your ${name} page already aims at "${esc(r.conflict?.search)}", so this would compete with it.`
          : `When two of your pages aim at the same search, Google picks one and often ranks both lower. So we can't create this page for "${esc(r.search)}".`} ${infoButton('Search collision (cannibalization)')}</p>
        <p>You can:</p>
        <ul><li><a class="a-link" href="${withBase(`/admin/content/page-builder/?page=${r.conflict?.page_id}`)}">Improve ${name} instead.</a></li>
          <li>Pick a narrower search. These don't collide:${sugg}</li>
          ${(await dfy) ? '<li>Ask Therapy Marketing Co. We\'ll suggest the right search for this page.</li>' : ''}</ul></div>`;
      return;
    }
    if (r.result === 'low_demand' && st.kind === 'location') {
      out.innerHTML = `${facts}<div class="pb-warnbox"><p>Almost nobody searches for counseling in ${esc(val('pb-new-place') || 'this place')} each month. A line on your ${esc(mainPlace?.title ?? 'main location')} page will do more for you than a page of its own.</p>
        <p class="pb-inline-btns">${mainPlace ? `<a class="a-btn" href="${withBase(`/admin/content/page-builder/?page=${mainPlace.id}`)}">Open ${esc(mainPlace.title)} page</a>` : ''}<button type="button" class="a-btn" data-anyway>Create it anyway</button></p></div>`;
      return;
    }
    if (r.result === 'low_demand') {
      out.innerHTML = `${facts}<div class="pb-warnbox"><p>About ${esc(r.monthly_searches ?? 0)} people search this each month near you. The page can still help visitors who find it from your other pages, but it won't bring many from Google. Continue, or pick a search with more demand?</p>${sugg}</div>`;
    } else out.innerHTML = `${facts}<p class="pb-check is-ok">No other page aims at this search. You can create the page.</p>`;
    $('pb-create-wrap').hidden = false;
  }
  // A new search needs a new check before the page can be created.
  $('pb-search').addEventListener('input', () => {
    if (st.check && ($('pb-search') as HTMLInputElement).value.trim().toLowerCase() !== st.check.search) {
      st.check = null; $('pb-result').innerHTML = ''; $('pb-create-wrap').hidden = true;
    }
  });
  $('pb-check').addEventListener('click', () => { const s = ($('pb-search') as HTMLInputElement).value.trim(); if (s) void check(s); });
  $('pb-result').addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-anyway]')) { $('pb-create-wrap').hidden = false; return; }
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-try]'); if (!b) return;
    ($('pb-search') as HTMLInputElement).value = b.dataset.try!; searchTyped = true; void check(b.dataset.try!);
  });
  // From "Create these pages": the name and search are filled in and checked.
  const asked = new URLSearchParams(location.search);
  if (asked.get('name')) { ($('pb-name') as HTMLInputElement).value = asked.get('name')!; nameTyped = true; ($('pb-slug') as HTMLInputElement).value = slugify(asked.get('name')!); }
  if (asked.get('search')) { ($('pb-search') as HTMLInputElement).value = asked.get('search')!; searchTyped = true; void check(asked.get('search')!.trim()); }
  $('pb-create').addEventListener('click', async () => {
    const name = ($('pb-name') as HTMLInputElement).value.trim();
    const slug = ($('pb-slug') as HTMLInputElement).value.trim();
    if (!name || !slug || !st.check) { $('pb-create-status').textContent = 'Add a page name and check a search first.'; return; }
    const place = st.kind === 'location';
    if (place && (!val('pb-new-place') || !val('pb-new-state') || !st.reason)) { $('pb-create-status').textContent = 'Fill in the place, its state and what\'s true about serving it first.'; return; }
    if (place && !val('pb-new-fact')) { $('pb-create-status').textContent = 'Tell us one thing that\'s true only here first.'; return; }
    const f: Framework = recommendedFramework(st.kind, st.kind === 'service' ? st.topic : null);
    const { data, error } = await supabase.rpc('builder_create_page', {
      p_title: name, p_slug: slug, p_page_type: place ? 'Service Area' : st.kind === 'service' ? 'Service Hub' : 'Counselor Profile',
      p_search: st.check.search, p_topic_kind: st.kind === 'service' ? st.topic : null, p_framework: f.id, p_layout: DEFAULT_LAYOUT,
      ...(place ? { p_place: val('pb-new-place'), p_state: val('pb-new-state'), p_reason: st.reason, p_local_fact: val('pb-new-fact') } : {}),
    });
    if (error) { $('pb-create-status').textContent = error.message; return; }
    // The idea it came from now points at the page, so the list says "Finish it".
    if (asked.get('idea')) await supabase.from('content_plan_items').update({ linked_page_id: data }).eq('id', asked.get('idea')!);
    location.href = withBase(`/admin/content/page-builder/?page=${data}`);
  });
}
