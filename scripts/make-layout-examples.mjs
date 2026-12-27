// Page Builder "See an example": one example page per layout, made from the
// fictional sample practice (Riverbend Counseling in the sales-shots mock;
// never a real client). Saves, for each layout:
//   public/admin/layout-examples/<id>-top.webp   the card picture (top of the page)
//   public/admin/layout-examples/<id>.webp       the whole page, for the pop-up
// and writes the numbered labels to src/designs/layoutExamples.ts.
//
// Run it again whenever a layout or a section's look changes:
//   1. start the mock with examples:  EXAMPLES=1 PRACTICE_NAME="Riverbend Counseling" node sales-shots/mock-server.mjs
//      (in the knowledge base folder; "demo-mock-examples" in the app)
//   2. start the template pointed at it ("demo-admin" in the app, port 4350)
//   3. node scripts/make-layout-examples.mjs
//
// Uses the installed Google Chrome over the DevTools protocol; no installs.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LAYOUTS, TOP_STYLE_LABELS, LIST_STYLE_LABELS } from '../src/designs/layouts.ts';

const BASE = process.env.EXAMPLE_BASE ?? 'http://localhost:4350';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9336;
const WIDTH = 1200;
const OUT = 'public/admin/layout-examples';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// What each part of a page is called in the legend, by the section's own class.
function label(cls, layout, proseSeen) {
  const has = (t) => cls.split(/\s+/).includes(t);
  if (has('hs') || has('hb') || (has('rp') && proseSeen === -1)) {
    return { title: `Top of page: ${TOP_STYLE_LABELS[layout.defaults.top.service].toLowerCase()}`, text: 'The headline, one line under it and the one main button.' };
  }
  if (has('fs')) return { title: 'Quick facts', text: 'Two to four short facts right under the top, like price and online sessions.' };
  if (has('il')) return { title: `A list shown as ${LIST_STYLE_LABELS[layout.defaults.list].toLowerCase()}`, text: 'Lines a visitor can skim, like the signs they may notice.' };
  if (has('ps')) {
    if (proseSeen !== 0) return null;
    return layout.prose === 'rows'
      ? { title: 'Headings beside their words', text: 'Each text section lines up: heading on the left, words on the right.' }
      : layout.prose === 'cards'
        ? { title: 'A centered statement', text: 'One short section set in the middle, on a soft color band.' }
        : { title: 'One reading column', text: 'Each heading sits above its words. Quick to read straight down.' };
  }
  if (has('pg')) {
    return layout.prose === 'rows'
      ? { title: 'How you help, in rows', text: 'Each step on its own line, lined up with the sections above.' }
      : layout.prose === 'cards'
        ? { title: 'How you help, as numbered cards', text: 'Each step in its own card, side by side.' }
        : { title: 'How you help, in the same column', text: 'Smaller headings, so it reads as one section.' };
  }
  if (has('pc')) return { title: 'Your counselors', text: 'Photos and a line about each counselor, linking to their page.' };
  if (has('ip')) return { title: 'What to expect, beside the price', text: 'The first session and the cost, side by side.' };
  if (has('fq')) return { title: 'Questions', text: 'Real questions with short answers. Google and AI assistants read these.' };
  if (has('rp')) return { title: 'Request form', text: 'Every button on the page scrolls here.' };
  if (has('cb')) return { title: 'Closing button', text: 'The form is already at the top, so the page ends with one more button.' };
  return null;
}

const profile = mkdtempSync(join(tmpdir(), 'tmc-layouts-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const result = {};
try {
  let list;
  for (let i = 0; i < 50 && !list; i++) {
    try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch { await sleep(200); }
  }
  const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;

  mkdirSync(OUT, { recursive: true });
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

  for (const layout of LAYOUTS) {
    await send('Page.navigate', { url: `${BASE}/example-${layout.id}/` });
    await sleep(4000);
    // Scroll through once so every lazy photo loads, then back to the top.
    await evaluate(`(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 150)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 800)); document.querySelector('astro-dev-toolbar')?.remove(); document.querySelector('.s-mobilebar')?.remove(); document.querySelector('body > header, .sh')?.remove(); })()`);
    const parts = await evaluate(`[...document.querySelector('.fw').children].filter(e => e.tagName === 'SECTION').map(e => ({ cls: e.className, top: Math.round(e.getBoundingClientRect().top + scrollY), h: e.offsetHeight }))`);
    const height = await evaluate('document.documentElement.scrollHeight');
    const pins = [];
    let prose = 0;
    parts.forEach((p, i) => {
      const isProse = p.cls.split(/\s+/).includes('ps');
      const l = label(p.cls, layout, i === 0 ? -1 : isProse ? prose : 0);
      if (isProse) prose++;
      if (l) pins.push({ n: pins.length + 1, ...l, y: Math.round(((p.top + Math.min(40, p.h / 2)) / height) * 1000) / 10 });
    });
    const full = await send('Page.captureScreenshot', { format: 'webp', quality: 72, captureBeyondViewport: true, clip: { x: 0, y: 0, width: WIDTH, height, scale: 0.75 } });
    writeFileSync(join(OUT, `${layout.id}.webp`), Buffer.from(full.data, 'base64'));
    const top = await send('Page.captureScreenshot', { format: 'webp', quality: 72, clip: { x: 0, y: 0, width: WIDTH, height: 720, scale: 0.5 } });
    writeFileSync(join(OUT, `${layout.id}-top.webp`), Buffer.from(top.data, 'base64'));
    result[layout.id] = { height: Math.round(height * 0.75), pins };
    console.log(`${layout.id}: ${pins.length} labels, page ${height}px`);
  }
} finally {
  chrome.kill();
  await sleep(1000);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome still closing; the temp folder is cleared by the system */ }
}

writeFileSync('src/designs/layoutExamples.ts', `// Made by scripts/make-layout-examples.mjs from the fictional sample practice.
// Do not edit by hand: run the script again when a layout changes.
// y is where each numbered label sits, as a percent of the page's height.

export interface ExamplePin { n: number; title: string; text: string; y: number }

// Changes on every run, so browsers load the new pictures instead of old copies.
export const LAYOUT_EXAMPLES_VERSION = '${Date.now().toString(36)}';

export const LAYOUT_EXAMPLES: Record<string, { height: number; pins: ExamplePin[] }> = ${JSON.stringify(result, null, 2)};
`);
console.log('Wrote src/designs/layoutExamples.ts');
