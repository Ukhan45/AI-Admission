// lib/cleanText.ts
// Helpers for AI-written letters: strip Markdown/HTML leftovers so a letter
// can be pasted straight into Word, and flag numbers the AI added on its own.

export function cleanLetterText(input: string): string {
  return String(input ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[a-z][a-z0-9]*(?:\s[^>]*)?>/gi, '')   // stray HTML tags
    .replace(/\*\*([^*\n]+?)\*\*/g, '$1')              // **bold**
    .replace(/__([^_\n]+?)__/g, '$1')                  // __bold__
    .replace(/\*([^*\s][^*\n]*?[^*\s]|[^*\s])\*/g, '$1') // *italic*
    .replace(/\*\*/g, '')                              // any leftover pair markers
    .replace(/^#{1,6}\s+/gm, '')                       // # headings
    .replace(/^\s*[*+-]\s+/gm, '• ')                   // - bullets
    .replace(/^\s*(-{3,}|_{3,}|\*{3,})\s*$/gm, '')     // --- rules
    .replace(/`/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const MONTHS =
  /^\s*(january|february|march|april|may|june|july|august|september|october|november|december)\b/i;

// Returns figures in the letter (such as "23%" or "1,200") that do not appear
// anywhere in the details the student supplied. Years, dates and small counts
// are ignored. This catches the most harmful kind of invention: made-up metrics.
export function findUnsupportedNumbers(letter: string, factsText: string): string[] {
  const norm = (s: string) => s.replace(/,/g, '');
  const allowed = new Set<string>();
  for (const m of factsText.matchAll(/\d+(?:[.,]\d+)?/g)) allowed.add(norm(m[0]));

  const found = new Set<string>();
  const re = /\b\d{1,3}(?:,\d{3})+(?:\.\d+)?|\b\d+(?:\.\d+)?\s?(?:%|percent\b)?/g;
  for (const m of letter.matchAll(re)) {
    const token = m[0].trim();
    const isPercent = /%|percent/i.test(token);
    const numStr = norm(token.replace(/\s?(?:%|percent)$/i, ''));
    const value = parseFloat(numStr);
    if (Number.isNaN(value) || allowed.has(numStr)) continue;
    if (!isPercent && Number.isInteger(value) && value >= 1900 && value <= 2100) continue; // years
    if (!isPercent && value <= 10) continue;                                              // small counts
    const after = letter.slice((m.index ?? 0) + m[0].length);
    if (!isPercent && Number.isInteger(value) && value <= 31 && MONTHS.test(after)) continue; // "27 November"
    found.add(token);
  }
  return [...found].slice(0, 8);
}

// Counts [bracketed placeholders] the student still has to fill in
export function countPlaceholders(letter: string): number {
  return (letter.match(/\[[^\]\n]{3,}\]/g) ?? []).length;
}
