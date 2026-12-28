import Link from 'next/link';
import LegalHeaderAction from '@/components/LegalHeaderAction';

// Same header, colours and footer as the Contact page.
export default function PublicShell({ label, title, children }: { label: string; title: string; children: React.ReactNode }) {
  return (
    <div className="legal-page min-h-screen bg-[#060D19] text-[#F4F8FC]" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap" precedence="default" />
      <style>{`@media (max-width: 1023px) { html[data-sidebar="on"] .legal-page { padding-top: 56px; } }`}</style>
      <nav className="border-b border-[#1D3350] bg-[#091321]/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="font-bold">UniQuest AI</Link>
          <LegalHeaderAction />
        </div>
      </nav>
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-sm uppercase tracking-widest text-[#00D6A0]">{label}</p>
        <h1 className="mt-3 mb-8 text-4xl font-bold">{title}</h1>
        <div className="space-y-4 leading-relaxed text-[#A9B8CC] [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-[#F4F8FC] [&_a]:text-[#00D6A0]">{children}</div>
      </div>
      <footer className="border-t border-[#1D3350] bg-[#091321] px-4 py-8">
        <div className="flex flex-wrap justify-center gap-6 text-sm text-[#A9B8CC]">
          <Link href="/about">About</Link><Link href="/blog">Blog</Link><Link href="/abroad-guide">Study Guide</Link>
          <Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms</Link><Link href="/contact">Contact</Link>
        </div>
      </footer>
    </div>
  );
}
