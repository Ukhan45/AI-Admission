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
];
