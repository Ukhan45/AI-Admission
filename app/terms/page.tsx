import Link from 'next/link';
import LegalHeaderAction from '@/components/LegalHeaderAction';

export default function TermsAndConditions() {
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
        <div className="mb-10">
          <p className="text-sm text-[#00D6A0] uppercase tracking-widest">Legal</p>
          <h1 className="mt-3 text-4xl font-bold text-[#F4F8FC]">Terms & Conditions</h1>
          <p className="mt-3 text-[#A9B8CC] text-sm">Last updated: December 2026 · UniQuest AI is currently in beta</p>
        </div>

        <div className="space-y-10 text-[#A9B8CC] text-sm leading-7">

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">1. Acceptance of Terms</h2>
            <p className="text-[#A9B8CC]">By accessing or using UniQuest AI (&quot;the Platform&quot;), operated by Ariesian Tech, you agree to be bound by these Terms and Conditions (&quot;Terms&quot;). If you do not agree to these Terms, please do not use the Platform. These Terms apply to all visitors, users, and others who access or use the Platform.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">2. Description of Service</h2>
            <p className="text-[#A9B8CC] mb-3">UniQuest AI is an AI-powered university admission assistance platform that provides the following services:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>AI-generated Statements of Purpose (SOPs) based on user-provided information</li>
              <li>Academic profile analysis and admission scoring</li>
              <li>University discovery and recommendation based on user preferences</li>
              <li>AI chat assistant for admission-related queries</li>
              <li>A Document Checker that reads the files you choose and explains which verification steps may apply. It does not verify documents officially</li>
              <li>Centralized dashboard to track admission progress</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">3. User Accounts</h2>
            <p className="text-[#A9B8CC] mb-3">To access certain features of the Platform, you must create an account. You agree to:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Provide accurate, current, and complete information during registration</li>
              <li>Maintain and promptly update your account information</li>
              <li>Maintain the security of your password and accept responsibility for all activity under your account</li>
              <li>Notify us immediately of any unauthorized access to your account</li>
              <li>Not share your account credentials with any third party</li>
            </ul>
            <p className="mt-3">We reserve the right to suspend or terminate accounts that violate these Terms.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">4. Free Access During Beta</h2>
            <p className="text-[#A9B8CC]">During the beta, the student features are free to use and no subscription or payment method is required. Fair daily limits apply to the AI features; you can see your usage and limits on your Profile page. We may change these limits during the beta. We may introduce paid plans in the future, and we will give clear notice before we do.</p>
            <p className="mt-3"><strong>If we introduce paid plans.</strong> We will announce prices, features, limits, billing and refund terms at least 30 days before they start. You will not be charged unless you choose a paid plan and agree to its price. Some features or limits of free access may change. You may stop using the Platform or delete your account instead.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">5. Acceptable Use</h2>
            <p className="text-[#A9B8CC] mb-3">You agree not to use the Platform to:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Submit false or misleading information about your academic credentials</li>
              <li>Use AI-generated SOPs to misrepresent your abilities or qualifications to universities</li>
              <li>Attempt to reverse-engineer, hack, or interfere with the Platform&#39;s systems</li>
              <li>Scrape, crawl, or use automated tools to extract data from the Platform</li>
              <li>Use the Platform for any illegal or unauthorized purpose</li>
              <li>Violate any local, national, or international laws or regulations</li>
              <li>Transmit any viruses, malware, or harmful code</li>
            </ul>
          </section>

          <section id="ai-disclaimer" className="scroll-mt-24">
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">6. AI-Generated Content Disclaimer</h2>
            <p className="text-[#A9B8CC] mb-3">UniQuest AI provides AI-generated assistance for educational and informational purposes only. You acknowledge and agree that:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Recommendations, eligibility assessments, document checklists, university matches, scholarship suggestions and generated letters may contain errors or outdated information.</li>
              <li>They are not official admission, scholarship, immigration or legal advice.</li>
              <li>You must verify all requirements directly with the relevant university and the official authorities (for example the embassy, immigration authority, HEC, IBCC or MOFA) before you apply or make any payment.</li>
              <li>Profile scores, “fit” labels and university matches are estimates. They do not predict or guarantee an admission, scholarship or visa decision, which is made solely by the university or authority concerned.</li>
              <li>The AI can sometimes include details that you did not provide. We add checks, but we cannot catch everything. You are responsible for reviewing, personalizing and verifying every AI-generated draft before you use it.</li>
              <li>Do not submit false or invented information. Doing so can lead to the rejection or withdrawal of an application, or to a visa refusal or ban.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">7. Intellectual Property</h2>
            <p className="text-[#A9B8CC] mb-3">The Platform and its original content, features, and functionality are owned by Ariesian Tech and are protected by international copyright, trademark, and other intellectual property laws.</p>
            <p>You retain ownership of the personal information you provide. By using the Platform, you grant us a non-exclusive, worldwide, royalty-free license to use your data solely to provide and improve our services.</p>
            <p className="mt-3"><strong>AI-generated documents.</strong> As between you and Ariesian Tech, we do not claim ownership of the drafts generated for you, and you may edit and use them for your own applications, subject to these Terms and to the rules of the university or authority you apply to, including rules on AI use. Because AI can produce similar text for different users, we cannot promise that a draft is unique, original or protected by copyright. Do not sell drafts or present a recommendation letter as coming from a recommender who has not reviewed and approved it.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">8. Limitation of Liability</h2>
            <p className="text-[#A9B8CC] mb-3">To the fullest extent permitted by applicable law, Ariesian Tech shall not be liable for:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Any indirect, incidental, special, consequential, or punitive damages</li>
              <li>Loss of profits, data, goodwill, or other intangible losses</li>
              <li>Admission outcomes or decisions made by universities based on AI-generated content</li>
              <li>Any errors or inaccuracies in university information or recommendations</li>
              <li>Service interruptions or technical failures</li>
            </ul>
            <p className="mt-3">Our total liability to you for any claims arising from use of the Platform shall not exceed the amount you paid us in the 12 months preceding the claim.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">9. Disclaimer of Warranties</h2>
            <p className="text-[#A9B8CC]">The Platform is provided on an &quot;as is&quot; and &quot;as available&quot; basis without warranties of any kind, either express or implied, including but not limited to implied warranties of merchantability, fitness for a particular purpose, or non-infringement. We do not warrant that the Platform will be uninterrupted, secure, or error-free.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">10. Termination</h2>
            <p className="text-[#A9B8CC]">We reserve the right to suspend or terminate your access to the Platform at our sole discretion, without notice, for conduct that we believe violates these Terms or is harmful to other users, third parties, or the Platform. Upon termination, your right to use the Platform ceases immediately.</p>
            <p className="mt-3"><strong>Your data after termination.</strong> If you delete your account using the tools on the Platform, your login, account record, saved profile, document history and feedback are removed. If we suspend or terminate your account, that does not by itself delete your data. You can ask us by email for a copy or for deletion, and we will act on the request unless the law requires or permits us to keep some information, for example to deal with fraud or a dispute. Copies held by our service providers follow their retention settings, as explained in our <Link href="/privacy" className="text-[#00D6A0]">Privacy Policy</Link>.</p>
          </section>

          <section id="complaints" className="scroll-mt-24">
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">11. Complaints and Disputes</h2>
            <p>Email <a href="mailto:ariesiantech.officiall@gmail.com" className="text-[#00D6A0]">ariesiantech.officiall@gmail.com</a> with the subject “Complaint”. Include your name, account email, what happened, any screenshots and the outcome you want. Do not send passwords or identity documents.</p>
            <p className="mt-3">We aim to acknowledge complaints within 7 working days and to reply with a decision or an update within 30 days. If you disagree with the decision, reply asking for a review. We will try to resolve disputes in good faith first. This does not limit any right you have to go to a court or a competent authority.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">12. Governing Law</h2>
            <p className="text-[#A9B8CC]">These Terms shall be governed and construed in accordance with the laws of Pakistan, without regard to its conflict of law provisions. Any disputes arising under these Terms shall be subject to the exclusive jurisdiction of the courts located in Pakistan.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">13. Changes to Terms</h2>
            <p className="text-[#A9B8CC]">We reserve the right to modify these Terms at any time. We will provide notice of significant changes by updating the effective date at the top of this page. Your continued use of the Platform after changes are posted constitutes your acceptance of the revised Terms.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">14. Contact Us</h2>
            <p>If you have questions about these Terms, please contact us:</p>
            <div className="mt-3 rounded-2xl border border-[#1D3350] bg-[#0E1A2B] p-5">
              <p className="font-semibold text-[#F4F8FC]">Ariesian Tech</p>
              <p className="mt-1">Email: <a href="mailto:ariesiantech.officiall@gmail.com" className="text-[#00D6A0] hover:text-[#34E0B1]">ariesiantech.officiall@gmail.com</a></p>
              <p className="mt-1">Platform: UniQuest AI</p>
            </div>
          </section>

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