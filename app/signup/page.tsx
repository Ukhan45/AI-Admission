'use client';

import { useState, useRef, useEffect } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import Link from 'next/link';
import { useRedirectIfAuthenticated } from '@/lib/useRedirectIfAuthenticated';
import AuthLoading from '@/components/AuthLoading';

function EyeIcon({ show }: { show: boolean }) {
  return show ? (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  );
}

type Step = 'form' | 'otp' | 'success';

// Must match OTP_LENGTH in lib/otp.ts (the server)
const OTP_LENGTH = 6;
const emptyOtp = () => Array<string>(OTP_LENGTH).fill('');

export default function Signup() {
  const [step, setStep] = useState<Step>('form');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [otp, setOtp] = useState<string[]>(emptyOtp);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Already signed in? Go to the dashboard instead of showing the signup form.
  // busyRef pauses that redirect while this page creates the account, so the
  // user record is saved and the success screen can be shown.
  const busyRef = useRef(false);
  const checking = useRedirectIfAuthenticated(busyRef);

  const otpRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return; // digits only
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // only last char
    setOtp(newOtp);
    setError('');
    // Auto-focus next
    if (value && index < OTP_LENGTH - 1) {
      otpRefs[index + 1].current?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
    if (e.key === 'Enter') handleVerifyOtp();
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (pasted.length === OTP_LENGTH) {
      e.preventDefault();
      setOtp(pasted.split(''));
      otpRefs[OTP_LENGTH - 1].current?.focus();
    }
  };

  // Step 1: Validate form and send OTP
  const handleSendOtp = async () => {
    if (!form.name || !form.email || !form.password || !form.confirm) {
      setError('Please fill in all fields.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setStep('otp');
      setCountdown(60);
      setTimeout(() => otpRefs[0].current?.focus(), 100);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP then create account
  const handleVerifyOtp = async () => {
    const code = otp.join('');
    if (code.length < OTP_LENGTH) {
      setError(`Please enter the ${OTP_LENGTH}-digit code.`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Pause the "already signed in" redirect until the success screen is shown
      busyRef.current = true;

      // The server checks the code and creates the account
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password, otp: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Too many wrong guesses: that code is gone, so start the boxes fresh
        if (data.locked) setOtp(emptyOtp());
        throw new Error(data.error);
      }

      try {
        await signInWithEmailAndPassword(auth, form.email.trim(), form.password);
      } catch {
        throw new Error('Your account was created, but we could not sign you in. Please use the Sign in page.');
      }

      setStep('success');
    } catch (err: unknown) {
      busyRef.current = false;
      setError(err instanceof Error ? err.message : 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    setError('');
    setOtp(emptyOtp());
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Follow the server's wait time when it is a short one
        if (res.status === 429 && Number(data.retryAfter) > 0 && Number(data.retryAfter) <= 120) {
          setCountdown(Math.ceil(Number(data.retryAfter)));
        }
        throw new Error(data.error);
      }
      setCountdown(60);
      otpRefs[0].current?.focus();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to resend OTP.');
    } finally {
      setResendLoading(false);
    }
  };

  // globals.css forces dark text on all inputs; this scoped block keeps these dark screens readable.
  const authStyle = (
    <style>{`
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
  );

  if (checking) return <AuthLoading />;

  // ── Success screen ────────────────────────────────────────────────
  if (step === 'success') {
    return (
      <div className="auth-page min-h-screen bg-[#060D19] text-[#F4F8FC] flex items-center justify-center p-4" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
        <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] p-8 w-full max-w-md text-center">
          <div className="text-5xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold text-[#F4F8FC] mb-2">Account Created!</h1>
          <p className="text-[#A9B8CC] text-sm mb-6">
            Welcome, <span className="font-semibold text-[#F4F8FC]">{form.name}</span>!
            Your email has been verified and your account is ready.
          </p>
          <Link href="/dashboard"
            className="w-full inline-block bg-[#00D6A0] hover:brightness-110 text-[#03150F] font-bold py-3 rounded-full transition text-center">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // ── OTP screen ───────────────────────────────────────────────────
  if (step === 'otp') {
    return (
      <div className="auth-page min-h-screen bg-[#060D19] text-[#F4F8FC] flex items-center justify-center p-4" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
      {authStyle}
        <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] p-8 w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="text-4xl mb-3">📬</div>
            <h1 className="text-2xl font-bold text-[#F4F8FC]">Enter OTP</h1>
            <p className="text-[#A9B8CC] text-sm mt-1">
              We sent a {OTP_LENGTH}-digit code to{' '}
              <span className="font-semibold text-[#F4F8FC]">{form.email}</span>
            </p>
          </div>

          <div className="flex justify-center gap-2 mb-6" onPaste={handleOtpPaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={otpRefs[i]}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(i, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                className="min-w-0 flex-1 max-w-12 h-12 text-center text-xl font-bold border-2 border-[#1D3350] rounded-xl focus:outline-none focus:border-[#00D6A0] focus:ring-2 focus:ring-[#00D6A0]/15 transition bg-[#12233A] text-[#F4F8FC]"
              />
            ))}
          </div>

          {error && (
            <div role="alert" className="ux-shake flex items-start gap-2 bg-[#2A1219] border border-[#5B2230] text-[#FB7185] text-sm rounded-2xl px-4 py-3 mb-4">
              <span className="shrink-0">⚠️</span>
              <span>
                {error}
                {(error.includes('already exists') || error.includes('Sign in page')) && (
                  <> <Link href="/login" className="text-[#00D6A0] underline font-medium">Sign in</Link></>
                )}
              </span>
            </div>
          )}

          <button onClick={handleVerifyOtp} disabled={loading}
            className="w-full bg-[#00D6A0] hover:brightness-110 text-[#03150F] font-bold py-3 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mb-4">
            {loading ? (
              <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>Verifying…</>
            ) : 'Verify & Create Account'}
          </button>

          <div className="text-center text-sm text-[#A9B8CC]">
            Didn&apos;t receive it?{' '}
            {countdown > 0 ? (
              <span className="text-[#7488A3]">Resend in {countdown}s</span>
            ) : (
              <button onClick={handleResend} disabled={resendLoading}
                className="text-[#00D6A0] hover:underline font-medium disabled:opacity-50">
                {resendLoading ? 'Sending…' : 'Resend code'}
              </button>
            )}
          </div>

          <button onClick={() => { setStep('form'); setOtp(emptyOtp()); setError(''); }}
            className="mt-3 w-full text-center text-sm text-[#7488A3] hover:text-[#F4F8FC]">
            ← Change email
          </button>
        </div>
      </div>
    );
  }

  // ── Signup form ──────────────────────────────────────────────────
  return (
    <div className="auth-page min-h-screen bg-[#060D19] text-[#F4F8FC] flex items-center justify-center p-4" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
      {authStyle}
      <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] p-10 w-full max-w-md">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#F4F8FC]">Create Account</h1>
          <p className="text-[#A9B8CC] text-sm mt-1">Join UniQuest AI to track your journey</p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#00D6A0] uppercase tracking-wider">Full Name</label>
            <input name="name" value={form.name} onChange={handleChange}
              placeholder="e.g. Ahmed Khan"
              className="border border-[#1D3350] bg-[#12233A] text-[#F4F8FC] placeholder-[#5E7391] px-3 py-2.5 rounded-2xl text-sm focus:outline-none focus:border-[#2A6B63] focus:ring-2 focus:ring-[#00D6A0]/15 transition" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#00D6A0] uppercase tracking-wider">Email</label>
            <input name="email" type="email" value={form.email} onChange={handleChange}
              placeholder="you@email.com"
              className="border border-[#1D3350] bg-[#12233A] text-[#F4F8FC] placeholder-[#5E7391] px-3 py-2.5 rounded-2xl text-sm focus:outline-none focus:border-[#2A6B63] focus:ring-2 focus:ring-[#00D6A0]/15 transition" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#00D6A0] uppercase tracking-wider">Password</label>
            <div className="relative">
              <input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={handleChange}
                placeholder="Min 6 characters"
                className="w-full border border-[#1D3350] bg-[#12233A] text-[#F4F8FC] placeholder-[#5E7391] px-3 py-2.5 pr-10 rounded-2xl text-sm focus:outline-none focus:border-[#2A6B63] focus:ring-2 focus:ring-[#00D6A0]/15 transition" />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7488A3] hover:text-[#F4F8FC]">
                <EyeIcon show={showPassword} />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#00D6A0] uppercase tracking-wider">Confirm Password</label>
            <div className="relative">
              <input name="confirm" type={showConfirm ? 'text' : 'password'} value={form.confirm} onChange={handleChange}
                placeholder="Repeat your password"
                className="w-full border border-[#1D3350] bg-[#12233A] text-[#F4F8FC] placeholder-[#5E7391] px-3 py-2.5 pr-10 rounded-2xl text-sm focus:outline-none focus:border-[#2A6B63] focus:ring-2 focus:ring-[#00D6A0]/15 transition" />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7488A3] hover:text-[#F4F8FC]">
                <EyeIcon show={showConfirm} />
              </button>
            </div>
          </div>

          {form.password && (
            <p aria-live="polite" className="text-xs font-semibold">
              <span className={form.password.length >= 6 ? 'text-[#00D6A0]' : 'text-[#7488A3]'}>
                {form.password.length >= 6 ? '✓' : '○'} At least 6 characters
              </span>
              {form.confirm && (
                <span className={`ml-4 ${form.password === form.confirm ? 'text-[#00D6A0]' : 'text-[#FBBF24]'}`}>
                  {form.password === form.confirm ? '✓ Passwords match' : '○ Passwords don’t match yet'}
                </span>
              )}
            </p>
          )}

          {error && (
            <div role="alert" className="ux-shake flex items-start gap-2 bg-[#2A1219] border border-[#5B2230] text-[#FB7185] text-sm rounded-2xl px-4 py-3">
              <span className="shrink-0">⚠️</span>
              <span>
                {error}
                {error.includes('already exists') && (
                  <> — <Link href="/login" className="text-[#00D6A0] hover:text-[#34E0B1] underline font-medium">Sign in instead</Link></>
                )}
              </span>
            </div>
          )}

          <button onClick={handleSendOtp} disabled={loading}
            className="w-full bg-[#00D6A0] hover:brightness-110 text-[#03150F] font-bold py-3 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {loading ? (
              <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>Sending OTP…</>
            ) : 'Continue'}
          </button>

          {/* Opens in a new tab so the form the person is filling in is not lost */}
          <p className="text-center text-xs leading-5 text-[#7488A3]">
            By creating an account, you agree to our{' '}
            <Link href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#00D6A0] hover:text-[#34E0B1] hover:underline">Terms &amp; Conditions</Link>
            {' '}and{' '}
            <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#00D6A0] hover:text-[#34E0B1] hover:underline">Privacy Policy</Link>.
          </p>

          <p className="text-center text-sm text-[#A9B8CC]">
            Already have an account?{' '}
            <Link href="/login" className="text-[#00D6A0] hover:text-[#34E0B1] hover:underline font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}