// Fixed scoring rules: the same inputs always give the same scores.
// These are UniQuest's own general scales, not any university's criteria.

type Point = [value: number, score: number];

// Straight line between the two nearest points
function scale(value: number, points: Point[]): number {
  if (value <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x2, y2] = points[i];
    if (value <= x2) {
      const [x1, y1] = points[i - 1];
      return Math.round(y1 + ((value - x1) / (x2 - x1)) * (y2 - y1));
    }
  }
  return points[points.length - 1][1];
}

// Monthly living funds each country asks student-visa applicants to show.
// LAST CHECKED: 27 December 2026. Update these once or twice a year.
export const RATES_CHECKED = 'December 2026';
const USD_PER = { EUR: 1.07, GBP: 1.28, CAD: 0.697, AUD: 0.652 };

const COUNTRIES: { name: string; match: RegExp; amount: number; currency: keyof typeof USD_PER; note: string; source: string }[] = [
  { name: 'Germany', match: /german|deutschland/i, amount: 992, currency: 'EUR', note: '', source: 'https://www.study-abroad.org/blog/germany-sperrkonto-guide/' },
  { name: 'Italy', match: /ital(y|ia)/i, amount: 848.32, currency: 'EUR', note: '', source: 'https://ambhanoi.esteri.it/en/italia-e-vietnam/diplomazia-culturale/studiare-in-italia/pre-enrollments-and-student-visas/' },
  { name: 'France', match: /france/i, amount: 877.5, currency: 'EUR', note: '', source: 'https://uk.diplomatie.gouv.fr/en/france-visas-french-student-visa-important-announcement' },
  { name: 'the Netherlands', match: /netherlands|holland/i, amount: 1167.64, currency: 'EUR', note: '2027 amount', source: 'https://ind.nl/en/news/fees-and-required-amounts-for-2027-known' },
  { name: 'the UK', match: /\b(uk|u\.k\.|united kingdom|england|scotland|wales)\b/i, amount: 1203, currency: 'GBP', note: 'outside London; London is higher', source: 'https://www.gov.uk/student-visa/money' },
  { name: 'Canada', match: /canada/i, amount: 23448 / 12, currency: 'CAD', note: 'outside Quebec', source: 'https://www.sfu.ca/students/isap/explore/before/permit-and-documents-tips.html' },
  { name: 'Australia', match: /australia/i, amount: 29710 / 12, currency: 'AUD', note: '', source: 'https://acu.edu.au/international-students/arriving-and-living-in-australia/living-costs' },
];

function scoreFinance(budget: number, country: string) {
  // Only when exactly one listed country is named; otherwise use the general scale
  const found = COUNTRIES.filter((c) => c.match.test(country));
  if (found.length !== 1) {
    return {
      score: scale(budget, [[300, 10], [600, 35], [900, 60], [1200, 80], [1600, 95]]),
      reason: `Based on $${budget} a month on a general scale. We have no single reference figure for this destination.`,
    };
  }
  const c = found[0];
  const needed = Math.round(c.amount * USD_PER[c.currency]);
  return {
    score: scale(budget / needed, [[0, 0], [0.5, 20], [0.75, 40], [1, 70], [1.25, 85], [1.5, 95]]),
    reason: `Your $${budget} a month compared with about $${needed}, the student visa funds figure for ${c.name}${c.note ? ` (${c.note})` : ''}, checked ${RATES_CHECKED}.`,
  };
}

// Set from the student's dropdown choices, so free text cannot change the score
const JOB: Record<string, number> = { none: 0, under6: 25, '6to12': 40, '1to2': 55, over2: 65 };
const RESEARCH: Record<string, number> = { none: 0, project: 15, thesis: 25, paper: 35 };

export function scoreProfile(gpa: number, ielts: number, budget: number, country = '', job = '', researchLevel = '') {
  const academics = scale(gpa, [[1.8, 20], [2.5, 50], [3.0, 70], [3.5, 85], [4.0, 98]]);
  const english = ielts > 0
    ? scale(ielts, [[4, 10], [5, 30], [5.5, 45], [6, 60], [6.5, 75], [7, 85], [8, 95], [9, 100]])
    : 40;
  const { score: finance, reason: financeReason } = scoreFinance(budget, country);

  const breakdown = [
    { area: 'Academics', score: academics, reason: `Based on a GPA of ${gpa.toFixed(2)} out of 4.0.` },
    {
      area: 'English',
      score: english,
      reason: ielts > 0
        ? `Based on IELTS ${ielts}. Requirements differ by program, and many ask for 6.5 or higher.`
        : 'No IELTS score entered. Some programs accept a Medium of Instruction letter.',
    },
    { area: 'Finance', score: finance, reason: financeReason },
  ];
  // Scored only when the student chose something, so leaving it blank is not punished
  let total = academics * 0.5 + english * 0.25 + finance * 0.25;
  if (job in JOB || researchLevel in RESEARCH) {
    const experience = Math.max((JOB[job] ?? 0) + (RESEARCH[researchLevel] ?? 0), 20);
    breakdown.push({ area: 'Experience', score: experience, reason: 'Based on the length of work experience and the level of research you selected. Relevance to your field is not scored.' });
    total = academics * 0.45 + english * 0.2 + finance * 0.2 + experience * 0.15;
  }
  const overall = Math.min(Math.max(Math.round(total), 5), 98);
  return { overall, breakdown };
}
