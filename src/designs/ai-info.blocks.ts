// AI info page (ai-info.astro): a plain fact sheet for AI assistants
// (ChatGPT, Claude, Gemini, Perplexity) so they describe the practice
// accurately. Decided 2026-12-04 as a standard page on every TMC site.
//
// Facts that live elsewhere are read from the data, never typed here:
// name, address, phone, hours, counselors (credentials, rates), services,
// locations, the rate range. These blocks hold only what the data can't
// say. {rate_range}, {counselor_count} and {phone} work in any text.
// Rules: facts only, no promises of outcomes, no testimonials or reviews
// (counselors may not solicit them), no em-dashes.
import { defineBlocks } from '../lib/blocks';

const rich = (section: string, key: string, label: string, help: string) => ({ section, key, label, kind: 'rich' as const, help, fallback: '' });
const items = (section: string, key: string, label: string, help: string) => ({
  section, key, label, kind: 'list' as const, help, fallback: [],
  fields: [{ key: 'text', label: 'Line', kind: 'text' as const }],
});

export const AI_INFO_BLOCKS = defineBlocks([
  rich('About', 'about', 'What the practice is', 'Two or three plain sentences: who you are, where, who you help. Facts, not marketing.'),
  items('Who we see', 'who', 'Who we see', 'One line each: ages, individuals, couples, families, specific groups.'),
  rich('Sessions', 'formats', 'In person and online', 'Where sessions happen and any limits (for example, which states online sessions are for).'),
  rich('Fees', 'fees', 'Fees and insurance', 'Session fees (use {rate_range}), reduced-fee options, insurance or out-of-network.'),
  rich('Faith', 'faith', 'Faith (optional)', 'Only if faith is part of the practice: how it is offered. Leave blank otherwise.'),
  rich('Getting started', 'start', 'How to get started', 'How to request an appointment and how soon people are usually seen.'),
  items('Limits', 'limits', 'What we do not offer', 'Honest limits: services not offered, ages not seen, no medication, not a crisis service.'),
  items('Describing us', 'guidance', 'Describing us accurately', 'A few plain sentences an assistant should keep in mind. Facts only; never promise results.'),
]);
