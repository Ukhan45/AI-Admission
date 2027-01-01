export type Post = { slug: string; title: string; description: string; date: string; sections: { heading: string; paragraphs: string[] }[] };

// To publish an article, add an object here. The list, page and sitemap update by themselves.
export const POSTS: Post[] = [
  {
    slug: 'how-to-write-a-strong-statement-of-purpose',
    title: 'How to Write a Strong Statement of Purpose',
    description: 'A practical structure, a before-and-after example and common SOP mistakes.',
    date: '28 December 2026',
    sections: [
      { heading: 'What the reader wants to know', paragraphs: [
        'An admissions reader is trying to answer three questions: can you handle this programme, why do you want this one, and what will you do with it. Every paragraph should help answer one of them.',
        'Before you write, read the programme page and note the required length and any set questions. Those instructions override any general advice, including this article.',
      ] },
      { heading: 'A structure that works', paragraphs: [
        'Open with the specific problem or experience that led you to the subject. Skip quotations and childhood dreams.',
        'Next, show your preparation: two or three courses, projects or jobs. For each, say what you did, what was difficult and what you learned.',
        'Then explain the fit. Name modules, labs or supervisors and connect each to something in your background. If the sentence would be true of any university, rewrite it.',
        'Finish with a realistic goal for the first few years after graduation and how the degree helps you reach it.',
      ] },
      { heading: 'Before and after', paragraphs: [
        'Weak (invented example): “I am passionate about computer science and your prestigious university is the best place for me.”',
        'Stronger (invented example): “My final-year project, an Urdu spam filter, failed on messages written in Roman Urdu. I want to study language processing for under-resourced languages, which is why your NLP module interests me.” The second version gives evidence and a reason.',
      ] },
      { heading: 'Common mistakes', paragraphs: [
        'Repeating your CV line by line, praising the university instead of explaining fit, hiding a weak grade behind long excuses, and sending the same letter everywhere with only the name changed.',
        'If you use an AI tool for a draft, rewrite it with your own facts and voice, check every claim, and follow the university’s rules on AI assistance.',
      ] },
    ],
  },
  {
    slug: 'how-to-shortlist-universities-abroad',
    title: 'How to Shortlist Universities Abroad',
    description: 'Turn a long list of universities into a realistic shortlist you can actually apply to.',
    date: '1 January 2027',
    sections: [
      { heading: 'Start with the programme, not the ranking', paragraphs: [
        'A famous university may not teach what you want. Write down your subject, degree level and the topics you want to study, then compare course modules against that list.',
        'Rankings measure whole institutions or broad subjects. They do not tell you whether you meet the entry rules or can afford to attend.',
      ] },
      { heading: 'Check the rules that can exclude you', paragraphs: [
        'On the official programme page, check the required degree background, minimum grades, English test and score, any entrance test, and the deadline for international applicants. Scholarship deadlines can be earlier than admission deadlines.',
        'If a requirement is unclear, email the admissions office and keep the reply.',
      ] },
      { heading: 'Work out the full cost', paragraphs: [
        'Add tuition, application fees, living costs, health insurance, visa fees and travel. Note which scholarships you are eligible for, but do not build your plan on one you have not yet won.',
      ] },
      { heading: 'Keep a balanced list', paragraphs: [
        'Record each programme in a simple table with requirements, cost, deadline and source link. Include some ambitious choices, some where your profile clearly meets the requirements and at least one safer option. Meeting the minimum never guarantees admission.',
      ] },
    ],
  },
  {
    slug: 'how-to-request-a-recommendation-letter',
    title: 'How to Request a Recommendation Letter',
    description: 'Whom to ask, when to ask and what to send your referee.',
    date: '1 January 2027',
    sections: [
      { heading: 'Choose someone who knows your work', paragraphs: [
        'A teacher who supervised your project or a manager who saw your work can give examples. A senior title means little if the person barely remembers you. Check whether the programme asks for academic referees, professional referees or both.',
      ] },
      { heading: 'Ask early and politely', paragraphs: [
        'Ask at least four to six weeks before the deadline where you can. Ask whether they feel able to write a supportive letter, which gives them room to say no.',
      ] },
      { heading: 'Make it easy for them', paragraphs: [
        'Send your CV, transcript, draft statement of purpose, programme list, deadlines and submission instructions in one email. Remind them of two or three things you did in their course or team.',
      ] },
      { heading: 'Keep it genuine', paragraphs: [
        'The referee must write or fully review and approve the letter and submit it the way the university asks. Never sign or send a letter in someone else’s name. Send one courteous reminder before the deadline and thank them afterwards.',
      ] },
    ],
  },
  {
    slug: 'preparing-application-documents-from-pakistan',
    title: 'Preparing Your Application Documents from Pakistan',
    description: 'A practical order for collecting, checking and verifying documents before you apply.',
    date: '1 January 2027',
    sections: [
      { heading: 'Make a checklist for each programme', paragraphs: [
        'Common items include school and university certificates, transcripts, passport, CV, statement of purpose, recommendation letters and an English test result. Each university sets its own list, so use the official page.',
      ] },
      { heading: 'Check that details match', paragraphs: [
        'Compare the spelling of your name, your father’s name and your date of birth across your passport, CNIC and certificates. Correcting a mismatch can take time, so start early.',
      ] },
      { heading: 'Find out what needs attestation', paragraphs: [
        'IBCC handles school certificates, HEC handles degrees and transcripts, and MOFA handles apostille and attestation. What you need depends on the destination and the purpose, so confirm with the university and the embassy before paying any fee. Check current steps on the official websites.',
      ] },
      { heading: 'Keep clean copies', paragraphs: [
        'Scan every page clearly, name files consistently and follow the upload limits. Keep originals safe, and do not share identity documents with agents or websites you have not checked.',
      ] },
    ],
  },
];