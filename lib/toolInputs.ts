// lib/toolInputs.ts
// Input checks for the Profile Analyzer and the University Finder.
// The same functions run in the browser (instant feedback) and on the server
// (the server never trusts the browser), so both always agree.
//
// What they stop: random text such as "gdfgf" as a country, impossible numbers
// such as a CGPA of 5698, an IELTS of 40 or a budget of "abc". They do not reject
// real answers just because they are unusual.

import { checkField } from '@/lib/inputQuality';
import { parseAcademicScore } from '@/lib/academicScore';

const snippet = (s: string) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  return t.length > 40 ? `${t.slice(0, 40)}…` : t;
};

// ── Single-value checks. Each returns a short reason, or null when it is fine ──

// CGPA typed on a 4.0 scale, for example 3.4 or 3.4/4.0
export function checkCgpaOn4Scale(raw: string): string | null {
  const r = parseAcademicScore(raw);
  if (!r.ok) return 'is not a valid CGPA. Enter it on a 4.0 scale, for example 3.4';
  if (r.scale !== 4 && r.scale !== 4.3) {
    return 'is not on a 4.0 scale. Convert it to a 4.0 scale first, for example 3.4';
  }
  return null;
}

// A percentage such as 85 or 85%
export function checkPercentage(raw: string): string | null {
  const m = String(raw ?? '').trim().replace(',', '.').match(/^(\d+(?:\.\d+)?)\s*%?$/);
  if (!m) return 'must be a percentage between 1 and 100, for example 85';
  const v = parseFloat(m[1]);
  return v >= 1 && v <= 100 ? null : 'must be a percentage between 1 and 100, for example 85';
}

// IELTS band score: empty is fine (not taken). The finder also accepts "No IELTS".
export function checkIelts(raw: string, allowNone = false): string | null {
  const s = String(raw ?? '').trim().replace(',', '.');
  if (!s) return null;
  if (allowNone && /^(no ielts|none|not taken|n\/a)$/i.test(s)) return null;
  const m = s.match(/^(\d(?:\.\d)?)$/);
  if (!m) return 'must be a band score between 1 and 9, for example 6.5';
  const v = parseFloat(m[1]);
  return v >= 1 && v <= 9 ? null : 'must be a band score between 1 and 9, for example 6.5';
}

// Monthly budget in US dollars. Accepts 1000, 1,000 and $1000.
export function parseBudget(raw: unknown): number {
  const n = parseFloat(String(raw ?? '').replace(/usd/i, '').replace(/[$,\s]/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

export function checkMonthlyBudget(raw: string): string | null {
  const s = String(raw ?? '').trim();
  if (!s) return null;
  if (!/^(?:usd\s*)?\$?\s*\d[\d,]*(?:\.\d+)?\s*(?:usd)?$/i.test(s)) {
    return 'must be an amount in US dollars per month, for example 1000';
  }
  const v = parseBudget(s);
  return v >= 1 && v <= 100000 ? null : 'must be an amount in US dollars per month, for example 1000';
}

// A country or field typed freely. "Any" is accepted for countries.
function checkTyped(value: string, allowAny = false): string | null {
  const s = String(value ?? '').trim();
  if (!s) return null;
  if (allowAny && /^any( country)?$/i.test(s)) return null;
  return checkField('entity', s);
}

// ── Whole-form checks (return ready-to-show lines) ───────────────────────────
type Data = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));

function add(out: string[], label: string, value: unknown, reason: string | null) {
  if (reason) out.push(`${label}: "${snippet(str(value))}" ${reason}.`);
}

export function checkAnalyzerInput(d: Data): string[] {
  const out: string[] = [];
  const level = str(d.level || 'MS').toUpperCase();

  if (level === 'MS') {
    add(out, 'CGPA', d.cgpa, checkCgpaOn4Scale(str(d.cgpa)));
  } else {
    add(out, 'Matric percentage', d.matric, checkPercentage(str(d.matric)));
    add(out, 'Intermediate percentage', d.inter, checkPercentage(str(d.inter)));
  }
  add(out, level === 'MS' ? 'Completed degree' : 'Intermediate stream', d.degree, checkTyped(str(d.degree)));
  add(out, 'Field of interest', d.field, checkTyped(str(d.field)));
  add(out, 'Preferred country', d.country, checkTyped(str(d.country), true));
  add(out, 'Monthly budget', d.budget, checkMonthlyBudget(str(d.budget)) ?? (str(d.budget).trim() ? null : 'is required'));
  add(out, 'IELTS score', d.ielts, checkIelts(str(d.ielts)));
  return out;
}

export function checkFinderInput(d: Data): string[] {
  const out: string[] = [];
  add(out, 'Degree / field', d.degree, checkTyped(str(d.degree)));
  add(out, 'Country', d.country, checkTyped(str(d.country), true));
  add(out, 'Monthly budget', d.budget, checkMonthlyBudget(str(d.budget)));
  add(out, 'IELTS score', d.ielts, checkIelts(str(d.ielts), true));
  if (str(d.gpa).trim()) {
    const g = parseAcademicScore(str(d.gpa));
    if (!g.ok) add(out, 'GPA', d.gpa, 'is not a valid score. Enter it like 3.5/4.0 or 75%');
  }
  return out;
}

export function formatToolProblems(problems: string[]): string {
  return ['Please check what you entered:', ...problems.map((p) => `• ${p}`)].join('\n');
}