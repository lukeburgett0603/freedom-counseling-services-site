// Wiring for components/PageBlocksEditor.astro: load, edit and save a
// designed page's text blocks (content_blocks, migration 0078). Moved here
// from the old Page text screen (phase 5 step 3, 2026-12-08) so "Your
// website" (admin/content/page-copy.astro) can show a page's words and
// its other settings on one screen.
//
// Who can save: the agency always; the practice owner on the 'full' plan
// tier (can_edit_content_blocks()); everyone else's changes go to
// content_suggestions as 'block:<key>' for Therapy Marketing Co. to review.
import { pageKindOf } from '../designs/frameworks';
import { supabase } from './adminAuth';
import { initRichTextEditor, type RichTextEditorHandle } from './richTextEditor';
import { triggerRebuild } from './publishFunction';
import { designIdFor, DESIGN_BLOCKS } from '../designs/site';
import type { BlockDef, ListFieldDef } from './blocks';
import { optionsHtml, type PickerPage } from '../designs/fieldChoices';

export interface BlocksPage {
  id: string;
  page_type: string;
  slug: string;
}

export interface PageBlocksEditor {
  /** Show this page's blocks; false if the page has no designed layout. */
  open(page: BlocksPage): Promise<boolean>;
  /** Hide the editor (a page without a designed layout). */
  close(): void;
  isDirty(): boolean;
}

/** True when the page's words live in content blocks (a designed layout). */
export function hasDesignedBlocks(page: BlocksPage): boolean {
  const design = designIdFor(page as never);
  return !!design && (DESIGN_BLOCKS[design]?.length ?? 0) > 0;
}

/** Privacy, Terms and the like: one text (pages.copy) in the legal design. */
export function isLegalPage(page: BlocksPage): boolean {
  return designIdFor(page as never) === 'legal';
}

// Page kinds the Page Builder has frameworks for.
// Articles have their own screen, and AI info is built from the practice's data.
const NOT_IN_BUILDER_TYPES = ['Blog Post', 'Blog Index'];

/**
 * One editor (Luke, 12/27 and 12/28/2026): which pages open in the Page
 * Builder. Every page with a design does; page kinds without a framework yet
 * open for their words only. A page with neither stays in the old editor.
 */
export function opensInPageBuilder(page: BlocksPage & { framework?: string | null; status?: string }): boolean {
  if (NOT_IN_BUILDER_TYPES.includes(page.page_type) || page.slug === 'ai-info') return false;
  if (hasDesignedBlocks(page) || isLegalPage(page)) return true;
  return pageKindOf(page.page_type, page.slug) !== null && (!!page.framework || page.status === 'placeholder');
}

export function initPageBlocksEditor(opts: { canEdit: boolean }): PageBlocksEditor {
  const { canEdit } = opts;
  const actions = document.getElementById('pt-actions')!;
  const status = document.getElementById('pt-status')!;
  const saveButton = document.getElementById('pt-save') as HTMLButtonElement;
  const fieldId = (design: string, key: string) => `bk-${design}-${key.replace(/[^a-z0-9]/gi, '-')}`;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  saveButton.textContent = canEdit ? 'Save and publish' : 'Suggest these changes';

  const editors = new Map<string, RichTextEditorHandle>();
  let current: BlocksPage | null = null;
  let stored = new Map<string, unknown>();
  let pages: PickerPage[] = [];
  /** The chosen icon, drawn beside its picker. */
  const showIcon = (sel: HTMLSelectElement) => {
    const box = sel.parentElement!.querySelector<HTMLElement>('.pt-iconshow');
    if (box) box.innerHTML = document.querySelector(`#pt-icons [data-icon="${CSS.escape(sel.value || 'check-circle')}"]`)?.innerHTML ?? '';
  };
  /** A picker that hides its section also hides the section's other fields. */
  function applyNeeds(design: string) {
    document.querySelectorAll<HTMLElement>(`.pt-form[data-design="${design}"] [data-needs]`).forEach((f) => {
      const d = DESIGN_BLOCKS[design].find((x) => x.key === f.dataset.needs);
      f.hidden = !!d && !readValue(design, d);
      // A box measured while hidden has no height, so measure it again.
      if (!f.hidden) f.querySelectorAll<HTMLTextAreaElement>('textarea.pt-grow').forEach((t) => { if (t.offsetParent) grow(t); });
    });
  }

  function editorFor(design: string, key: string) {
    const id = fieldId(design, key);
    if (!editors.has(id)) editors.set(id, initRichTextEditor(id));
    return editors.get(id)!;
  }

  // --- list blocks: one row per item, fields from the definition
  function addRow(container: HTMLElement, item: Record<string, string> = {}) {
    const fields = JSON.parse(container.dataset.fields || '[]') as ListFieldDef[];
    const row = document.createElement('div');
    row.className = 'pt-row';
    row.innerHTML =
      fields.map((f) => `<label class="pt-row-field"><span>${esc(f.label)}:</span>${f.from ? `<span class="pt-iconpick">${f.from === 'icons' ? '<span class="pt-iconshow" aria-hidden="true"></span>' : ''}<select class="pt-input a-input" data-f="${f.key}">${optionsHtml(f.from, item[f.key] ?? '', f.empty ?? 'Choose one', pages)}</select></span>` : f.kind === 'rich' ? `<textarea class="pt-input pt-grow" rows="2" data-f="${f.key}"></textarea>` : `<input class="pt-input" type="text" data-f="${f.key}" />`}</label>`).join('') +
      `<div class="pt-row-tools"><button type="button" class="a-btn i-btn" data-act="up">Move up</button><button type="button" class="a-btn i-btn" data-act="down">Move down</button><button type="button" class="a-btn i-btn i-danger" data-act="remove">Remove</button></div>`;
    fields.forEach((f) => { (row.querySelector(`[data-f="${f.key}"]`) as HTMLInputElement).value = item[f.key] ?? ''; });
    fields.filter((f) => f.from === 'icons').forEach((f) => { const sel = row.querySelector<HTMLSelectElement>(`[data-f="${f.key}"]`)!; showIcon(sel); sel.addEventListener('change', () => showIcon(sel)); });
    row.querySelector('.pt-row-tools')!.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).dataset.act;
      if (act === 'remove') row.remove();
      if (act === 'up' && row.previousElementSibling) row.parentElement!.insertBefore(row, row.previousElementSibling);
      if (act === 'down' && row.nextElementSibling) row.parentElement!.insertBefore(row.nextElementSibling, row);
    });
    container.querySelector('.pt-rows')!.appendChild(row);
  }
  document.querySelectorAll<HTMLElement>('.pt-list').forEach((c) => c.querySelector('.pt-add')!.addEventListener('click', () => addRow(c)));

  function readValue(design: string, d: BlockDef): unknown {
    const el = document.getElementById(fieldId(design, d.key))!;
    if (d.options) return el.querySelector<HTMLInputElement>('input:checked')?.value ?? '';
    if (d.kind === 'text') return (el as HTMLInputElement).value.trim();
    if (d.kind === 'rich') return editorFor(design, d.key).getMarkdown().trim();
    if (d.kind === 'image') {
      const part = (p: string) => (el.querySelector(`[data-part="${p}"]`) as HTMLInputElement).value.trim();
      return part('url') ? { url: part('url'), alt: part('alt'), ...(part('focus') ? { focus: part('focus') } : {}) } : null;
    }
    return [...el.querySelectorAll('.pt-row')].map((row) => {
      const item: Record<string, string> = {};
      row.querySelectorAll<HTMLInputElement>('[data-f]').forEach((i) => { item[i.dataset.f!] = i.value.trim(); });
      return item;
    }).filter((item) => Object.values(item).some(Boolean));
  }

  function writeValue(design: string, d: BlockDef, v: unknown) {
    const el = document.getElementById(fieldId(design, d.key))!;
    if (d.options) {
      const now = d.options.find((o) => o.value === v) ?? d.options.find((o) => o.value === '') ?? d.options[0];
      el.querySelectorAll<HTMLInputElement>('input').forEach((i) => { i.checked = i.value === now.value; });
    } else if (d.from) el.innerHTML = optionsHtml(d.from, typeof v === 'string' ? v : '', d.empty ?? 'Choose one', pages);
    else if (d.kind === 'text') (el as HTMLInputElement).value = typeof v === 'string' ? v : '';
    else if (d.kind === 'rich') editorFor(design, d.key).setMarkdown(typeof v === 'string' ? v : '');
    else if (d.kind === 'image') {
      const img = (v ?? {}) as Record<string, string>;
      (['url', 'alt', 'focus'] as const).forEach((p) => { (el.querySelector(`[data-part="${p}"]`) as HTMLInputElement).value = img[p] ?? ''; });
    } else {
      el.querySelector('.pt-rows')!.innerHTML = '';
      (Array.isArray(v) ? v : []).forEach((item) => addRow(el, item as Record<string, string>));
    }
  }

  const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

  // Unsaved changes: highlight the save bar the moment anything changes,
  // and warn before leaving the page with edits that weren't saved.
  let dirty = false;
  function setDirty(on: boolean) {
    dirty = on;
    document.getElementById('pt-dirty')!.hidden = !on;
    actions.classList.toggle('is-dirty', on);
    if (on) status.textContent = '';
  }
  document.addEventListener('input', (e) => { if ((e.target as HTMLElement).closest('.pt-form')) setDirty(true); });
  document.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.pt-add, .pt-row-tools')) setDirty(true); });
  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  // Soft length warnings, so a long edit doesn't quietly break a layout.
  document.addEventListener('input', (e) => {
    const field = (e.target as HTMLElement).closest<HTMLElement>('.pt-field');
    const max = Number(field?.dataset.max);
    if (!field || !max) return;
    const len = ((e.target as HTMLInputElement).value ?? '').length;
    const warn = field.querySelector<HTMLElement>('.pt-warn')!;
    warn.hidden = len <= max;
    warn.textContent = `${len} characters. The design is tuned for about ${max}; longer text may not fit well.`;
  });

  // --- outline: one section open at a time, each row summarizing its words
  const grow = (el: HTMLTextAreaElement) => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; };
  document.addEventListener('input', (e) => { const t = e.target as HTMLElement; if (t.matches('textarea.pt-grow')) grow(t as HTMLTextAreaElement); });

  const plain = (v: unknown): string => {
    if (typeof v === 'string') return v.replace(/[#*_>`\[\]()]/g, '').replace(/\s+/g, ' ').trim();
    if (Array.isArray(v)) return v.length ? `${v.length} item${v.length > 1 ? 's' : ''}` : '';
    if (v && typeof v === 'object') return (v as Record<string, string>).alt ?? 'Photo';
    return '';
  };
  function summarize(design: string, sec: HTMLElement) {
    const defs = DESIGN_BLOCKS[design];
    const texts = [...sec.querySelectorAll<HTMLElement>('.pt-field')]
      .map((f) => defs.find((d) => d.key === f.dataset.key))
      .filter((d): d is BlockDef => !!d && !d.options && !(d.needs && !readValue(design, DESIGN_BLOCKS[design].find((x) => x.key === d.needs)!)))
      .map((d) => plain(d.from && (d.from === 'articles' || readValue(design, d)) ? (document.getElementById(fieldId(design, d.key)) as HTMLSelectElement).selectedOptions[0]?.text : readValue(design, d)))
      .filter(Boolean);
    const peek = sec.querySelector<HTMLElement>('[data-peek]')!;
    const words = texts.find((t) => !/^\d+ items?$/.test(t)) ?? texts[0] ?? '';
    const isCount = /^\d+ items?$/.test(words);
    peek.textContent = !words ? '' : isCount ? words : `"${words.length > 90 ? `${words.slice(0, 90).trim()}...` : words}"`;
    const chip = sec.querySelector<HTMLElement>('[data-chip]')!;
    chip.hidden = texts.length > 0;
    chip.title = 'A section with no words doesn\'t show on your page.';
  }
  function setOpen(sec: HTMLElement | null) {
    const form = sec?.closest('.pt-form') ?? document.querySelector('.pt-form:not([hidden])');
    form?.querySelectorAll<HTMLElement>('.pt-sec').forEach((s) => {
      const on = s === sec;
      s.classList.toggle('is-open', on);
      s.querySelector('.pt-sec-head')!.setAttribute('aria-expanded', String(on));
      (s.querySelector('.pt-sec-body') as HTMLElement).hidden = !on;
      if (on) s.querySelectorAll<HTMLTextAreaElement>('textarea.pt-grow').forEach(grow);
    });
    if (sec) sec.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  document.querySelectorAll<HTMLElement>('.pt-sec-head').forEach((head) => head.addEventListener('click', () => {
    const sec = head.closest<HTMLElement>('.pt-sec')!;
    setOpen(sec.classList.contains('is-open') ? null : sec);
  }));
  const refresh = (e: Event) => {
    const sec = (e.target as HTMLElement).closest<HTMLElement>('.pt-sec');
    if (sec && current) { applyNeeds(designIdFor(current as never)!); summarize(designIdFor(current as never)!, sec); }
  };
  document.addEventListener('input', refresh);
  document.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.pt-add, .pt-row-tools')) setTimeout(() => refresh(e), 0); });

  // First visit: a short note on how the page is ordered, until "Got it".
  const INTRO_KEY = 'pt-intro-seen';
  document.querySelectorAll<HTMLElement>('.pt-intro-ok').forEach((b) => b.addEventListener('click', () => {
    localStorage.setItem(INTRO_KEY, '1');
    document.querySelectorAll<HTMLElement>('.pt-intro').forEach((n) => { n.hidden = true; });
  }));

  // The locked page headline belongs to the top of the page, so it sits in
  // the first section instead of above the outline.
  const h1Wrap = document.getElementById('content-h1-wrap');
  const h1Home = h1Wrap ? { parent: h1Wrap.parentElement!, next: h1Wrap.nextSibling } : null;

  saveButton.addEventListener('click', async () => {
    if (!current) return;
    const design = designIdFor(current as never)!;
    const changed = DESIGN_BLOCKS[design]
      .map((d) => ({ d, v: readValue(design, d) }))
      .filter(({ d, v }) => !same(v, stored.get(d.key) ?? d.fallback));
    if (!changed.length) { status.textContent = 'No changes to save.'; return; }
    saveButton.disabled = true;
    status.textContent = 'Saving...';

    if (!canEdit) {
      const { data: userData } = await supabase.auth.getUser();
      const rows = changed.map(({ d, v }) => ({
        page_id: current!.id,
        field_name: `block:${d.key}`,
        current_value: JSON.stringify(stored.get(d.key) ?? null),
        suggested_value: JSON.stringify(v),
        submitted_by: userData.user?.id ?? null,
      }));
      const { error } = await supabase.from('content_suggestions').insert(rows);
      saveButton.disabled = false;
      if (!error) setDirty(false);
      status.textContent = error ? `Could not send: ${error.message}` : `Sent ${rows.length} suggested change${rows.length > 1 ? 's' : ''} to Therapy Marketing Co. for review.`;
      return;
    }

    const upserts = changed.filter(({ v }) => v !== null && v !== '').map(({ d, v }) => ({ page_id: current!.id, block_key: d.key, value: v }));
    const removals = changed.filter(({ v }) => v === null || v === '').map(({ d }) => d.key);
    if (upserts.length) {
      const { error } = await supabase.from('content_blocks').upsert(upserts, { onConflict: 'page_id,block_key' });
      if (error) { saveButton.disabled = false; status.textContent = `Could not save: ${error.message}`; return; }
    }
    if (removals.length) {
      const { error } = await supabase.from('content_blocks').delete().eq('page_id', current.id).in('block_key', removals);
      if (error) { saveButton.disabled = false; status.textContent = `Could not save: ${error.message}`; return; }
    }
    changed.forEach(({ d, v }) => stored.set(d.key, v));
    setDirty(false);
    document.dispatchEvent(new Event('page-words-saved'));
    status.textContent = 'Saved. Publishing your site...';
    const result = await triggerRebuild();
    saveButton.disabled = false;
    setDirty(false);
    status.textContent = result.ok ? 'Saved. Your site will update in a few minutes.' : 'Saved. Your website will show it after its next update.';
  });

  function close() {
    current = null;
    document.querySelectorAll<HTMLFormElement>('.pt-form').forEach((f) => { f.hidden = true; });
    document.querySelectorAll<HTMLElement>('.pt-intro').forEach((n) => { n.hidden = true; });
    if (h1Wrap && h1Home) h1Home.parent.insertBefore(h1Wrap, h1Home.next);
    actions.hidden = true;
    setDirty(false);
  }

  async function open(page: BlocksPage): Promise<boolean> {
    if (!hasDesignedBlocks(page)) { close(); return false; }
    current = page;
    const design = designIdFor(page as never)!;
    document.querySelectorAll<HTMLFormElement>('.pt-form').forEach((f) => { f.hidden = f.dataset.design !== design; });
    actions.hidden = false;
    status.textContent = '';
    const [{ data }, { data: pageRows }] = await Promise.all([
      supabase.from('content_blocks').select('block_key, value').eq('page_id', page.id),
      supabase.from('pages').select('title, slug, page_type, status'),
    ]);
    pages = (pageRows ?? []) as PickerPage[];
    stored = new Map((data ?? []).map((r) => [r.block_key, r.value]));
    for (const d of DESIGN_BLOCKS[design]) writeValue(design, d, stored.get(d.key) ?? d.fallback);
    applyNeeds(design);
    const form = document.querySelector<HTMLElement>(`.pt-form[data-design="${design}"]`)!;
    form.querySelectorAll<HTMLElement>('.pt-sec').forEach((sec) => summarize(design, sec));
    setOpen(null);
    const firstBody = form.querySelector('.pt-sec-body');
    if (h1Wrap && firstBody) firstBody.insertBefore(h1Wrap, firstBody.querySelector('.pt-field'));
    document.querySelectorAll<HTMLElement>('.pt-intro').forEach((n) => { n.hidden = n.dataset.intro !== design || !!localStorage.getItem(INTRO_KEY); });
    setDirty(false);
    return true;
  }

  return { open, close, isDirty: () => dirty };
}
