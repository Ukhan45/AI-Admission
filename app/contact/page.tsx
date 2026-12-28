import Link from 'next/link';
import LegalHeaderAction from '@/components/LegalHeaderAction';
import ContactForm from '@/components/ContactForm';

export default function ContactPage() {
  return (
    <div className="legal-page min-h-screen bg-[#060D19] text-[#F4F8FC]" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
      {/* Page fonts (React hoists this into <head>) */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap"
        precedence="default"
      />
      <style>{`@media (max-width: 1023px) { html[data-sidebar="on"] .legal-page { padding-top: 56px; } }`}</style>
      {/* Navbar */}
      <nav className="border-b border-[#1D3350] bg-[#091321]/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-[#00D6A0] flex items-center justify-center font-bold text-base text-[#03150F]">AI</div>
            <span className="font-bold text-base text-[#F4F8FC]">UniQuest AI</span>
          </Link>
          <LegalHeaderAction />
        </div>
      </nav>

      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mb-10 text-center">
          <p className="text-sm text-[#00D6A0] uppercase tracking-widest">Get In Touch</p>
          <h1 className="mt-3 text-4xl font-bold text-[#F4F8FC]">Contact Us</h1>
          <p className="mt-3 text-[#A9B8CC] max-w-xl mx-auto">
            Have a question, feedback, or need support? We'd love to hear from you. Reach out and we'll get back to you as soon as possible.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 mb-10">
          {/* Email */}
          <div className="rounded-2xl border border-[#1D3350] bg-[#0E1A2B] p-6 sm:p-8">
            <div className="text-3xl mb-4">✉️</div>
            <h3 className="text-lg font-semibold mb-2 text-[#F4F8FC]">Email Us</h3>
            <p className="text-[#A9B8CC] text-sm mb-4">For all inquiries, support requests, and feedback.</p>
            <a
              href="mailto:ariesiantech.officiall@gmail.com"
              className="text-[#00D6A0] hover:text-[#34E0B1] text-sm font-medium transition break-all"
            >
              ariesiantech.officiall@gmail.com
            </a>
          </div>

          {/* Response time */}
          <div className="rounded-2xl border border-[#1D3350] bg-[#0E1A2B] p-6 sm:p-8">
            <div className="text-3xl mb-4">⏱️</div>
            <h3 className="text-lg font-semibold mb-2 text-[#F4F8FC]">Response Time</h3>
            <p className="text-[#A9B8CC] text-sm mb-4">We typically respond within 24–48 hours on business days.</p>
            <p className="text-sm text-[#A9B8CC]">Monday – Friday · 9 AM – 6 PM PKT</p>
          </div>
        </div>

        <ContactForm />

        {/* Topics */}
        <div className="rounded-2xl border border-[#1D3350] bg-[#0E1A2B] p-6 sm:p-8 mb-10">
          <h2 className="text-xl font-semibold mb-5 text-[#F4F8FC]">What Can We Help With?</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: '🔑', title: 'Account Issues', desc: 'Login problems, password reset, account deletion' },
              { icon: '🤖', title: 'AI Tool Support', desc: 'SOP generation issues, profile analyzer, chatbot problems' },
              { icon: '💡', title: 'Feature Requests', desc: 'Suggest new features or improvements to the platform' },
              { icon: '🐛', title: 'Bug Reports', desc: 'Report technical issues or unexpected behavior' },
              { icon: '🤝', title: 'Partnerships', desc: 'Business inquiries, collaborations, and partnerships' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3 p-4 rounded-2xl border border-[#1D3350] bg-[#12233A]">
                <span className="text-xl shrink-0">{item.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-[#F4F8FC]">{item.title}</p>
                  <p className="text-xs text-[#A9B8CC] mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center rounded-2xl border border-[#1D3350] bg-[#0E1A2B] p-8 sm:p-10">
          <h2 className="text-2xl font-bold mb-3 text-[#F4F8FC]">Ready to Get Started?</h2>
          <p className="text-[#A9B8CC] text-sm mb-6">Join students using UniQuest AI to prepare stronger university applications.</p>
          <Link
            href="/signup"
            className="inline-flex rounded-full bg-[#00D6A0] px-8 py-3.5 text-sm font-bold text-[#03150F] hover:brightness-110 transition"
          >
            Start Free Today →
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#1D3350] bg-[#091321]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 text-center sm:px-6 md:flex-row md:text-left">
          <p className="text-sm text-[#A9B8CC]">© 2026 Ariesian Tech. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-6 text-sm text-[#A9B8CC]">
            <Link href="/privacy" className="hover:text-[#00D6A0] transition">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#00D6A0] transition">Terms & Conditions</Link>
            <Link href="/contact" className="hover:text-[#00D6A0] transition">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}