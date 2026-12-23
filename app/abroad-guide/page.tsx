'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

// ── Types ────────────────────────────────────────────────────────────────────
interface Step {
  icon: string;
  title: string;
  body: React.ReactNode;
  warn?: string;
  info?: string;
  good?: string;
}

interface Phase {
  number: string;
  title: string;
  subtitle: string;
  color: string;
  bg: string;
  steps: Step[];
}

type SourceLink = [label: string, url: string];

const LAST_REVIEWED = 'November 2026';

// Small link chips used inside tables
function SourceChips({ links }: { links: SourceLink[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {links.map(([label, url]) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full border border-[#1D3350] bg-[#0E1A2B] px-2 py-1 text-[11px] font-semibold text-[#00D6A0] hover:border-[#00D6A0] transition"
        >
          {label} ↗
        </a>
      ))}
    </div>
  );
}

// ── Country overview (general picture only; official sources are linked) ────
const COUNTRIES: { country: string; tuition: string; work: string; links: SourceLink[] }[] = [
  {
    country: 'Germany',
    tuition:
      'Many public universities charge no tuition, but not all. Some states, such as Baden-Württemberg, charge non-EU students (€1,500 per semester there). Semester fees and living costs still apply.',
    work: 'A residence permit of up to 18 months to look for work after graduation is possible. Conditions apply.',
    links: [
      ['DAAD costs', 'https://www.daad.de/en/study-and-research-in-germany/plan-your-studies/costs-of-education-and-living/'],
      ['Visa info', 'https://www.auswaertiges-amt.de/en/visa-service'],
    ],
  },
  {
    country: 'UK',
    tuition: 'Set by each university. International fees are usually higher than for UK students. Check the course page.',
    work: 'The Graduate visa is currently 2 years (3 for PhD). For applications from 1 January 2027 it is due to be 18 months for bachelor’s and master’s graduates. These rules are changing, so check GOV.UK.',
    links: [
      ['Student visa', 'https://www.gov.uk/student-visa'],
      ['Graduate visa', 'https://www.gov.uk/graduate-visa'],
    ],
  },
  {
    country: 'Canada',
    tuition: 'Set by each institution. Check the program page.',
    work: 'A post-graduation work permit may be possible. Its length depends on your program length (up to 3 years), and there are language and eligibility requirements.',
    links: [
      ['Study permit', 'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada.html'],
      ['Work after study', 'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/eligibility.html'],
    ],
  },
  {
    country: 'Romania',
    tuition: 'Set by each university. Many programs are taught in English. Check the program page.',
    work: 'Check the official immigration and study sources.',
    links: [
      ['Study portal', 'https://www.studyinromania.gov.ro'],
      ['E-visa', 'https://evisa.mae.ro'],
    ],
  },
  {
    country: 'Hungary',
    tuition: 'Set by each university. The Stipendium Hungaricum scholarship programme exists for eligible countries.',
    work: 'Check the official immigration and study sources.',
    links: [['Stipendium Hungaricum', 'https://stipendiumhungaricum.hu']],
  },
  {
    country: 'Türkiye',
    tuition: 'Set by each university. The Türkiye Scholarships programme exists for international students.',
    work: 'Check the official immigration and study sources.',
    links: [['Türkiye Scholarships', 'https://www.turkiyeburslari.gov.tr']],
  },
  {
    country: 'China',
    tuition: 'Set by each university. CSC scholarships exist for eligible students.',
    work: 'Check the official immigration and study sources.',
    links: [['CSC / Campus China', 'https://www.campuschina.org']],
  },
];

const SCHOLARSHIPS: { name: string; country: string; link: SourceLink }[] = [
  { name: 'HEC overseas scholarships', country: 'Various', link: ['HEC', 'https://www.hec.gov.pk/english/scholarshipsgrants'] },
  { name: 'Fulbright (USEFP)', country: 'USA', link: ['USEFP', 'https://www.usefp.org'] },
  { name: 'Erasmus Mundus / Erasmus+', country: 'EU', link: ['Erasmus+', 'https://erasmus-plus.ec.europa.eu'] },
  { name: 'DAAD', country: 'Germany', link: ['DAAD', 'https://www.daad.de/en'] },
  { name: 'CSC China Scholarship', country: 'China', link: ['Campus China', 'https://www.campuschina.org'] },
  { name: 'Stipendium Hungaricum', country: 'Hungary', link: ['Official site', 'https://stipendiumhungaricum.hu'] },
  { name: 'Türkiye Scholarships', country: 'Türkiye', link: ['Official site', 'https://www.turkiyeburslari.gov.tr'] },
];

// ── Data ─────────────────────────────────────────────────────────────────────
const PHASES: Phase[] = [
  {
    number: '1',
    title: 'Research & Decide',
    subtitle: 'Months 1–3 · The foundation of everything',
    color: '#00D6A0',
    bg: '#0F2D2A',
    steps: [
      {
        icon: '🎓',
        title: 'What degree level are you applying for?',
        body: (
          <div className="space-y-2 mt-2">
            {[
              ["Bachelor's", 'Usually after A-Levels, FSc or an equivalent qualification. Typically a 3–4 year undergraduate degree.'],
              ["Master's", "Usually after a bachelor's degree. Check that your degree subject and length meet the program's entry rules."],
              ['PhD', 'Usually after a Master’s degree (some programs accept strong bachelor’s graduates). Often research-based. Funding varies: some positions are paid and others are not.'],
            ].map(([label, desc]) => (
              <div key={label} className="flex gap-3 bg-[#12233A] rounded-lg px-3 py-2">
                <span className="font-bold text-[#00D6A0] text-sm w-24 shrink-0">{label}</span>
                <span className="text-sm text-[#A9B8CC]">{desc}</span>
              </div>
            ))}
          </div>
        ),
      },
      {
        icon: '🎯',
        title: 'Choose your field — be specific',
        body: (
          <p className="text-sm text-[#A9B8CC] mt-1">
            Vague field choices lead to poor program matches and weak applications.{' '}
            <span className="text-[#FB7185] font-medium">“I want to study technology”</span> is not a program.{' '}
            <span className="text-[#00D6A0] font-medium">“MS Cyber Security”</span> or{' '}
            <span className="text-[#00D6A0] font-medium">“MSc Data Science with a machine learning focus”</span> is the
            level of detail you need before you open a university website.
          </p>
        ),
      },
      {
        icon: '🗺️',
        title: 'Choose your target country',
        body: (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-xs border-collapse">
              <thead>
                <tr className="bg-[#0F2D2A] text-[#34E0B1]">
                  {['Country', 'Tuition (general picture)', 'Post-study work (general)', 'Official sources'].map((h) => (
                    <th key={h} className="px-2 py-2 text-left font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COUNTRIES.map((row, i) => (
                  <tr key={row.country} className={i % 2 === 0 ? 'bg-[#0E1A2B]' : 'bg-[#12233A]'}>
                    <td className="px-2 py-2 border border-[#1D3350] font-medium text-[#F4F8FC] align-top">{row.country}</td>
                    <td className="px-2 py-2 border border-[#1D3350] text-[#A9B8CC] align-top">{row.tuition}</td>
                    <td className="px-2 py-2 border border-[#1D3350] text-[#A9B8CC] align-top">{row.work}</td>
                    <td className="px-2 py-2 border border-[#1D3350] align-top"><SourceChips links={row.links} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
        info: `This is a general overview, last reviewed ${LAST_REVIEWED}. Fees and rules change, and they depend on your program, nationality and personal situation. Confirm everything on the official sources in the last column.`,
        warn: 'Do not choose a country only because a video or an agent made it sound easy. Compare costs, language requirements, funding options and visa rules on the official sources for each country.',
      },
      {
        icon: '🔍',
        title: 'Shortlist universities',
        body: (
          <ul className="mt-2 space-y-1.5">
            {[
              ['University websites', 'Read the specific program page, not just the homepage. It lists the real entry requirements.'],
              ['Mastersportal.eu', 'A search tool for Master’s programs in Europe (third-party site)'],
              ['UCAS.com', 'The official application service for UK undergraduate programs'],
              ['HEC (hec.gov.pk)', 'If you plan to use a foreign degree in Pakistan later, check HEC’s current rules for recognising foreign degrees'],
            ].map(([tool, desc]) => (
              <li key={tool} className="flex gap-2 text-sm text-[#A9B8CC]">
                <span className="text-[#00D6A0] mt-0.5">·</span>
                <span><span className="font-medium text-[#F4F8FC]">{tool}</span> — {desc}</span>
              </li>
            ))}
          </ul>
        ),
        warn: 'Check that each university is officially recognised in its own country. If you plan to return and use the degree in Pakistan, also check HEC’s recognition and equivalence requirements for foreign degrees before you commit.',
      },
    ],
  },
  {
    number: '2',
    title: 'Language & Entrance Tests',
    subtitle: 'Months 3–6 · Check what each program requires',
    color: '#A5B4FC',
    bg: '#1E2A55',
    steps: [
      {
        icon: '🗣️',
        title: 'English-language proof — check what your program accepts',
        body: (
          <div className="mt-2 space-y-2">
            <p className="text-sm text-[#A9B8CC]">
              IELTS or another English-language test may be required depending on the university and program. Some
              institutions accept alternative tests (for example TOEFL, PTE, Duolingo or Cambridge) or provide
              exemptions, for example if your previous degree was taught in English. Some programs are taught in
              another language and ask for proof of that language instead. Read the exact rule on your program page.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {[
                ['Typical requirement', 'Many programs ask for roughly IELTS 6.0–7.0 overall. Competitive programs may ask for more.'],
                ['Where to register', 'Official test providers, for example idp.com/pakistan or britishcouncil.org.pk'],
                ['Cost', 'Test fees change. Check the official booking page.'],
                ['Validity', 'Often about 2 years from the test date. Confirm with your university.'],
                ['Preparation time', 'Depends on your starting level.'],
                ['First step', 'Check your program’s English requirement, then decide which test to take.'],
              ].map(([label, val]) => (
                <div key={label} className="bg-[#12233A] rounded-lg px-3 py-2">
                  <div className="text-[10px] font-bold text-[#A5B4FC] uppercase tracking-wider">{label}</div>
                  <div className="text-sm text-[#A9B8CC] mt-0.5">{val}</div>
                </div>
              ))}
            </div>
          </div>
        ),
        warn: 'If you need a test, book early. Test dates can fill up, especially in large cities, and your result must be ready before the application deadline.',
      },
      {
        icon: '✏️',
        title: 'GRE or GMAT — only if a program asks for it',
        body: (
          <p className="text-sm text-[#A9B8CC] mt-1">
            Some programs, especially in the USA, ask for GRE or GMAT scores. Many do not. Always check the{' '}
            <span className="font-medium text-[#F4F8FC]">specific program’s admissions page</span>, not just the
            university homepage.
          </p>
        ),
        info: 'Many programs became test-optional in recent years. Always verify the current requirement on the program page.',
      },
      {
        icon: '📅',
        title: 'Sample 8-week IELTS plan (if you decide to take IELTS)',
        body: (
          <ol className="mt-2 space-y-2">
            {[
              'Week 1–2: Take a full practice test. Find your weakest area (Reading, Writing, Listening or Speaking) and practise it first.',
              'Week 3–4: Daily Reading and Listening practice with timed tests.',
              'Week 5–6: Focus on Writing Task 1 and Task 2. Study the band descriptors and write practice essays.',
              'Week 7: Full mock tests under exam conditions.',
              'Week 8: Light revision, Speaking practice with a partner, and rest before test day.',
            ].map((step, i) => (
              <li key={i} className="flex gap-3 text-sm text-[#A9B8CC]">
                <span className="w-6 h-6 rounded-full bg-[#1E2A55] text-[#A5B4FC] border border-[#3B4A8F] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        ),
        info: 'This is a sample only. Adjust the plan to your level and your test date.',
      },
    ],
  },
  {
    number: '3',
    title: 'Prepare Your Documents',
    subtitle: 'Months 5–8 · Follow each university’s own checklist',
    color: '#FBBF24',
    bg: '#3A3016',
    steps: [
      {
        icon: '📄',
        title: 'Documents universities commonly ask for — follow each university’s own list',
        body: (
          <ul className="mt-2 space-y-1.5">
            {[
              'Degree certificate and transcripts (copies or originals as the university asks; attested only if requested)',
              'Language test result, if the program requires one',
              'Valid passport (check the validity your university and the visa rules require)',
              'CNIC copy, if requested',
              'Passport-size photographs, if requested',
              'Anything else the program lists (portfolio, reference letters, certificates)',
            ].map((item, i) => (
              <li key={i} className="flex gap-2 text-sm text-[#A9B8CC]">
                <span className="text-[#FBBF24] mt-0.5 shrink-0">☐</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ),
        info: 'Requirements differ between universities. Many accept scanned or certified copies when you apply and ask for attested documents later, for enrollment or the visa. HEC equivalence is not a universal requirement: it mainly relates to recognising foreign qualifications in Pakistan, or to specific cases. Do it only if a university, scholarship or official process asks for it.',
      },
      {
        icon: '✍️',
        title: 'Documents you write — these carry real weight',
        body: (
          <div className="mt-2 space-y-3">
            {[
              { name: 'Statement of Purpose (SOP)', desc: 'An essay explaining your background, achievements, why this program and university, and your goals. Follow the word limit the university gives, and write a tailored version for each university.' },
              { name: 'Academic CV / Resume', desc: 'Usually 1–2 pages: education, relevant coursework, projects, internships, awards and leadership roles. Follow the format the university prefers (for example, some European programs expect a photo and others discourage one).' },
              { name: 'Letters of Recommendation (LORs)', desc: 'Many programs ask for 1–3 reference letters from professors or employers. Ask early, and give your referees your CV and SOP so they can write something specific.' },
            ].map(({ name, desc }) => (
              <div key={name} className="bg-[#12233A] border border-[#1D3350] rounded-lg px-3 py-2.5">
                <div className="font-medium text-[#F4F8FC] text-sm">{name}</div>
                <div className="text-sm text-[#A9B8CC] mt-1">{desc}</div>
              </div>
            ))}
          </div>
        ),
        info: 'AI tools, including UniQuest AI, can help you draft these, but every detail must be true and written in your own voice. Review, personalize and verify everything before you submit.',
      },
      {
        icon: '🔏',
        title: 'Pakistani document verification — the usual order (only if required)',
        body: (
          <div className="mt-2 space-y-2">
            {[
              ['Step 1', 'Board or university verification', 'School certificates: your education Board. Degrees and transcripts: your university’s Controller of Examinations, where needed.'],
              ['Step 2', 'IBCC or HEC', 'School certificates: IBCC attestation. Degrees and transcripts: HEC e-Attestation (online).'],
              ['Step 3', 'MOFA', 'An apostille for countries that accept it, or ordinary attestation otherwise.'],
              ['Step 4', 'Embassy legalisation (only if required)', 'Needed only if the destination does not accept apostille (for example Germany and Austria objected to Pakistan joining the Apostille Convention), or if the embassy asks for it.'],
            ].map(([step, label, desc]) => (
              <div key={step} className="flex gap-3 items-start">
                <div className="w-16 shrink-0 bg-[#3A3016] text-[#FBBF24] border border-[#FBBF24]/30 text-xs font-bold rounded px-2 py-1 text-center">{step}</div>
                <div>
                  <div className="text-sm font-medium text-[#F4F8FC]">{label}</div>
                  <div className="text-xs text-[#A9B8CC]">{desc}</div>
                </div>
              </div>
            ))}
            <p className="text-sm text-[#A9B8CC] pt-1">
              Want a step-by-step plan for your own documents and country?{' '}
              <Link href="/document-checker" className="font-semibold text-[#00D6A0] underline">
                Try the UniQuest Document Checker
              </Link>.
            </p>
          </div>
        ),
        info: 'Procedures and fees changed in 2026: HEC and MOFA now run online systems, and IBCC has announced online attestation from January 2027. Confirm the current process on the official HEC, IBCC and MOFA websites.',
        warn: 'Start this only when a university, scholarship or embassy tells you it is required. Processing times vary. Use official portals only: forged stamps and unofficial agents can get an application rejected.',
      },
    ],
  },
  {
    number: '4',
    title: 'Apply & Find Funding',
    subtitle: 'Months 6–10 · Many students apply to several universities',
    color: '#C4B5FD',
    bg: '#2A2350',
    steps: [
      {
        icon: '📨',
        title: 'Submit your applications',
        body: (
          <div className="mt-2 space-y-2">
            <p className="text-sm text-[#A9B8CC]">
              Many students apply to several universities, with a mix of reach, target and safe options, and write a
              tailored SOP for each. Check every university’s own deadlines and instructions.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {[
                ['Intake seasons', 'Vary by country and university, commonly autumn (September) and spring (January). Check each program page.'],
                ['Deadlines', 'Differ widely by country, university and program. Note them early.'],
                ['Rolling admissions', 'Some programs review applications as they arrive, so applying earlier can help.'],
                ['Application fees', 'Some universities and application services charge fees and others do not. Check before you pay.'],
              ].map(([label, val]) => (
                <div key={label} className="bg-[#12233A] rounded-lg px-3 py-2">
                  <div className="text-[10px] font-bold text-[#C4B5FD] uppercase tracking-wider">{label}</div>
                  <div className="text-sm text-[#A9B8CC] mt-0.5">{val}</div>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        icon: '💰',
        title: 'Scholarships to explore (check each official site)',
        body: (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#2A2350] text-[#C4B5FD]">
                  {['Scholarship', 'Country', 'Official site'].map((h) => (
                    <th key={h} className="px-2 py-2 text-left font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SCHOLARSHIPS.map((row, i) => (
                  <tr key={row.name} className={i % 2 === 0 ? 'bg-[#0E1A2B]' : 'bg-[#12233A]'}>
                    <td className="px-2 py-2 border border-[#1D3350] font-medium text-[#F4F8FC]">{row.name}</td>
                    <td className="px-2 py-2 border border-[#1D3350] text-[#A9B8CC]">{row.country}</td>
                    <td className="px-2 py-2 border border-[#1D3350]"><SourceChips links={[row.link]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
        info: 'What a scholarship covers, who can apply, how many places there are and the deadlines all change from year to year, and some programmes may be paused or changed. Confirm everything on the official website before you plan around a scholarship. Scholarship deadlines are often earlier than university deadlines.',
      },
      {
        icon: '🧮',
        title: 'Budget the full cost',
        body: (
          <div className="mt-2 space-y-1.5">
            {[
              ['Tuition fees', 'Set by each university and can range from none to very high. Check the program page.'],
              ['Semester or admin fees', 'Often charged even where tuition is free.'],
              ['Accommodation', 'Varies a lot by city. A university residence is often cost-effective, but places can be limited.'],
              ['Food and transport', 'Use the university’s or city’s own cost-of-living estimates.'],
              ['Health insurance', 'Often required for the visa or enrollment. Rules differ by country.'],
              ['Visa and application fees', 'Check the official visa page of your destination.'],
              ['Initial setup', 'Deposit, bedding, kitchen items and a SIM card.'],
              ['Flights', 'Prices vary by season and destination.'],
              ['Funds for the visa', 'Many countries set a minimum amount you must show. Check the official requirement.'],
            ].map(([label, val]) => (
              <div key={label} className="flex gap-3 text-sm">
                <span className="text-[#7488A3] w-40 shrink-0">{label}</span>
                <span className="text-[#A9B8CC] font-medium">{val}</span>
              </div>
            ))}
            <p className="text-sm text-[#A9B8CC] pt-2">
              Example of an official cost source:{' '}
              <a
                href="https://www.daad.de/en/study-and-research-in-germany/plan-your-studies/costs-of-education-and-living/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#00D6A0] underline"
              >
                DAAD, costs of education and living in Germany ↗
              </a>
            </p>
          </div>
        ),
        info: 'Use the official figures from the university and the destination country instead of rough guesses from social media or agents.',
      },
    ],
  },
  {
    number: '5',
    title: 'Accept Offer & Apply for Visa',
    subtitle: 'Months 9–14 · Be thorough and follow the official instructions',
    color: '#FB7185',
    bg: '#2A1219',
    steps: [
      {
        icon: '✅',
        title: 'Evaluating and accepting your offer',
        body: (
          <ul className="mt-2 space-y-1.5">
            {[
              'Start date — confirm it matches the intake you planned for',
              'Tuition amount — confirm it matches what was advertised when you applied',
              'Conditions — some offers require final results, an English score or other requirements',
              'Scholarship details — check whether any university scholarship is included',
              'Acceptance or deposit deadline — check the exact date in your offer',
            ].map((item, i) => (
              <li key={i} className="flex gap-2 text-sm text-[#A9B8CC]">
                <span className="text-[#FB7185] mt-0.5 shrink-0">·</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ),
        info: 'Each offer has its own acceptance deadline. If you are still waiting for a scholarship decision, ask the university what options you have before the deadline passes.',
      },
      {
        icon: '🛂',
        title: 'Student visa documents — typical items (check the official list)',
        body: (
          <ul className="mt-2 space-y-1.5">
            {[
              'Valid passport (check the exact validity your destination requires)',
              'University offer or acceptance letter',
              'Proof of funds in the form your destination accepts (for example bank statements, a blocked account, a scholarship letter or a sponsor letter)',
              'Academic documents, attested or legalised if the embassy requires it',
              'English-language evidence, if required',
              'Health or travel insurance, if required',
              'Proof of accommodation, if required',
              'Visa application form from the official embassy or immigration website',
              'Visa fee payment receipt',
              'Photographs to the embassy’s specifications',
              'NOC from your employer, if you are employed and it is requested',
            ].map((item, i) => (
              <li key={i} className="flex gap-2 text-sm text-[#A9B8CC]">
                <span className="text-[#FB7185] mt-0.5 shrink-0">☐</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ),
        warn: 'Requirements and processing times differ by country, embassy and visa type. Use only the official embassy or immigration website of your destination, and apply well before your travel date. Never submit false, altered or misleading documents: it can lead to refusal and long-term entry bans.',
      },
      {
        icon: '🏦',
        title: 'Proof of funds — show it clearly and truthfully',
        body: (
          <div className="mt-2 space-y-2">
            {[
              ['Amount required', 'Set by each country, and sometimes by the program. Check the official visa page.'],
              ['Whose account', 'Your own account or a sponsor’s, with the documents the embassy asks for (for example a sponsor letter).'],
              ['Statement period', 'Many embassies ask for several months of statements. Check how many.'],
              ['What they look at', 'A clear, documented source of funds and a consistent history. Large unexplained deposits may need an explanation.'],
              ['Scholarships', 'If you have a scholarship, the official award letter is normally part of your evidence.'],
            ].map(([label, val]) => (
              <div key={label} className="flex gap-3 text-sm bg-[#12233A] rounded-lg px-3 py-2">
                <span className="font-medium text-[#F4F8FC] w-36 shrink-0">{label}</span>
                <span className="text-[#A9B8CC]">{val}</span>
              </div>
            ))}
          </div>
        ),
        warn: 'Do not borrow money to temporarily inflate your balance, and do not submit anything that is not true. Misrepresenting your funds can lead to refusal and a ban.',
      },
    ],
  },
  {
    number: '6',
    title: 'Pre-Departure & Arrival',
    subtitle: 'Months 14–16 · Practical steps before you fly',
    color: '#7DD3FC',
    bg: '#0F2433',
    steps: [
      {
        icon: '🏠',
        title: 'Arrange accommodation before you arrive',
        body: (
          <div className="mt-2 space-y-2">
            <p className="text-sm text-[#A9B8CC]">
              Book as early as you can. Arriving without confirmed accommodation can be expensive and stressful.
            </p>
            {[
              ['University dormitory', 'Often cost-effective and convenient. Apply soon after accepting your offer, because places can be limited.'],
              ['Private student housing', 'Book through the university’s accommodation office or a reputable housing service.'],
              ['Shared apartment', 'Often found through student groups. Be careful with scams.'],
            ].map(([label, desc]) => (
              <div key={label} className="flex gap-3 bg-[#12233A] rounded-lg px-3 py-2">
                <span className="font-medium text-[#F4F8FC] text-sm w-40 shrink-0">{label}</span>
                <span className="text-sm text-[#A9B8CC]">{desc}</span>
              </div>
            ))}
          </div>
        ),
        warn: 'Never pay a deposit to someone you cannot verify, and be careful with offers that look too cheap or that rush you to pay.',
      },
      {
        icon: '✈️',
        title: 'Final checklist before you fly',
        body: (
          <ul className="mt-2 space-y-1.5">
            {[
              'Keep your original documents in your carry-on luggage',
              'Bring attested copies as a backup in your checked luggage',
              'Store scans of every document in cloud storage and email them to yourself',
              'Save your university enrollment confirmation on your phone',
              'Plan your route from the airport to your accommodation',
              'Research a local SIM card plan',
              'Activate your travel and health insurance and keep the card or policy with you',
              'Check the rules for any medication you carry (some are restricted in some countries) and bring a doctor’s letter',
              'Bring a power adapter for your destination’s socket type',
              'Save emergency contacts: your embassy or consulate, the university’s emergency line and your family',
            ].map((item, i) => (
              <li key={i} className="flex gap-2 text-sm text-[#A9B8CC]">
                <span className="text-[#7DD3FC] mt-0.5 shrink-0">☐</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ),
      },
      {
        icon: '📋',
        title: 'Your first week after arriving — in order',
        body: (
          <ol className="mt-2 space-y-2">
            {[
              'Visit the international students office in your first days. Bring your original documents.',
              'Get your student ID and university email. You will need them for many things.',
              'Open a local bank account if you need one. Ask the bank which documents it requires.',
              'Register with the local authorities if your destination requires it (some countries ask for this within days or weeks).',
              'Get a local SIM card. Banks and university systems often need a local number.',
              'Locate the nearest pharmacy, grocery store and public transport stop.',
              'Check whether your embassy or consulate offers registration for citizens abroad.',
              'Attend the university orientation for international students.',
            ].map((step, i) => (
              <li key={i} className="flex gap-3 text-sm text-[#A9B8CC]">
                <span className="w-6 h-6 rounded-full bg-[#0F2433] text-[#7DD3FC] border border-[#24516A] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        ),
        good: 'If your embassy offers registration for citizens abroad, it can help in an emergency. Check its website.',
      },
    ],
  },
];

// Official sources first, then third-party tools
const OFFICIAL_LINKS: [string, string, string][] = [
  ['HEC (Higher Education Commission)', 'https://www.hec.gov.pk', 'Current rules on attestation and on recognising foreign degrees'],
  ['HEC Degree Attestation System', 'https://www.hec.gov.pk/english/services/students/DAS', 'Online attestation of degrees and transcripts'],
  ['HEC scholarships', 'https://www.hec.gov.pk/english/scholarshipsgrants', 'Official HEC scholarship information'],
  ['IBCC attestation portal', 'https://attest.ibcc.edu.pk/', 'Attestation of school certificates'],
  ['MOFA (Ministry of Foreign Affairs)', 'https://mofa.gov.pk', 'Apostille and attestation'],
  ['Apostille member list (HCCH)', 'https://www.hcch.net/en/instruments/conventions/status-table/?cid=41', 'Check whether your destination accepts apostille'],
  ['IELTS (official)', 'https://www.ielts.org', 'About the test'],
  ['IDP Pakistan', 'https://www.idp.com/pakistan/', 'Official IELTS test booking'],
  ['British Council Pakistan', 'https://www.britishcouncil.org.pk', 'Official IELTS test booking'],
  ['DAAD — study costs in Germany', 'https://www.daad.de/en/study-and-research-in-germany/plan-your-studies/costs-of-education-and-living/', 'Official German academic exchange service'],
  ['German visa information', 'https://www.auswaertiges-amt.de/en/visa-service', 'Federal Foreign Office'],
  ['UK student visa', 'https://www.gov.uk/student-visa', 'Official UK government'],
  ['UK Graduate visa', 'https://www.gov.uk/graduate-visa', 'Working in the UK after your studies'],
  ['UCAS', 'https://www.ucas.com', 'Official UK undergraduate applications'],
  ['Canada — study permit', 'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada.html', 'Official Government of Canada'],
  ['Canada — work after graduation', 'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/eligibility.html', 'Post-graduation work permit eligibility'],
  ['Study in Romania', 'https://www.studyinromania.gov.ro', 'Official study portal'],
  ['Romania e-visa', 'https://evisa.mae.ro', 'Romanian Ministry of Foreign Affairs'],
  ['Fulbright Pakistan (USEFP)', 'https://www.usefp.org', 'Scholarships for the USA'],
  ['Erasmus+ (EU)', 'https://erasmus-plus.ec.europa.eu', 'EU programmes and scholarships'],
  ['CSC / Campus China', 'https://www.campuschina.org', 'Chinese government scholarship'],
  ['Stipendium Hungaricum', 'https://stipendiumhungaricum.hu', 'Hungarian government scholarship'],
  ['Türkiye Scholarships', 'https://www.turkiyeburslari.gov.tr', 'Turkish government scholarship'],
];

const TOOL_LINKS: [string, string, string][] = [
  ['Mastersportal', 'https://www.mastersportal.eu', 'Search tool for Master’s programs in Europe'],
  ['Free IELTS practice', 'https://www.ieltspractice.com', 'Take a baseline practice test'],
  ['Uniplaces', 'https://www.uniplaces.com', 'Student housing search'],
  ['Wise', 'https://wise.com', 'International money transfers'],
];

// ── Component ─────────────────────────────────────────────────────────────────
export default function AbroadGuidePage() {
  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  const [openPhase, setOpenPhase] = useState<number | null>(0);

  const toggle = (i: number) => setOpenPhase(openPhase === i ? null : i);

  const renderLinks = (items: [string, string, string][]) =>
    items.map(([label, href, desc], i) => (
      <a
        key={href}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`flex items-center gap-4 px-5 py-3 hover:bg-[#12233A] transition group ${i !== 0 ? 'border-t border-[#1D3350]' : ''}`}
      >
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-[#F4F8FC] group-hover:text-[#00D6A0] transition">{label}</div>
          <div className="text-xs text-[#7488A3]">{desc}</div>
        </div>
        <div className="text-xs text-[#00D6A0] font-medium shrink-0 opacity-0 group-hover:opacity-100 transition">
          Visit →
        </div>
      </a>
    ));

  return (
    <div className="ag-page min-h-screen bg-[#060D19] text-[#F4F8FC]" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
      <style>{`
        .ag-page * { scrollbar-width: thin; scrollbar-color: #2A4666 transparent; }
        .ag-page a:focus-visible, .ag-page button:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
        @media (max-width: 1023px) { html[data-sidebar="on"] .ag-page { padding-top: 56px !important; } }
      `}</style>

      {/* ── Header ── */}
      <div className="bg-[#091321] border-b border-[#1D3350] px-6 py-10 text-center">
        <span className="inline-flex items-center gap-1.5 bg-[#0F2D2A] border border-[#1F7F68] text-[#00D6A0] text-[11px] font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-3">
          General Roadmap
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">How to Study Abroad from Pakistan</h1>
        <p className="text-[#A9B8CC] text-sm max-w-xl mx-auto">
          A step-by-step overview for students who are new to applying abroad, from first research to arriving at your
          university. Requirements vary by country, university, degree and program.
        </p>
      </div>

      {/* ── Important notice ── */}
      <div className="bg-[#2B2410] border-b border-[#FBBF24]/30 px-6 py-4">
        <div className="max-w-[1100px] mx-auto flex flex-col sm:flex-row items-start gap-3">
          <span className="text-[#FBBF24] text-xl shrink-0">⚠️</span>
          <div>
            <p className="text-sm font-bold text-[#FBBF24]">General information only</p>
            <p className="text-xs text-[#E6D9A8] mt-0.5 leading-5">
              This guide is not official admission, scholarship, immigration or legal advice. Requirements, fees and
              deadlines differ by country, university, degree and program, and they change over time. Confirm
              everything with the university and the official government, embassy or immigration websites before you
              apply or pay anything. Last reviewed: {LAST_REVIEWED}. See the{' '}
              <a href="#official-sources" className="font-bold underline">official sources</a> below.
            </p>
          </div>
        </div>
      </div>

      {/* ── Good first steps ── */}
      <div className="bg-[#0F2D2A] border-b border-[#1F7F68] px-6 py-4">
        <div className="max-w-[1100px] mx-auto flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <span className="text-[#00D6A0] text-xl shrink-0">🧭</span>
          <div>
            <p className="text-sm font-bold text-[#F4F8FC]">Good first steps</p>
            <p className="text-xs text-[#7FE9CF] mt-0.5 leading-5">
              (1) Make a shortlist and read each program’s official admission requirements, including its English-language
              and document rules. (2) Note the application and scholarship deadlines. (3) If a test or attestation is
              required, start early, because appointments and processing can take time.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* ── Timeline ── */}
        <div>
          <p className="text-[11px] font-bold text-[#7488A3] uppercase tracking-widest mb-3">A typical planning timeline (yours may differ)</p>
          <div className="grid grid-cols-3 sm:grid-cols-6 rounded-2xl overflow-hidden border border-[#1D3350]">
            {PHASES.map((phase) => (
              <button
                key={phase.number}
                onClick={() => {
                  setOpenPhase(Number(phase.number) - 1);
                  setTimeout(() => {
                    document.getElementById(`phase-${phase.number}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 50);
                }}
                style={{ background: phase.bg, borderBottom: `3px solid ${phase.color}` }}
                className="px-2 py-3 text-center border-r border-white/20 last:border-r-0 hover:opacity-90 transition"
              >
                <div className="text-[10px] text-white/60 font-medium mb-1">{phase.subtitle.split(' ·')[0]}</div>
                <div className="text-xs font-bold text-white leading-tight">{phase.title}</div>
              </button>
            ))}
          </div>
        </div>

        {/* ── Phases ── */}
        <div className="space-y-3">
          {PHASES.map((phase, i) => (
            <div
              key={phase.number}
              id={`phase-${phase.number}`}
              className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] overflow-hidden"
            >
              {/* Phase header */}
              <button
                onClick={() => toggle(i)}
                className="w-full flex items-center gap-4 px-5 py-4 hover:bg-[#12233A] transition text-left"
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xl font-bold shrink-0"
                  style={{ background: phase.bg, color: phase.color }}
                >
                  {phase.number}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[#F4F8FC] text-base">{phase.title}</div>
                  <div className="text-xs text-[#7488A3] mt-0.5">{phase.subtitle}</div>
                </div>
                <span
                  className="text-[#7488A3] text-xl shrink-0 transition-transform duration-200"
                  style={{ transform: openPhase === i ? 'rotate(180deg)' : 'rotate(0deg)' }}
                >
                  ›
                </span>
              </button>

              {/* Phase body */}
              {openPhase === i && (
                <div className="px-5 pb-6 space-y-6 border-t border-[#1D3350]">
                  {phase.steps.map((step, si) => (
                    <div key={si} className="pt-5">
                      <div className="flex items-start gap-3 mb-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
                          style={{ background: phase.bg }}
                        >
                          {step.icon}
                        </div>
                        <h3 className="font-bold text-[#F4F8FC] text-sm pt-1.5">{step.title}</h3>
                      </div>

                      <div className="ml-12">
                        {step.body}

                        {step.warn && (
                          <div className="mt-3 flex items-start gap-2 bg-[#2A1219] border border-[#5B2230] rounded-xl px-3 py-2.5">
                            <span className="text-[#FB7185] shrink-0 text-sm mt-0.5">⚠️</span>
                            <p className="text-xs text-[#FDA4AF] leading-5">{step.warn}</p>
                          </div>
                        )}
                        {step.info && (
                          <div className="mt-3 flex items-start gap-2 bg-[#0F2433] border border-[#24516A] rounded-xl px-3 py-2.5">
                            <span className="text-[#7DD3FC] shrink-0 text-sm mt-0.5">ℹ️</span>
                            <p className="text-xs text-[#7DD3FC] leading-5">{step.info}</p>
                          </div>
                        )}
                        {step.good && (
                          <div className="mt-3 flex items-start gap-2 bg-[#0F2D2A] border border-[#1F7F68] rounded-xl px-3 py-2.5">
                            <span className="text-[#00D6A0] shrink-0 text-sm mt-0.5">✅</span>
                            <p className="text-xs text-[#7FE9CF] leading-5">{step.good}</p>
                          </div>
                        )}
                      </div>

                      {si < phase.steps.length - 1 && (
                        <div className="ml-12 mt-5 border-b border-[#1D3350]" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* ── Official sources ── */}
        <div id="official-sources" className="scroll-mt-6">
          <p className="text-[11px] font-bold text-[#7488A3] uppercase tracking-widest mb-3">Official sources — check these first</p>
          <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] overflow-hidden">
            {renderLinks(OFFICIAL_LINKS)}
          </div>
        </div>

        {/* ── Third-party tools ── */}
        <div>
          <p className="text-[11px] font-bold text-[#7488A3] uppercase tracking-widest mb-1">Other useful tools</p>
          <p className="text-xs text-[#7488A3] mb-3">Third-party websites. UniQuest AI does not control or endorse them.</p>
          <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] overflow-hidden">
            {renderLinks(TOOL_LINKS)}
          </div>
        </div>

        {/* ── Closing banner ── */}
        <div className="bg-gradient-to-r from-[#0E6B55] to-[#0B4A44] border border-[#1A8F73] rounded-2xl p-6 text-center">
          <p className="text-white font-bold text-lg mb-1">Your journey starts with one step.</p>
          <p className="text-white/70 text-sm">Read the official admission requirements for each program on your shortlist.</p>
          <p className="text-white/50 text-xs mt-2">
            Everything else in this guide follows from what those requirements say. This guide is general information
            only, so always confirm with the university and official authorities.
          </p>
        </div>

      </div>
    </div>
  );
}
