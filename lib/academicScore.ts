// lib/academicScore.ts
// Validates the "CGPA / academic score" a student types in, on both the client
// and the server. It accepts 3.6, 3.6/4.0, 8.2/10, 4.5 out of 5, 82%, or 82,
// and rejects values that make no sense (for example 5698).

export type ScoreResult =
  | { ok: true; display: string; value: number; scale: number }
  | { ok: false; error: string };

const FORMAT_HINT = 'Enter your CGPA like 3.4/4.0, 8.2/10 or 82%.';

export function parseAcademicScore(raw: string): ScoreResult {
  const s = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/(\d),(\d)/g, '$1.$2')   // 3,5 -> 3.5
    .replace(/\s*out of\s*/g, '/')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ');

  if (!s) return { ok: false, error: `Please enter your CGPA or academic score. ${FORMAT_HINT}` };

  const m = s.match(/^(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?\s*(%|percent|percentage)?$/);
  if (!m) return { ok: false, error: `That score is not in a format we understand. ${FORMAT_HINT}` };

  const value = parseFloat(m[1]);
  const scale = m[2] ? parseFloat(m[2]) : null;
  const isPercent = !!m[3];

  if (!(value > 0)) return { ok: false, error: `Your score must be greater than zero. ${FORMAT_HINT}` };

  // 82%
  if (isPercent) {
    if (value > 100) return { ok: false, error: 'A percentage cannot be more than 100.' };
    return { ok: true, display: `${value}%`, value, scale: 100 };
  }

  // 3.4/4.0, 8.2/10, 75/100
  if (scale !== null) {
    if (!(scale > 0) || scale > 100) {
      return { ok: false, error: `That scale does not look right. ${FORMAT_HINT}` };
    }
    if (value > scale) {
      return { ok: false, error: `Your score (${value}) cannot be higher than the scale (${scale}). ${FORMAT_HINT}` };
    }
    if (scale === 100) return { ok: true, display: `${value}%`, value, scale: 100 };
    return { ok: true, display: `${value} out of ${scale}`, value, scale };
  }

  // No scale given: infer it, but never guess in the ambiguous 4.3 to 10 range
  if (value <= 4.3) return { ok: true, display: `${value} out of 4.0`, value, scale: 4 };
  if (value <= 10) {
    return { ok: false, error: `Please include the scale, for example ${value}/5 or ${value}/10.` };
  }
  if (value <= 100) return { ok: true, display: `${value}%`, value, scale: 100 };
  return { ok: false, error: `That score looks too high to be a CGPA or percentage. ${FORMAT_HINT}` };
}
