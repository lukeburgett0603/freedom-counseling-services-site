// A slipped page's guide, beside its words in the Page Builder (approved by
// Luke 12/31/2026; page_guides, migration 0112). The banner says what
// happened, the panel says what to do, and each section is marked "Change
// this", "Fixed" or "Leave as is". Publishing the changes, with every fix
// checked off, moves the page to "Fixed, waiting on Google".
import { supabase } from './adminAuth';
import { withBase } from './url';
import { CONFIDENCE, usDay, type GuideFix, type PageGuide } from './pageWork';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export interface GuideHooks {
  /** Can check things off: not on Done for You (unless it's us), and not a login that can't save words. */
  canWork: boolean;
  /** Done for You, seen by the practice: Therapy Marketing Co. makes the changes. */
  weDoIt: boolean;
  /** Is this text block somewhere on the page ("faqs" counts)? */
  has(block: string): boolean;
  /** Open the section holding this text block. */
  go(block: string): void;
  /** Changes on this screen that aren't on the live page yet. */
  unpublished(): boolean;
  /** Redraw the section marks. */
  redraw(): void;
}

// Words to start from may use the fill-ins, so say what they turn into.
const starter = (f: GuideFix) => `<b>Words to start from:</b> ${esc(f.starter)}${f.starter!.includes('{rate_range}') ? ' <small>{rate_range} turns into your prices on the page.</small>' : ''}`;

/** The page's open guide, with this week's position, or null. */
export async function loadPageGuide(pageId: string): Promise<PageGuide | null> {
  const { data } = await supabase.from('page_guides').select('*').eq('page_id', pageId).in('status', ['ready', 'fixed']).limit(1).maybeSingle<PageGuide>();
  const main = data?.searches?.[0];
  if (!data || !main) return null;
  const { data: kws } = await supabase.from('target_keywords').select('id, keyword').eq('status', 'active');
  const kw = ((kws ?? []) as { id: string; keyword: string }[]).find((k) => k.keyword.trim().toLowerCase() === main.search.trim().toLowerCase());
  if (kw) {
    const { data: last } = await supabase.from('keyword_rank_snapshots').select('position').eq('target_keyword_id', kw.id).order('checked_at', { ascending: false }).limit(1);
    if (last?.[0]) main.now = (last[0] as { position: number | null }).position;
  }
  return data;
}

export function initPageGuide(g: PageGuide, hooks: GuideHooks) {
  const banner = document.getElementById('pb-guide-banner')!;
  const panel = document.getElementById('pb-guide')!;
  const grid = document.querySelector<HTMLElement>('.pb-grid')!;
  const fixes = g.guide.fixes ?? [];
  let shown = g.status === 'ready' && !hooks.weDoIt;
  let note = '';
  const done = (i: number) => g.done_fixes.includes(i);
  const left = () => fixes.length - g.done_fixes.length;
  const things = (n: number) => (n === 1 ? 'one thing' : `${n} things`);

  function headline(): { title: string; text: string } {
    const s = g.searches[0];
    if (g.status === 'fixed') return { title: `Fixed ${usDay(g.fixed_at)}, waiting on Google`, text: `Google takes a few weeks to notice a change, so leave this page alone for now. We check it again ${usDay(g.check_on)}.` };
    const page = (n: number) => Math.ceil(n / 10);
    const title = s.now === null ? "This page fell out of Google's first 100 results"
      : page(s.now) > page(s.usual) ? `This page slipped to page ${page(s.now)} on Google` : 'This page slipped on Google';
    const moved = `It was #${s.usual}${s.now === null ? '' : ` and is now #${s.now}`} for "${s.search}".`;
    return { title, text: hooks.weDoIt ? `${moved} We're fixing it for you, so there's nothing you need to do.` : hooks.canWork ? `${moved} We wrote you a guide with ${things(fixes.length)} to fix.` : `${moved} The guide has ${things(fixes.length)} to fix.` };
  }

  function draw() {
    const h = headline();
    banner.hidden = false;
    banner.innerHTML = `<div><h2>${esc(h.title)}</h2><p>${esc(h.text)}</p>${note ? `<p class="pg-note" role="status">${note}</p>` : ''}</div>
      <button type="button" class="a-btn" id="pg-toggle" aria-expanded="${shown}" aria-controls="pb-guide">${shown ? 'Hide the guide' : 'Read the guide'}</button>`;
    grid.classList.toggle('is-guided', shown);
    panel.hidden = !shown;
    const part = (title: string, body: string) => (body ? `<h3>${title}</h3>${body}` : '');
    const p = (t?: string) => (t ? `<p>${esc(t)}</p>` : '');
    panel.innerHTML = `<h2>Your guide<span class="t-aside">${g.done_fixes.length} of ${fixes.length} done</span></h2>
      ${part("What's going on", p(g.guide.going_on))}
      ${part('How we know', p(g.guide.how_we_know))}
      ${part('What to do', `<ul class="pg-fixes">${fixes.map((f, i) => `<li>
        <input type="checkbox" id="pg-fix-${i}" data-fix="${i}" ${done(i) ? 'checked' : ''} ${hooks.canWork && g.status === 'ready' ? '' : 'disabled'} />
        <div><label for="pg-fix-${i}">${esc(f.title)}</label><span class="pg-sure">${CONFIDENCE[f.confidence]}</span><p>${esc(f.what)}</p>
          ${f.starter ? `<p class="pg-starter">${starter(f)}</p>` : ''}
          ${f.block && hooks.has(f.block) ? `<button type="button" class="a-link" data-go="${esc(f.block)}" aria-label="${esc(`Go to this section: ${f.title}`)}">Go to this section</button>` : ''}</div></li>`).join('')}</ul>`)}
      ${part('Leave alone', g.guide.leave_alone?.length ? `<ul class="pg-leave">${g.guide.leave_alone.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '')}
      ${part('Why this works', p(g.guide.why))}
      ${part("What words can't fix", p(g.guide.cant_fix))}
      <p><a class="a-link" href="${withBase('/admin/links')}">Open Links and listings</a></p>`;
    hooks.redraw();
  }

  async function save(change: { p_done?: number[]; p_published?: boolean | null; p_finish?: boolean }): Promise<boolean> {
    const { data, error } = await supabase.rpc('page_guide_update', { p_guide_id: g.id, ...change });
    if (error) { note = `Couldn't save that: ${esc(error.message)}`; draw(); return false; }
    const row = (Array.isArray(data) ? data[0] : data) as PageGuide | null;
    if (row) Object.assign(g, { status: row.status, done_fixes: row.done_fixes, fixed_at: row.fixed_at, check_on: row.check_on });
    if (g.status === 'fixed') { note = ''; shown = false; }
    return true;
  }

  banner.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    if (t.id === 'pg-toggle') { shown = !shown; draw(); document.getElementById('pg-toggle')?.focus(); }
    if (t.id === 'pg-finish' && (await save({ p_finish: true }))) draw();
  });
  panel.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-go]');
    if (b) hooks.go(b.dataset.go!);
  });
  panel.addEventListener('change', async (e) => {
    const box = e.target as HTMLInputElement;
    if (!box.dataset.fix) return;
    const i = Number(box.dataset.fix);
    const next = box.checked ? [...g.done_fixes, i] : g.done_fixes.filter((x) => x !== i);
    note = '';
    // Words changed on this screen but not published yet: nothing starts until they are.
    const waiting = hooks.unpublished();
    if (!(await save({ p_done: next, ...(waiting ? { p_published: false } : {}) }))) return;
    if (g.status === 'ready' && !left()) note = 'Everything is checked off. Publish your changes, and we\'ll check this page again in four weeks.';
    draw();
    document.getElementById(`pg-fix-${i}`)?.focus();
  });
  draw();

  const matching = (keys: string[]) => fixes.map((f, i) => ({ f, i })).filter(({ f }) => f.block && keys.includes(f.block));
  return {
    /** "Change this", "Fixed" or "Leave as is", for a section's row. */
    tag(keys: string[]): string {
      if (!shown || g.status !== 'ready') return '';
      const m = matching(keys);
      if (!m.length) return '<span class="pg-tag">Leave as is</span>';
      return m.every(({ i }) => done(i)) ? '<span class="pg-tag is-done">Fixed</span>' : '<span class="pg-tag is-change">Change this</span>';
    },
    /** What the guide says about this section, for the top of the open section. */
    advice(keys: string[]): string {
      if (!shown || g.status !== 'ready') return '';
      return matching(keys).map(({ f }) => `<p class="pg-advice"><b>From your guide:</b> ${esc(f.what)}${f.starter ? `<span>${starter(f)}</span>` : ''}</p>`).join('');
    },
    /** The page's new words just went live. */
    async published() {
      if (!hooks.canWork || g.status !== 'ready') return;
      if (!(await save({ p_published: !hooks.unpublished() }))) return;
      if (g.status === 'ready') {
        note = !g.done_fixes.length ? 'Your changes are live. Check off what you fixed in the guide.'
          : `Your changes are live. ${left() === 1 ? 'One thing is' : `${left()} things are`} left in your guide. <button type="button" class="a-link" id="pg-finish">Skip the rest and wait on Google</button>`;
      }
      draw();
      banner.scrollIntoView({ behavior: 'smooth', block: 'center' }); // what happens next is said up here
    },
    hide() { if (shown) { shown = false; draw(); } },
  };
}
export type PageGuideEditor = ReturnType<typeof initPageGuide>;
