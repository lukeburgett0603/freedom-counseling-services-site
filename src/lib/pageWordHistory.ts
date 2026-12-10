// "Earlier versions" on the Your website screen (admin/content/page-copy.astro):
// every saved version of a page's words (page_word_versions, migration 0101),
// newest first, with "Put these words back". Practices save their own words
// since 0099, so this is the undo.
//
// Restoring calls restore_page_words(), which runs as the signed-in person:
// the same edit rules as a normal save. The current words stay in the list,
// so a restore can itself be undone.
import { supabase } from './adminAuth';
import { triggerRebuild } from './publishFunction';
import { designIdFor, DESIGN_BLOCKS } from '../designs/site';

interface Version {
  id: number;
  section: string;
  value: unknown;
  changed_at: string;
  changed_by_role: string | null;
  is_starting_copy: boolean;
}

export interface HistoryPage {
  id: string;
  page_type: string;
  slug: string;
}

const FIELD_LABELS: Record<string, string> = {
  hero_subhead: 'Line under the headline',
  copy: 'Words on the page',
  storybrand_problem: 'The Problem',
  storybrand_guide_empathy: 'We Understand',
  storybrand_pitch: 'The Full Picture',
  storybrand_success: "What's Possible",
  storybrand_failure: "Why It's Worth Acting Now",
  plan_steps: 'Steps',
  faqs: 'Questions and answers',
  concerns: 'What brings people here',
};

const WHO: Record<string, string> = {
  owner: 'the practice owner',
  staff: 'a counselor',
  agency: 'Therapy Marketing Co.',
  assistant: 'Therapy Marketing Co.',
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// Readable text of any stored value: markdown strings, lists of items, images.
function plain(v: unknown): string {
  if (v == null) return '';
  if (typeof v === 'string') return v.replace(/<[^>]+>/g, ' ').replace(/[*_#>`]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
  if (Array.isArray(v)) return v.map((item, i) => `${i + 1}. ${plain(item)}`).join('\n');
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (typeof o.url === 'string') return `Image: ${o.alt ? String(o.alt) : o.url}`;
    return Object.values(o).map(plain).filter(Boolean).join(' / ');
  }
  return String(v);
}

function sectionLabel(page: HistoryPage, section: string): string {
  if (section.startsWith('block:')) {
    const key = section.slice(6);
    const design = designIdFor(page as never);
    const def = design ? DESIGN_BLOCKS[design]?.find((d) => d.key === key) : undefined;
    return def ? `${def.section}: ${def.label}` : key;
  }
  return FIELD_LABELS[section] ?? section;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export function initPageWordHistory(opts: {
  canRestore: boolean;
  /** True when the words on screen have unsaved edits. */
  isDirty: () => boolean;
  /** Called after a restore, to reload the page's words on screen. */
  onRestored: (pageId: string) => Promise<void>;
}) {
  const wrap = document.getElementById('words-history')! as HTMLDetailsElement;
  const list = document.getElementById('words-history-list')!;
  const status = document.getElementById('words-history-status')!;
  let page: HistoryPage | null = null;
  let versions: Version[] = [];

  async function load() {
    if (!page || !wrap.open) return;
    list.innerHTML = '<p class="wh-empty">Loading...</p>';
    const { data, error } = await supabase
      .from('page_word_versions')
      .select('id, section, value, changed_at, changed_by_role, is_starting_copy')
      .eq('page_id', page.id)
      .order('changed_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(100);
    if (error) {
      list.innerHTML = `<p class="wh-empty">Couldn't load earlier versions: ${esc(error.message)}</p>`;
      return;
    }
    versions = (data ?? []) as Version[];
    render();
  }

  function render() {
    if (!page) return;
    // The newest version of each section is what the page says now.
    const current = new Set<number>();
    const seen = new Set<string>();
    for (const v of versions) {
      if (!seen.has(v.section)) { current.add(v.id); seen.add(v.section); }
    }
    const changes = versions.filter((v) => !v.is_starting_copy);
    if (!changes.length) {
      list.innerHTML = `<p class="wh-empty">No changes to this page's words yet. Each time someone saves, the earlier words are kept here so you can put them back.</p>`;
      return;
    }
    list.innerHTML = versions
      .map((v) => {
        const text = plain(v.value);
        const who = v.is_starting_copy ? '' : ` by ${WHO[v.changed_by_role ?? ''] ?? 'Therapy Marketing Co.'}`;
        const head = v.is_starting_copy
          ? `Words when this history began (${when(v.changed_at)})`
          : `Saved ${when(v.changed_at)}${who}`;
        const restore = current.has(v.id)
          ? '<span class="wh-now">On the page now</span>'
          : opts.canRestore
            ? `<button type="button" class="a-btn i-btn" data-restore="${v.id}">Put these words back</button>`
            : '';
        return `<div class="wh-item">
          <div class="wh-top"><span class="wh-sec">${esc(sectionLabel(page!, v.section))}</span>${restore}</div>
          <p class="wh-meta">${esc(head)}</p>
          ${text ? `<details class="wh-words"><summary>${esc(text.slice(0, 140))}${text.length > 140 ? '...' : ''}</summary><pre>${esc(text)}</pre></details>` : '<p class="wh-meta">(this section was cleared)</p>'}
        </div>`;
      })
      .join('');
  }

  list.addEventListener('click', async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-restore]');
    if (!btn || !page) return;
    const v = versions.find((x) => x.id === Number(btn.dataset.restore));
    if (!v) return;
    if (opts.isDirty() && !confirm('You have unsaved changes on this page. Putting earlier words back will discard them. Continue?')) return;
    const label = sectionLabel(page, v.section);
    if (!confirm(`Put back the words "${label}" had on ${when(v.changed_at)}? Today's words stay in this list, so you can switch back.`)) return;
    btn.disabled = true;
    status.textContent = 'Putting the words back...';
    const { error } = await supabase.rpc('restore_page_words', { p_version_id: v.id });
    if (error) {
      btn.disabled = false;
      status.textContent = `Couldn't put them back: ${error.message}`;
      return;
    }
    await opts.onRestored(page.id);
    status.textContent = 'Done. Publishing your site...';
    const result = await triggerRebuild();
    status.textContent = result.ok ? 'Done. Your site will update in a few minutes.' : 'Done. Your website will show it after its next update.';
    await load();
  });

  wrap.addEventListener('toggle', () => { if (wrap.open) load(); });
  // Any save on this screen (blocks or older fields) adds a version.
  document.addEventListener('page-words-saved', () => { load(); });

  return {
    /** Show this page's history (loads when the panel is open). */
    show(p: HistoryPage) {
      page = p;
      wrap.hidden = false;
      status.textContent = '';
      versions = [];
      list.innerHTML = '';
      load();
    },
    /** Reload after a normal save. */
    refresh: load,
  };
}
