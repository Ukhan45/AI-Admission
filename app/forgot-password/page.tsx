'use client';

import { useEffect, useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import Link from 'next/link';

export default function ForgotPassword() {
  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    setError('');
    if (!email) {
      setError('Please enter your email address.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, email);
      setSent(true);
    } catch (err: any) {
      const code = err?.code ?? '';
      if (code === 'auth/user-not-found') {
        // Don't reveal whether email exists — just show success
        setSent(true);
      } else if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many requests. Please wait a few minutes and try again.');
      } else {
        setError(err?.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="auth-page min-h-screen bg-[#060D19] text-[#F4F8FC] flex items-center justify-center p-4" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
        <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] p-8 w-full max-w-md text-center">
          <div className="text-5xl mb-4">📬</div>
          <h1 className="text-2xl font-bold text-[#F4F8FC] mb-2">Check your email</h1>
          <p className="text-[#A9B8CC] text-sm mb-6">
            If an account exists for{' '}
            <span className="font-semibold text-[#F4F8FC]">{email}</span>,
            we sent a password reset link. Open it and follow the instructions.
          </p>
          <p className="text-xs text-[#A9B8CC]">
            Didn&apos;t receive it? Check your spam folder or{' '}
            <button
              onClick={() => setSent(false)}
              className="text-[#00D6A0] hover:text-[#34E0B1] hover:underline"
            >
              send again
            </button>.
          </p>
          <Link href="/login" className="mt-6 inline-block text-sm text-[#00D6A0] hover:text-[#34E0B1] hover:underline">
            ← Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page min-h-screen bg-[#060D19] text-[#F4F8FC] flex items-center justify-center p-4" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
      <style>{`
        /* globals.css forces dark text on all inputs; this scoped block keeps this dark page readable. */
        .auth-page { color-scheme: dark; }
        .auth-page input {
          color: #F4F8FC !important;
          -webkit-text-fill-color: #F4F8FC !important;
          caret-color: #00D6A0;
        }
        .auth-page input::placeholder {
          color: #5E7391 !important;
          -webkit-text-fill-color: #5E7391 !important;
        }
        .auth-page input:-webkit-autofill {
          -webkit-text-fill-color: #F4F8FC !important;
          -webkit-box-shadow: 0 0 0 1000px #12233A inset !important;
          box-shadow: 0 0 0 1000px #12233A inset !important;
          caret-color: #00D6A0 !important;
        }
        .auth-page a:focus-visible, .auth-page button:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
      `}</style>
      <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] p-8 w-full max-w-md">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#F4F8FC]">Forgot Password</h1>
          <p className="text-[#A9B8CC] text-sm mt-1">
            Enter your email and we&apos;ll send you a reset link.
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#00D6A0] uppercase tracking-wider">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleReset()}
              placeholder="you@email.com"
              className="border border-[#1D3350] bg-[#12233A] text-[#F4F8FC] placeholder-[#5E7391] px-3 py-2.5 rounded-2xl text-sm focus:outline-none focus:border-[#2A6B63] focus:ring-2 focus:ring-[#00D6A0]/15 transition"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-[#2A1219] border border-[#5B2230] text-[#FB7185] text-sm rounded-2xl px-4 py-3">
              <span>⚠️</span> {error}
            </div>
          )}

          <button
            onClick={handleReset}
            disabled={loading}
            className="w-full bg-[#00D6A0] hover:brightness-110 text-[#03150F] font-bold py-3 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Sending…
              </>
            ) : (
              'Send Reset Link'
            )}
          </button>

          <p className="text-center text-sm text-[#A9B8CC]">
            Remember your password?{' '}
            <Link href="/login" className="text-[#00D6A0] hover:text-[#34E0B1] hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}