// lib/letterFields.ts
// What each kind of document asks the student for. The Letters & SOPs form is
// built from this list, so every document type shows only the questions that
// matter for it, with wording that fits it. (Before, every type showed the same
// SOP-style boxes, for example "Research interests" on a visa letter.)
//
// The server checks the same fields in lib/letterPrompts.ts.

export type LetterType =
  | 'sop'
  | 'lor_academic'
  | 'lor_professional'
  | 'motivation_letter'
  | 'visa_letter';

export type FieldName =
  | 'name' | 'university' | 'field' | 'degree' | 'cgpa'
  | 'destinationCountry'
  | 'recommenderName' | 'recommenderTitle' | 'institutionOrCompany' | 'relationship'
  | 'homeCountry' | 'fundingSource' | 'homeCountryTies'
  | 'achievements' | 'experience' | 'goals' | 'researchInterest' | 'whyUniversity';

export type FieldSpec = {
  name: FieldName;
  label: string;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  placeholder: string;
  hint?: string;
  badge?: string;       // small orange text next to the label
  fullWidth?: boolean;
};

export type SectionSpec = {
  title: string;
  note?: string;        // a short instruction shown under the title
  fields: FieldSpec[];
};

// ── Shared field definitions ─────────────────────────────────────────────────
const NAME: FieldSpec = { name: 'name', label: 'Candidate Full Name', required: true, placeholder: 'e.g. Aisha Khan' };
const UNIVERSITY: FieldSpec = { name: 'university', label: 'Target University / Institution', required: true, placeholder: 'e.g. Technical University of Munich (TUM)' };
const FIELD: FieldSpec = { name: 'field', label: 'Intended Program / Field of Study', required: true, placeholder: 'e.g. Computer Science' };
const DEGREE: FieldSpec = { name: 'degree', label: 'Completed Degree', required: true, placeholder: 'e.g. BS Computer Science' };
const CGPA: FieldSpec = { name: 'cgpa', label: 'CGPA / Academic Score', required: true, placeholder: 'e.g. 3.4/4.0 or 82%', hint: 'Include the scale: 3.4/4.0, 8.2/10 or 82%' };

const AT_LEAST_TWO =
  'Fill in at least two of the five boxes below. The letter uses only what you write, so write only true details.';

// ── Per-type forms ───────────────────────────────────────────────────────────
export const FORM_SECTIONS: Record<LetterType, SectionSpec[]> = {
  sop: [
    { title: 'A — Target Institution & Candidate', fields: [NAME, UNIVERSITY, FIELD, DEGREE, CGPA] },
    {
      title: 'B — About You',
      note: AT_LEAST_TWO,
      fields: [
        { name: 'achievements', label: 'Projects & Achievements', multiline: true, rows: 4,
          placeholder: 'e.g. Final-year project: a student attendance system built with Flask and used in my department.',
          hint: 'Say what you built or did. Add tools or results only if they are true.' },
        { name: 'experience', label: 'Work / Internship / Lab Experience', multiline: true, rows: 4,
          placeholder: 'e.g. Six-month internship at a software company, working on the backend of a booking system.',
          hint: 'Describe your real responsibilities.' },
        { name: 'goals', label: 'Career Goals (After Graduation)', multiline: true, rows: 3,
          placeholder: 'e.g. Work on reliable backend systems for healthcare software.' },
        { name: 'researchInterest', label: 'Research / Academic Interests', multiline: true, rows: 3,
          placeholder: 'e.g. Databases, distributed systems and software reliability.' },
        { name: 'whyUniversity', label: 'Why This University & Program?', badge: 'makes the letter specific', multiline: true, rows: 3, fullWidth: true,
          placeholder: 'e.g. The courses in distributed systems match my final-year project, and I want to learn from the research group in this area.',
          hint: 'Naming a real course, professor or lab shows you researched the program. Only name things that are real.' },
      ],
    },
  ],

  motivation_letter: [
    { title: 'A — Target Program & Candidate', fields: [NAME, UNIVERSITY, FIELD, DEGREE, CGPA] },
    {
      title: 'B — Your Background & Motivation',
      note: AT_LEAST_TWO,
      fields: [
        { name: 'researchInterest', label: 'Academic Background & Interests', multiline: true, rows: 3,
          placeholder: 'e.g. My degree focused on software engineering; I am most interested in databases and data systems.' },
        { name: 'achievements', label: 'Relevant Projects & Skills', multiline: true, rows: 4,
          placeholder: 'e.g. Final-year project: a student attendance system built with Flask. Skills: Python, SQL, Git.',
          hint: 'Mention only projects and skills you really have.' },
        { name: 'experience', label: 'Practical Experience', multiline: true, rows: 3,
          placeholder: 'e.g. Six-month internship at a software company, working on a booking system.' },
        { name: 'goals', label: 'Long-Term Goals', multiline: true, rows: 3,
          placeholder: 'e.g. Work as a data engineer on healthcare systems.' },
        { name: 'whyUniversity', label: 'Why This Program & University?', badge: 'makes the letter specific', multiline: true, rows: 3, fullWidth: true,
          placeholder: 'e.g. The program includes modules in data systems that match my background.',
          hint: 'Name real modules or research groups, not guesses.' },
      ],
    },
  ],

  lor_academic: [
    {
      title: 'A — Candidate & Target Program',
      fields: [
        { ...NAME },
        { ...UNIVERSITY, label: 'University the Candidate Is Applying To' },
        { ...FIELD, label: 'Program the Candidate Is Applying For' },
        { ...DEGREE, label: "Candidate's Completed Degree" },
        { ...CGPA, label: "Candidate's CGPA / Academic Score", required: false, hint: 'Optional. Add it only if the recommender can confirm it.' },
      ],
    },
    {
      title: 'B — Academic Recommender Details',
      fields: [
        { name: 'recommenderName', label: "Recommender's Name", placeholder: 'e.g. Dr. Robert Davies', hint: 'Optional. Left blank, the letter shows [Recommender’s full name] to fill in.' },
        { name: 'recommenderTitle', label: "Recommender's Title", placeholder: 'e.g. Associate Professor' },
        { name: 'institutionOrCompany', label: 'University / Department', placeholder: 'e.g. School of Computing' },
        { name: 'relationship', label: 'How the Recommender Knows the Candidate', required: true, multiline: true, rows: 2,
          placeholder: "e.g. Supervised the candidate's final-year project for one year." },
      ],
    },
    {
      title: 'C — What the Recommender Can Speak About',
      note: 'Add at least one detail. The letter uses only what you write.',
      fields: [
        { name: 'achievements', label: 'Projects, Thesis or Coursework', multiline: true, rows: 4,
          placeholder: "e.g. Final-year project: a student attendance system built with Flask.",
          hint: 'What the recommender actually saw the candidate do.' },
        { name: 'researchInterest', label: 'Strengths & Academic Interests', multiline: true, rows: 3,
          placeholder: 'e.g. Strong in databases; careful and reliable in group work.' },
        { name: 'experience', label: 'Research or Lab Experience (optional)', multiline: true, rows: 3,
          placeholder: 'e.g. Worked as a teaching assistant for the databases course.' },
      ],
    },
  ],

  lor_professional: [
    {
      title: 'A — Candidate & Target Program',
      fields: [
        { ...NAME },
        { ...UNIVERSITY, label: 'University the Candidate Is Applying To' },
        { ...FIELD, label: 'Program the Candidate Is Applying For' },
      ],
    },
    {
      title: 'B — Professional Recommender Details',
      fields: [
        { name: 'recommenderName', label: "Recommender's Name", placeholder: 'e.g. Sarah Jenkins', hint: 'Optional. Left blank, the letter shows [Recommender’s full name] to fill in.' },
        { name: 'recommenderTitle', label: "Recommender's Job Title", placeholder: 'e.g. Engineering Manager' },
        { name: 'institutionOrCompany', label: 'Company / Organization', placeholder: 'e.g. FinTech Solutions Ltd' },
        { name: 'relationship', label: 'How the Recommender Knows the Candidate', required: true, multiline: true, rows: 2,
          placeholder: 'e.g. Was the candidate’s direct manager during a six-month internship.' },
      ],
    },
    {
      title: 'C — Work Contributions',
      note: 'Add at least one detail. The letter uses only what you write.',
      fields: [
        { name: 'experience', label: 'Work Responsibilities & Contributions', multiline: true, rows: 4,
          placeholder: 'e.g. Worked on the backend of the booking system and wrote automated tests.',
          hint: 'Real responsibilities the recommender saw.' },
        { name: 'achievements', label: 'Deliverables & Results', multiline: true, rows: 3,
          placeholder: 'e.g. Delivered the payment reminder feature before the release.',
          hint: 'Add numbers only if they are true.' },
        { name: 'goals', label: "Candidate's Career Direction (optional)", multiline: true, rows: 3,
          placeholder: 'e.g. Wants to specialise in data engineering.' },
      ],
    },
  ],

  visa_letter: [
    {
      title: 'A — Applicant & Program',
      fields: [
        { ...NAME, label: 'Applicant Full Name' },
        { ...UNIVERSITY, label: 'University That Admitted You' },
        { ...FIELD, label: 'Program You Will Study' },
        { name: 'destinationCountry', label: 'Destination Country', required: true, placeholder: 'e.g. Germany' },
        { ...DEGREE, label: 'Latest Completed Degree (optional)', required: false },
      ],
    },
    {
      title: 'B — Funding & Ties to Home Country',
      note: 'Write what is true. A visa letter must match your documents, and an embassy can check it.',
      fields: [
        { name: 'homeCountry', label: 'Home Country / City', placeholder: 'e.g. Lahore, Pakistan' },
        { name: 'fundingSource', label: 'How Your Studies Will Be Funded', required: true, multiline: true, rows: 3, fullWidth: true,
          placeholder: 'e.g. A blocked account funded by my parents, and my own savings.',
          hint: 'Do not state amounts unless you can show the documents.' },
        { name: 'homeCountryTies', label: 'Ties to Your Home Country', required: true, multiline: true, rows: 3, fullWidth: true,
          placeholder: 'e.g. My family lives in Lahore, and I plan to return and work in the software industry.',
          hint: 'Only real ties: family, property, a job or business to return to.' },
      ],
    },
    {
      title: 'C — Study Plan',
      fields: [
        { name: 'whyUniversity', label: 'Why This Program & Country?', multiline: true, rows: 3,
          placeholder: 'e.g. The program matches my degree in software engineering.' },
        { name: 'goals', label: 'Plans After Your Studies', multiline: true, rows: 3,
          placeholder: 'e.g. Return to Pakistan and work as a data engineer.' },
      ],
    },
  ],
};

// ── Helpers ──────────────────────────────────────────────────────────────────
export function fieldsFor(type: LetterType): FieldName[] {
  return FORM_SECTIONS[type].flatMap((s) => s.fields.map((f) => f.name));
}

export function requiredFor(type: LetterType): FieldName[] {
  return FORM_SECTIONS[type].flatMap((s) => s.fields.filter((f) => f.required).map((f) => f.name));
}

// Only the answers that belong to this document type. Old text typed under
// another document type is not sent.
export function pickFormFields(type: LetterType, form: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of fieldsFor(type)) out[name] = form[name] ?? '';
  return out;
}
