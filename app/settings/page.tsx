'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Compass,
  Database,
  KeyRound,
  LogOut,
  Mail,
  ScrollText,
  ShieldCheck,
  Star,
  UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { auth } from '@/lib/firebase';

/* ───────────── Small building blocks ───────────── */

function Card({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#1D3350] bg-[#0E1A2B] overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-[#1D3350]">
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#00D6A0]">{eyebrow}</p>
        <h2 className="mt-1 text-lg font-extrabold text-[#F4F8FC]" style={{ fontFamily: "'Bricolage Grotesque', 'Nunito', sans-serif" }}>
          {title}
        </h2>
      </div>
      <div className="divide-y divide-[#1D3350]">{children}</div>
    </section>
  );
}

function Row({
  icon: Icon, title, desc, children,
}: { icon: LucideIcon; title: string; desc?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0F2D2A] text-[#00D6A0]">
          <Icon size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#F4F8FC]">{title}</p>
          {desc && <p className="mt-0.5 text-xs leading-5 text-[#A9B8CC] break-words">{desc}</p>}
        </div>
      </div>
      {children && <div className="shrink-0 sm:ml-auto">{children}</div>}
    </div>
  );
}

function LinkRow({ href, icon, title, desc }: { href: string; icon: LucideIcon; title: string; desc: string }) {
  const Icon = icon;
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-5 py-4 sm:px-6 transition hover:bg-[#12233A]"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0F2D2A] text-[#00D6A0]">
        <Icon size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[#F4F8FC]">{title}</span>
        <span className="mt-0.5 block text-xs leading-5 text-[#A9B8CC]">{desc}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-[#7488A3]" />
    </Link>
  );
}

const btnSoft =
  'inline-flex items-center justify-center gap-2 rounded-full border border-[#1F7F68] bg-[#0F2D2A] px-4 py-2 text-sm font-bold text-[#00D6A0] transition hover:bg-[#12403A] disabled:opacity-50 disabled:cursor-not-allowed';
const btnDanger =
  'inline-flex items-center justify-center gap-2 rounded-full border border-[#5B2230] bg-[#12233A] px-4 py-2 text-sm font-bold text-[#FB7185] transition hover:bg-[#2A1219]';

function formatDate(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

/* ───────────── Page ───────────── */

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [ready, setReady] = useState(false);
  const [resetState, setResetState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [resetMsg, setResetMsg] = useState('');

  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setReady(true);
    });
    return () => unsub();
  }, []);

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setResetState('sending');
    setResetMsg('');
    try {
      await sendPasswordResetEmail(auth, user.email);
      setResetState('sent');
      setResetMsg(`We sent a password reset link to ${user.email}. Check your inbox and spam folder.`);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      setResetState('error');
      setResetMsg(
        code === 'auth/too-many-requests'
          ? 'Too many requests. Please wait a few minutes and try again.'
          : 'Could not send the reset email. Please try again.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    router.push('/login');
  };

  // Same behaviour as "Take a Tour" in the sidebar
  const handleRestartTour = () => {
    try { localStorage.removeItem('uniquest_tour_completed'); } catch {}
    router.push('/dashboard?tour=1');
  };

  return (
    <div
      className="settings-page min-h-screen bg-[#060D19] text-[#F4F8FC]"
      style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}
    >
      <style>{`
        .settings-page a:focus-visible, .settings-page button:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
        @media (max-width: 1023px) { .settings-page { padding-top: 56px; } }
      `}</style>

      {/* Header */}
      <header className="border-b border-[#1D3350] bg-[#091321] px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-[1100px] items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#1F7F68] bg-[#0F2D2A] px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-[#00D6A0]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]" /> Account
            </span>
            <h1
              className="mt-3 text-3xl font-extrabold text-[#F4F8FC]"
              style={{ fontFamily: "'Bricolage Grotesque', 'Nunito', sans-serif" }}
            >
              Settings
            </h1>
            <p className="mt-1 text-sm text-[#A9B8CC]">Manage your account, security and preferences.</p>
          </div>
          <Link
            href="/dashboard"
            className="shrink-0 rounded-full border border-[#1D3350] bg-[#0E1A2B] px-4 py-2 text-sm font-bold text-[#A9B8CC] transition hover:border-[#2A6B63] hover:text-[#00D6A0]"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1100px] flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
        {!ready ? (
          <p className="py-16 text-center text-sm text-[#7488A3]">Loading your settings…</p>
        ) : !user ? (
          <div className="rounded-2xl border border-[#1D3350] bg-[#0E1A2B] px-6 py-12 text-center">
            <h2 className="text-lg font-extrabold">Sign in to see your settings</h2>
            <p className="mt-2 text-sm text-[#A9B8CC]">Your account settings are only available when you are signed in.</p>
            <Link
              href="/login"
              className="mt-6 inline-flex rounded-full bg-[#00D6A0] px-6 py-2.5 text-sm font-bold text-[#03150F] transition hover:brightness-110"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <>
            {/* Account */}
            <Card eyebrow="Account" title="Your account">
              <Row icon={Mail} title="Email address" desc={user.email ?? '—'} />
              <Row icon={UserRound} title="Member since" desc={formatDate(user.metadata?.creationTime)} />
              <Row icon={UserRound} title="Last sign-in" desc={formatDate(user.metadata?.lastSignInTime)} />
              <LinkRow
                href="/profile"
                icon={UserRound}
                title="Edit profile details"
                desc="Update your academic and work profile used by every tool."
              />
            </Card>

            {/* Security */}
            <Card eyebrow="Security" title="Password & sign-in">
              <Row
                icon={KeyRound}
                title="Change password"
                desc="We will email you a secure link to set a new password."
              >
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={resetState === 'sending'}
                  className={btnSoft}
                >
                  {resetState === 'sending' ? 'Sending…' : 'Send reset email'}
                </button>
              </Row>
              {resetMsg && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex items-start gap-2 px-5 py-3 text-sm sm:px-6 ${
                    resetState === 'sent' ? 'bg-[#0F2D2A] text-[#34E0B1]' : 'bg-[#2A1219] text-[#FB7185]'
                  }`}
                >
                  {resetState === 'sent' ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <AlertCircle size={16} className="mt-0.5 shrink-0" />}
                  <span>{resetMsg}</span>
                </div>
              )}
              <Row icon={LogOut} title="Sign out" desc="Sign out of UniQuest AI on this device.">
                <button type="button" onClick={handleSignOut} className={btnDanger}>
                  Sign out
                </button>
              </Row>
            </Card>

            {/* Preferences */}
            <Card eyebrow="Preferences" title="Help & guidance">
              <Row
                icon={Compass}
                title="Product tour"
                desc="Replay the quick walkthrough of the dashboard and tools."
              >
                <button type="button" onClick={handleRestartTour} className={btnSoft}>
                  Take the tour
                </button>
              </Row>
            </Card>

            {/* Privacy */}
            <Card eyebrow="Privacy" title="Your data">
              <LinkRow
                href="/profile#privacy-data"
                icon={Database}
                title="Download or delete my data"
                desc="Download a copy of your data, or delete your profile, history, feedback or account."
              />
            </Card>

            {/* Legal & support */}
            <Card eyebrow="About" title="Legal & support">
              <LinkRow href="/terms" icon={ScrollText} title="Terms & Conditions" desc="The rules for using UniQuest AI." />
              <LinkRow href="/privacy" icon={ShieldCheck} title="Privacy Policy" desc="What we collect, why, and how long we keep it." />
              <LinkRow href="/contact" icon={Mail} title="Contact us" desc="Questions, support requests and partnerships." />
              <LinkRow href="/feedback" icon={Star} title="Give feedback" desc="Tell us what works and what does not." />
            </Card>
          </>
        )}
      </main>
    </div>
  );
}