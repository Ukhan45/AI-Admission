// Programme facts copied from the university's OWN pages. Add only what you have
// read there yourself, and update `checked` whenever you re-check an entry.
export type VerifiedProgram = {
  university: string; program: string; country: RegExp; field: RegExp; level: 'MS' | 'BS';
  requirements: string; url: string; checked: string;
};

const PROGRAMS: VerifiedProgram[] = [
  {
    university: 'Sapienza University of Rome', program: 'MSc Cybersecurity', level: 'MS',
    country: /ital(y|ia)/i, field: /cyber|information security|network security/i,
    requirements: "Bachelor's degree and English at B2 level. The committee also assesses your background and may interview you.",
    url: 'https://cybersecurity.uniroma1.it/admission', checked: '27 December 2026',
  },
  {
    university: 'University of Padua', program: "Master's in Cybersecurity", level: 'MS',
    country: /ital(y|ia)/i, field: /cyber|information security|network security/i,
    requirements: "Bachelor's degree with specific computing courses, a final grade of at least 84/110 or equivalent, and English at B2 level.",
    url: 'https://cybersecurity.math.unipd.it/study-plan', checked: '27 December 2026',
  },
  {
    university: 'KTH Royal Institute of Technology', program: 'MSc Cybersecurity', level: 'MS',
    country: /sweden/i, field: /cyber|information security|network security/i,
    requirements: "Bachelor's degree with the required computing courses, and English (for example IELTS 6.5 overall).",
    url: 'https://www.kth.se/en/studies/2.23106/master/cybersecurity/entry-requirements-cybersecurity-1.1076016', checked: '27 December 2026',
  },
  {
    university: 'TalTech (joint with the University of Tartu)', program: 'MSc Cybersecurity', level: 'MS',
    country: /estonia/i, field: /cyber|information security|network security/i,
    requirements: "Bachelor's degree or equivalent, plus education or work experience in IT. See the university page for the English requirement.",
    url: 'https://ois2.taltech.ee/uusois/programme/IVCM09/23', checked: '27 December 2026',
  },
  {
    university: 'Politecnico di Torino', program: 'MSc Cybersecurity Engineering', level: 'MS',
    country: /ital(y|ia)/i, field: /cyber|information security|network security/i,
    requirements: "Engineering or computer science background, and English at IELTS 5.5 level.",
    url: 'https://www.polito.it/sites/default/files/2026-03/Annex%201_TABELLA%20REQUISITI%20LM%202627.pdf', checked: '27 December 2026',
  },
  {
    university: 'Royal Holloway, University of London', program: 'MSc Information Security', level: 'MS',
    country: /\b(uk|united kingdom|england)\b/i, field: /cyber|information security|network security/i,
    requirements: "English: IELTS 6.5 overall, no subscore below 5.5. See the university for degree requirements.",
    url: 'https://www.royalholloway.ac.uk/international/programmesandapplying/englishlanguagerequirements.aspx', checked: '27 December 2026',
  },
  {
    university: 'City University of Hong Kong', program: 'MSc Cybersecurity', level: 'MS',
    country: /hong ?kong/i, field: /cyber|information security|network security/i,
    requirements: "English: IELTS 6.0 overall; applicants at 6.0 must also pass an English interview.",
    url: 'https://www.cs.cityu.edu.hk/academic-programmes/msc-cybersecurity/admissions', checked: '27 December 2026',
  },
  {
    university: 'University of Edinburgh', program: 'MSc Cyber Security, Privacy and Trust', level: 'MS',
    country: /\b(uk|united kingdom|scotland)\b/i, field: /cyber|information security|network security/i,
    requirements: "UK 2:1 or equivalent in a quantitative subject, with programming and mathematics. IELTS 7.0 (6.5 in three parts, 6.0 in the fourth).",
    url: 'https://study.ed.ac.uk/programmes/postgraduate-taught/971-cyber-security-privacy-and-trust', checked: '27 December 2026',
  },
  {
    university: 'Saarland University', program: 'MSc Cybersecurity', level: 'MS',
    country: /german|deutschland/i, field: /cyber|information security|network security/i,
    requirements: "Bachelor\'s in cybersecurity, computer science or related, programming skills and English at C1 level.",
    url: 'https://cysec.uni-saarland.de/master/cybersecurity/', checked: '27 December 2026',
  },
];

// Only where the university's own page states an IELTS number. B2/C1 entries are
// left out on purpose: universities map those levels to different scores.
const IELTS_MIN: Record<string, number> = {
  'Politecnico di Torino': 5.5,
  'KTH Royal Institute of Technology': 6.5,
  'Royal Holloway, University of London': 6.5,
  'City University of Hong Kong': 6.0,
  'University of Edinburgh': 7.0,
};

function ieltsNote(university: string, score: number) {
  const min = IELTS_MIN[university];
  if (!min || !(score > 0)) return null;
  return score >= min
    ? { ok: true, text: `Your overall IELTS ${score} meets the ${min} overall. Check the section scores too.` }
    : { ok: false, text: `Your IELTS ${score} is below the ${min} overall listed here.` };
}

export function findPrograms(country: string, field: string, level: string, ielts = 0) {
  const anyCountry = !country.trim() || /^any/i.test(country.trim());
  return PROGRAMS
    .filter((p) => p.level === level && p.field.test(field) && (anyCountry || p.country.test(country)))
    .map(({ university, program, requirements, url, checked }) => ({ university, program, requirements, url, checked, ielts: ieltsNote(university, ielts) }));
}
