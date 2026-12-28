import Link from 'next/link';
import LegalHeaderAction from '@/components/LegalHeaderAction';

export default function PrivacyPolicy() {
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
          <h1 className="mt-3 text-4xl font-bold text-[#F4F8FC]">Privacy Policy</h1>
          <p className="mt-3 text-[#A9B8CC] text-sm">Last updated: December 2026 · UniQuest AI is currently in beta</p>
        </div>

        <div className="space-y-10 text-[#A9B8CC] text-sm leading-7">

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">1. Introduction and beta notice</h2>
            <p className="text-[#A9B8CC]">Welcome to UniQuest AI (“we”, “our” or “us”), a product developed and operated by Ariesian Tech. This Privacy Policy explains what information we collect, why we collect it, how long we keep it, who it is shared with, and the choices you have.</p>
            <div className="mt-3 rounded-2xl border border-[#FBBF24]/30 bg-[#2B2410] p-4 text-[#E6D9A8]">
              <p className="font-semibold">UniQuest AI is currently in beta.</p>
              <p className="mt-1">Features and this policy may change while we test with students. Try the tools on your own application and tell us what would make them more useful.</p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">2. What we collect, why, and how long we keep it</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="border border-[#1D3350] bg-[#0F2D2A] px-3 py-2 text-left font-semibold text-[#F4F8FC] align-top">What</th>
                    <th className="border border-[#1D3350] bg-[#0F2D2A] px-3 py-2 text-left font-semibold text-[#F4F8FC] align-top">Details</th>
                    <th className="border border-[#1D3350] bg-[#0F2D2A] px-3 py-2 text-left font-semibold text-[#F4F8FC] align-top">Why we collect it</th>
                    <th className="border border-[#1D3350] bg-[#0F2D2A] px-3 py-2 text-left font-semibold text-[#F4F8FC] align-top">How long we keep it</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-[#1D3350] px-3 py-2 align-top"><strong className="text-[#F4F8FC]">Account details</strong></td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">Your name, email address and role. When you sign up, your password is sent over an encrypted connection to our server, which passes it to Firebase Authentication to create your account. We do not store or log it.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">To create and secure your account.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">Until you delete your account.</td>
                  </tr>
                  <tr>
                    <td className="border border-[#1D3350] px-3 py-2 align-top"><strong className="text-[#F4F8FC]">Login verification code</strong></td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">Your email address and a 6-digit code (we keep only a one-way hash of the code, plus a count of wrong attempts). To prevent abuse we also keep short-lived request counters tied to a one-way hash of your email address or IP address.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">To confirm your email when you sign up.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">The code expires after 5 minutes. It is deleted when it is used, after too many wrong attempts, or when an expired code is checked. An unused code may remain until a new one replaces it. Abuse-prevention counters are kept only for as long as needed to enforce the limits.</td>
                  </tr>
                  <tr>
                    <td className="border border-[#1D3350] px-3 py-2 align-top"><strong className="text-[#F4F8FC]">Saved academic profile</strong></td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">Education, scores, work experience, goals, preferences and visa details that you enter in the tools or on your Profile page.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">To fill in the tools for you so that you do not retype the same details.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">Until you edit or delete it, or delete your account.</td>
                  </tr>
                  <tr>
                    <td className="border border-[#1D3350] px-3 py-2 align-top"><strong className="text-[#F4F8FC]">Generated documents and history</strong></td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">SOPs, CVs and letters you generate, plus the details used for them, such as the target university and program.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">To show your document history.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">Until you delete them, or delete your account.</td>
                  </tr>
                  <tr>
                    <td className="border border-[#1D3350] px-3 py-2 align-top"><strong className="text-[#F4F8FC]">Usage counters</strong></td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">Simple counts such as the number of SOPs generated, analyses run, chat messages and university searches.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">To show your dashboard and to keep the service running fairly.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">Until you delete your account.</td>
                  </tr>
                  <tr>
                    <td className="border border-[#1D3350] px-3 py-2 align-top"><strong className="text-[#F4F8FC]">Feedback</strong></td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">The rating, message and display name you choose to submit, and whether you allow us to publish it.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">To improve UniQuest AI. It is shown publicly only if you give permission and we approve it.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">Until you delete it, or delete your account.</td>
                  </tr>
                  <tr>
                    <td className="border border-[#1D3350] px-3 py-2 align-top"><strong className="text-[#F4F8FC]">Technical data</strong></td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">IP address, browser, device and pages visited.</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">To keep the service running, find errors and understand how the site is used (through our hosting provider and Google Analytics).</td>
                    <td className="border border-[#1D3350] px-3 py-2 align-top">According to the retention settings of those providers.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[#A9B8CC]">We do not run automatic deletion timers on your saved profile or history. They stay until you delete them or delete your account (see section 7).</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">3. Documents you check with the Document Checker</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Your PDF files are opened in your own browser. <strong className="text-[#F4F8FC]">UniQuest AI does not save your uploaded PDFs or their page images.</strong></li>
              <li>To check a document, we send the text and up to three page images from each PDF, through our server, to our AI provider (Groq). The AI reports what it can see, such as names and stamps, and the result is shown to you. The result is not saved in your account.</li>
              <li>Our server does not intentionally write your document contents to its logs. Technical logs may record that an error happened.</li>
              <li>Documents can contain sensitive details, such as CNIC and passport numbers. Their text and page images are sent to our AI provider to run the check, and we do not save your uploaded PDFs.</li>
              <li>The PDF reader is loaded from a content delivery network (jsDelivr), so that provider can see that your browser requested it.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">4. AI processing and third-party services</h2>
            <p className="text-[#A9B8CC] mb-3">What you type into the AI tools is sent to our AI provider so that it can produce a result. This includes the details you enter in the SOP and letter tools, the Profile Analyzer, the University Finder and the Scholarship Finder, your AI Chat messages, and the Document Checker content described above. We do not send your password.</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong className="text-[#F4F8FC]">Groq</strong>: AI language and vision models that generate letters, analyses and answers. Groq processes this data under its own terms and privacy policy, and we do not control how long it keeps it. Please read its policy on groq.com.</li>
              <li><strong className="text-[#F4F8FC]">Firebase (Google Cloud)</strong>: sign-in and our database.</li>
              <li><strong className="text-[#F4F8FC]">Vercel</strong>: website hosting and deployment.</li>
              <li><strong className="text-[#F4F8FC]">Google Analytics</strong>: statistics about how the site is used (see section 6).</li>
              <li><strong className="text-[#F4F8FC]">Google Fonts and jsDelivr</strong>: fonts and a PDF reader library loaded by your browser.</li>
              <li><strong className="text-[#F4F8FC]">An email delivery service</strong>: to send your verification codes.</li>
            </ul>
            <p className="mt-3">Each provider has its own privacy policy. We do not sell, trade or rent your personal information. We share it only with these providers so they can operate the service, with your consent, when the law requires it, or to protect the safety and rights of users and the service.</p>
            <p className="mt-3">AI-generated results can be wrong or out of date. Please read our <Link href="/terms#ai-disclaimer" className="text-[#00D6A0] underline">AI disclaimer</Link>.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">5. Who can see your data, and how we protect it</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Your saved profile, document history and account record are protected by database security rules so that only you, when signed in, can read them. Other users cannot see them.</li>
              <li>Feedback can be seen by the public only if you gave permission to publish it and our team approved it.</li>
              <li>Data is sent over encrypted connections (HTTPS). Passwords are managed by Firebase Authentication and are never stored in plain text.</li>
              <li>A small number of Ariesian Tech team members with access to our Firebase project can technically reach stored data. We use that access only to run, secure and support the service.</li>
              <li>No online service is completely secure, so we cannot guarantee absolute security.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">6. Cookies, browser storage and analytics</h2>
            <p>We use cookies and browser storage to keep you signed in and to remember settings, for example that you have finished the product tour. We also use Google Analytics to understand how the site is used. It uses cookies or similar identifiers and receives usage data such as the pages you view and your device and browser type. You can block these cookies in your browser settings or with a privacy extension, although blocking sign-in cookies may stop you from signing in.</p>
            <p className="mt-3"><strong>Advertising cookies.</strong> We may show ads through Google AdSense. When we do, Google and other third-party vendors may use cookies to serve ads based on your earlier visits to this and other websites. See <a className="text-[#00D6A0]" href="https://policies.google.com/technologies/partner-sites">how Google uses data from partner sites</a>.</p>
            <p className="mt-3"><strong>Opting out of personalised ads.</strong> You can turn off personalised ads in <a className="text-[#00D6A0]" href="https://adssettings.google.com">Google Ads Settings</a>, or opt out of some third-party vendors’ cookies at <a className="text-[#00D6A0]" href="https://www.aboutads.info">aboutads.info</a>. You may still see ads that are not personalised.</p>
            <p className="mt-3"><strong>Managing cookie preferences.</strong> Where we show you a consent message, you can accept, refuse or choose options there, and change your choice later through the privacy settings link it provides. You can also block or delete cookies in your browser settings. Blocking some cookies may stop parts of the site, such as sign-in, from working.</p>
            <p className="mt-3"><strong>Regional consent.</strong> We will follow the consent requirements that apply where you are, including in the European Economic Area, the United Kingdom and Switzerland. Where consent is required for advertising cookies, we will ask for it before using them.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">7. Your choices: download and delete your data</h2>
            <p className="mb-3">When you are signed in, open <Link href="/profile#privacy-data" className="text-[#00D6A0] underline">Profile, Privacy &amp; your data</Link> to:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>download a copy of your data;</li>
              <li>delete your saved academic profile;</li>
              <li>delete your document history, or delete a single document from <Link href="/sop-history" className="text-[#00D6A0] underline">Document History</Link>;</li>
              <li>delete your feedback; and</li>
              <li>delete your account, which removes your login, account record, saved profile, document history and feedback.</li>
            </ul>
            <p className="mt-3">Copies held by our providers in backups or technical logs may remain for a limited period that those providers control. You can also write to us to exercise these rights (section 11).</p>
            <h3 className="text-base font-semibold text-[#F4F8FC] mb-2">Your rights</h3>
            <p>Depending on where you live, you may have the right to access, correct, delete, receive a portable copy of, or object to the processing of your personal data. Contact us to use any of these rights.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">8. How we use your information</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>To provide, operate and improve the AI-powered admission tools</li>
              <li>To personalize your experience and pre-fill your forms</li>
              <li>To send account-related messages, such as login verification codes</li>
              <li>To respond to your questions and provide support</li>
              <li>To monitor performance, fix errors and understand usage</li>
              <li>To comply with legal obligations and enforce our terms</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">9. Children’s privacy</h2>
            <p>Our platform is not directed to children under the age of 13. We do not knowingly collect personal information from children under 13. If you believe we have collected such information, please contact us immediately.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">10. Changes to this policy</h2>
            <p>We may update this Privacy Policy from time to time, especially while UniQuest AI is in beta. We will post the new policy on this page with an updated date. If we make a significant change, we will make a reasonable effort to tell you.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#F4F8FC] mb-3">11. Contact Us</h2>
            <p className="text-[#A9B8CC]">If you have questions, concerns, or requests regarding this Privacy Policy, please contact us:</p>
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