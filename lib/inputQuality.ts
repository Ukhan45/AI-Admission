// lib/inputQuality.ts
// Checks that what a student typed into the letter form is real text, so the
// tool never writes a polished letter around random characters such as
// "gdfgf" as a university or "esfrsetw4trgrgdrghdtrhdthdth" as a project.
//
// Used in the browser (instant feedback) and again on the server (the server
// never trusts the browser). It is deliberately forgiving: it rejects only text
// that is clearly not made of real words. It does NOT reject a university,
// program or name just because it is unfamiliar.

export type FieldProblem = { field: string; label: string; message: string };

export const FIELD_LABELS: Record<string, string> = {
  name: 'Candidate full name',
  university: 'Target university',
  field: 'Intended program',
  degree: 'Completed degree',
  achievements: 'Key projects and achievements',
  experience: 'Work / internship experience',
  goals: 'Career goals',
  researchInterest: 'Research / academic interests',
  whyUniversity: 'Why this university and program',
  recommenderName: "Recommender's name",
  recommenderTitle: "Recommender's title",
  institutionOrCompany: 'Institution or company',
  relationship: 'How the recommender knows you',
  destinationCountry: 'Destination country',
  homeCountry: 'Home country or city',
  fundingSource: 'How your studies will be funded',
  homeCountryTies: 'Ties to your home country',
};

type Kind = 'name' | 'entity' | 'long';

const KIND: Record<string, Kind> = {
  name: 'name', recommenderName: 'name',
  university: 'entity', field: 'entity', degree: 'entity', recommenderTitle: 'entity',
  institutionOrCompany: 'entity', destinationCountry: 'entity', homeCountry: 'entity',
  achievements: 'long', experience: 'long', goals: 'long', researchInterest: 'long',
  whyUniversity: 'long', relationship: 'long', fundingSource: 'long', homeCountryTies: 'long',
};

// Which fields matter for each letter type (hidden fields may hold old text)
const FIELDS_BY_TYPE: Record<string, string[]> = {
  sop: ['name', 'university', 'field', 'degree', 'achievements', 'experience', 'goals', 'researchInterest', 'whyUniversity'],
  motivation_letter: ['name', 'university', 'field', 'degree', 'achievements', 'experience', 'goals', 'researchInterest', 'whyUniversity'],
  lor_academic: ['name', 'university', 'field', 'degree', 'achievements', 'experience', 'researchInterest', 'recommenderName', 'recommenderTitle', 'institutionOrCompany', 'relationship'],
  lor_professional: ['name', 'university', 'field', 'achievements', 'experience', 'goals', 'recommenderName', 'recommenderTitle', 'institutionOrCompany', 'relationship'],
  visa_letter: ['name', 'university', 'field', 'degree', 'goals', 'whyUniversity', 'destinationCountry', 'homeCountry', 'fundingSource', 'homeCountryTies'],
};

// Real abbreviations that contain no vowels (lowercase forms)
const ALLOWED = new Set([
  'bscs', 'mscs', 'bsms', 'bsds', 'msds', 'bsai', 'msai', 'bsme', 'bsce', 'bba', 'mba', 'bsc', 'msc',
  'phd', 'mphil', 'llb', 'llm', 'mbbs', 'bds', 'bpharm', 'cgpa', 'ielts', 'toefl', 'gre', 'gmat',
  'nlp', 'hpc', 'cnn', 'rnn', 'sql', 'html', 'css', 'php', 'ucl', 'mit', 'nyu', 'tum', 'eth', 'kth',
  'rwth', 'lmu', 'hkust', 'nthu', 'ntu', 'cmu', 'ncbae', 'szabist',
]);

// Words that mean "I typed nothing real"
const FILLER = new Set([
  'test', 'testing', 'asdf', 'asd', 'abc', 'abcd', 'xyz', 'qwerty', 'none', 'na', 'nil', 'null',
  'nothing', 'okay', 'ok', 'hello', 'hi', 'haha', 'hahaha', 'lol', 'dummy', 'sample', 'demo', 'xxx',
  'aaa', 'zzz', 'idk', 'blah', 'random', 'something', 'anything', 'yes', 'no', 'nope', 'hmm',
  'other', 'others', 'n/a', 'not applicable',
]);

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function hasKeyboardRun(l: string): boolean {
  for (const row of KEYBOARD_ROWS) {
    const rev = [...row].reverse().join('');
    for (let i = 0; i + 5 <= row.length; i++) {
      if (l.includes(row.slice(i, i + 5)) || l.includes(rev.slice(i, i + 5))) return true;
    }
  }
  return false;
}

// Returns a reason if this single word looks like random characters
function tokenProblem(token: string): string | null {
  const letters = token.replace(/[^A-Za-z]/g, '');
  if (letters.length < 2) return null;

  const isAcronym = token === token.toUpperCase() && letters.length <= 8;
  if (isAcronym) return null; // NUST, LUMS, BSCS, MIT ...

  const l = letters.toLowerCase();
  if (ALLOWED.has(l)) return null;

  if (letters.length >= 4 && !/[aeiouy]/.test(l)) return 'no vowels';
  if (/[^aeiouy]{7,}/.test(l)) return 'long run of consonants'; // real words top out at 6 (Knightsbridge)
  if (letters.length >= 25) return 'too long to be a word';
  if (letters.length >= 6 && /(.{1,3})\1{2,}/.test(l)) return 'repeated pattern';
  if (hasKeyboardRun(l)) return 'keyboard pattern';
  if (/\d/.test(token) && letters.length >= 6 && token.length >= 10) return 'letters mixed with digits';
  return null;
}

const SPLIT = /[\s,;:/()\-_.+&|]+/;

export function checkField(kind: Kind, raw: string): string | null {
  const text = String(raw ?? '').trim();
  if (!text) return null;

  const normalized = text.toLowerCase().replace(/[^a-z\s/]/g, '').trim();
  if (FILLER.has(normalized)) return 'looks like placeholder or test text, not a real answer';

  const tokens = text.split(SPLIT).filter((t) => /\p{L}|\d/u.test(t));
  const bad = tokens.filter((t) => tokenProblem(t) !== null);

  if (kind === 'name') {
    if (/\d/.test(text)) return 'a name should not contain numbers';
    if (!/\p{L}{2,}/u.test(text)) return 'does not look like a name';
    if (bad.length) return 'does not look like a real name';
    return null;
  }

  if (kind === 'entity') {
    if (!/\p{L}{2,}/u.test(text)) return 'does not look like a real answer';
    if (bad.length) return 'is not made of real words';
    return null;
  }

  // long free text
  const words = tokens.filter((t) => /\p{L}{2,}/u.test(t));
  if (tokens.length && bad.length / tokens.length > 0.25) return 'contains text that looks like random characters';
  if (words.length < 3) return 'is too short to be useful. Please write at least a short sentence in real words';
  const unique = new Set(words.map((w) => w.toLowerCase()));
  if (words.length >= 4 && unique.size / words.length < 0.4) return 'repeats the same words';
  return null;
}

const snippet = (s: string) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > 40 ? `${t.slice(0, 40)}…` : t;
};

export function fieldsForType(letterType = 'sop'): string[] {
  return FIELDS_BY_TYPE[letterType] ?? FIELDS_BY_TYPE.sop;
}

export function checkLetterInputs(data: Record<string, unknown>, letterType = 'sop'): FieldProblem[] {
  const fields = FIELDS_BY_TYPE[letterType] ?? FIELDS_BY_TYPE.sop;
  const problems: FieldProblem[] = [];
  for (const field of fields) {
    const value = typeof data[field] === 'string' ? (data[field] as string) : '';
    if (!value.trim()) continue; // missing required fields are reported elsewhere
    const reason = checkField(KIND[field], value);
    if (reason) {
      const label = FIELD_LABELS[field] ?? field;
      problems.push({ field, label, message: `${label}: "${snippet(value)}" ${reason}.` });
    }
  }
  return problems;
}

export function formatProblems(problems: FieldProblem[]): string {
  return [
    'Some of the details do not look real, so we did not write a letter from them. Please fix these:',
    ...problems.map((p) => `• ${p.message}`),
    'Write each answer in real words, for example: University: Lahore University of Management Sciences.',
  ].join('\n');
}

export function problemsToFieldErrors(problems: FieldProblem[]): Record<string, string> {
  return Object.fromEntries(problems.map((p) => [p.field, p.message]));
}