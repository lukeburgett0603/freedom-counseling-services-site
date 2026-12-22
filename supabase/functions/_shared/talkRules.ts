// Writing help rules, applied to what comes back as well as asked for:
// no citation reaches the counselor unless they typed it. Phase 1 has no
// sources library, so any "(Author, 2020)" style citation in a draft is
// replaced with a "Needs a source" mark. Used by talk-assist and the Talks screen (src/lib/talkBuilder.ts).
export const NEEDS_SOURCE = '[Needs a source]';
export function stripCitations(text: string): string {
  return text
    .replace(/\s*\((?:[A-Z][A-Za-z'’\-]+(?:\s+(?:et al\.?|and|&)\s*[A-Z]?[A-Za-z'’\-]*)*,?\s*(?:\d{4}[a-z]?|n\.d\.)(?:;\s*)?)+\)/g, ` ${NEEDS_SOURCE}`)
    .replace(/\[Needs a source\](\s*\[Needs a source\])+/g, NEEDS_SOURCE);
}
