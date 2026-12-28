import type { Metadata } from 'next';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';

export const metadata: Metadata = { title: 'About Us | UniQuest AI', description: 'Who builds and operates UniQuest AI.' };

export default function AboutPage() {
  return (
    <PublicShell label="About" title="About UniQuest AI">
      <p>UniQuest AI helps students, mainly from Pakistan, prepare university applications abroad. It is developed and operated by Ariesian Tech Pvt Ltd, an SECP-registered software company based in Islamabad.</p>
      <h2>What you can do here</h2>
      <p>Draft statements of purpose and recommendation letters, analyse your academic profile, check your documents, search for universities and scholarships, and ask an AI assistant about the application process.</p>
      <h2>What we are not</h2>
      <p>UniQuest AI is in beta. It is not a university, an admissions office or an immigration adviser, and it cannot promise admission, a scholarship or a visa. AI answers can be wrong, so confirm fees, deadlines and requirements on official websites.</p>
      <h2>Talk to us</h2>
      <p>Questions or corrections are welcome on our <Link href="/contact">contact page</Link>.</p>
    </PublicShell>
  );
}
