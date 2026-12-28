import type { Metadata } from 'next';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';

export const metadata: Metadata = { title: 'About Us | UniQuest AI', description: 'Who builds and operates UniQuest AI.' };

export default function AboutPage() {
  return (
    <PublicShell label="About" title="About UniQuest AI">
      <p>UniQuest AI helps students, mainly from Pakistan, understand and prepare their applications to universities abroad.</p>
      <h2>Why Ariesian Tech developed UniQuest AI</h2>
      <p>UniQuest AI started with our founder’s own study abroad application. Understanding the process was difficult: where to begin, which documents needed verification and from where, and which universities his profile was eligible for and which it was not.</p>
      <p>He also noticed that many other students were facing the same confusion. So he built this platform to make the journey easier.</p>
      <h2>The challenges students face</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li><strong>Not knowing where to start:</strong> the steps and their order are often unclear.</li>
        <li><strong>Scattered information:</strong> requirements sit across university, government and scholarship websites.</li>
        <li><strong>Choosing universities:</strong> it is hard to tell which programmes match your grades, tests and budget.</li>
        <li><strong>Document verification:</strong> students may not know what to verify, where to do it or how early to begin.</li>
        <li><strong>Writing applications:</strong> a statement of purpose or recommendation letter can be difficult to prepare.</li>
      </ul>
      <h2>Our mission</h2>
      <p>To make studying abroad easier to understand, so that students can plan with confidence.</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Show students where to start and what comes next.</li>
        <li>Help them find universities and scholarships that may suit their profile.</li>
        <li>Help them prepare stronger, honest application documents.</li>
      </ul>
      <h2>Our long-term vision</h2>
      <p>We want UniQuest AI to become a trusted starting point for students planning to study abroad, where they can understand the whole journey, from the first question to a ready application, whatever their background or city.</p>
      <h2>How we make preparation easier</h2>
      <p>You can keep your profile, research and drafts in one place instead of starting again at each step.</p>
      <ul className="list-disc space-y-2 pl-5">
        <li><strong>Learn the process:</strong> the <Link href="/abroad-guide">Study Abroad Guide</Link> and AI Assistant answer early questions.</li>
        <li><strong>Assess your profile:</strong> the Profile Analyzer highlights strengths and gaps.</li>
        <li><strong>Shortlist:</strong> search universities and scholarships.</li>
        <li><strong>Write:</strong> draft statements of purpose and recommendation letters, then edit them in your own words. A recommender must review and approve any letter.</li>
        <li><strong>Check:</strong> the Document Checker helps you spot problems before you apply. It does not officially verify or attest documents.</li>
      </ul>
      <h2>Who is behind it</h2>
      <p>UniQuest AI is developed and operated by Ariesian Tech Pvt Ltd, an SECP-registered software company based in Islamabad, led by its founder and CEO, Usama. The company builds web platforms, AI products and automation tools.</p>
      <h2>What we are not</h2>
      <p>UniQuest AI is in beta. It is not a university, an admissions office or an immigration adviser, and it cannot promise admission, a scholarship or a visa. AI answers can be wrong, so confirm eligibility, verification steps, fees and deadlines on official websites.</p>
      <h2>Talk to us</h2>
      <p>Questions or corrections are welcome on our <Link href="/contact">contact page</Link>.</p>
    </PublicShell>
  );
}