'use client';

import { useState, useRef, useEffect } from 'react';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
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

export default function Signup() {
  const [step, setStep] = useState<Step>('form');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'student' });
  const [otp, setOtp] = useState(['', '', '', '']);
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
  ];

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
    if (value && index < 3) {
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
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (pasted.length === 4) {
      setOtp(pasted.split(''));
      otpRefs[3].current?.focus();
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
    if (code.length < 4) {
      setError('Please enter the 4-digit code.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Verify OTP
      const verifyRes = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, otp: code }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error);

      // Pause the "already signed in" redirect while the account is being set up
      busyRef.current = true;

      // Create Firebase Auth account
      const { user } = await createUserWithEmailAndPassword(auth, form.email, form.password);
      await updateProfile(user, { displayName: form.name });

      // Create Firestore user document
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        fullName: form.name,
        email: form.email,
        role: form.role,
        createdAt: serverTimestamp(),
      });

      setStep('success');
    } catch (err: unknown) {
      busyRef.current = false;
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/email-already-in-use') {
        setError('An account with this email already exists. Please sign in instead.');
      } else {
        setError(err instanceof Error ? err.message : 'Verification failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    setError('');
    setOtp(['', '', '', '']);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCountdown(60);
      otpRefs[0].current?.focus();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to resend OTP.');
    } finally {
      setResendLoading(false);
    }
  };

  if (checking) return <AuthLoading />;

  // ── Success screen ────────────────────────────────────────────────
  if (step === 'success') {
    return (
      <div className="min-h-screen bg-[#FFFBF5] flex items-center justify-center p-4">
        <div className="bg-white rounded-4xl shadow-[0_20px_50px_rgba(29,158,117,0.08)] border border-[#E1F5EE] p-8 w-full max-w-md text-center">
          <div className="text-5xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold text-[#085041] mb-2">Account Created!</h1>
          <p className="text-[#5F5E5A] text-sm mb-6">
            Welcome, <span className="font-semibold text-gray-700">{form.name}</span>!
            Your email has been verified and your account is ready.
          </p>
          <Link href={form.role === 'consultant' ? '/consultant' : '/dashboard'}
            className="w-full inline-block bg-[#1D9E75] hover:bg-[#0F6E56] text-white font-semibold py-3 rounded-2xl transition text-center">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // ── OTP screen ───────────────────────────────────────────────────
  if (step === 'otp') {
    return (
      <div className="min-h-screen bg-[#FFFBF5] flex items-center justify-center p-4">
        <div className="bg-white rounded-4xl shadow-[0_20px_50px_rgba(29,158,117,0.08)] border border-[#E1F5EE] p-8 w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="text-4xl mb-3">📬</div>
            <h1 className="text-2xl font-bold text-[#085041]">Enter OTP</h1>
            <p className="text-[#5F5E5A] text-sm mt-1">
              We sent a 4-digit code to{' '}
              <span className="font-semibold text-[#2C2C2A]">{form.email}</span>
            </p>
          </div>

          <div className="flex justify-center gap-3 mb-6" onPaste={handleOtpPaste}>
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
                className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#1D9E75] focus:ring-2 focus:ring-[#E1F5EE] transition bg-white"
              />
            ))}
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-2xl px-4 py-3 mb-4">
              <span className="shrink-0">⚠️</span> {error}
            </div>
          )}

          <button onClick={handleVerifyOtp} disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-2xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mb-4">
            {loading ? (
              <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>Verifying…</>
            ) : 'Verify & Create Account'}
          </button>

          <div className="text-center text-sm text-[#5F5E5A]">
            Didn&apos;t receive it?{' '}
            {countdown > 0 ? (
              <span className="text-gray-400">Resend in {countdown}s</span>
            ) : (
              <button onClick={handleResend} disabled={resendLoading}
                className="text-orange-500 hover:underline font-medium disabled:opacity-50">
                {resendLoading ? 'Sending…' : 'Resend code'}
              </button>
            )}
          </div>

          <button onClick={() => { setStep('form'); setOtp(['', '', '', '']); setError(''); }}
            className="mt-3 w-full text-center text-sm text-gray-400 hover:text-gray-600">
            ← Change email
          </button>
        </div>
      </div>
    );
  }

  // ── Signup form ──────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#FFFBF5] flex items-center justify-center p-4">
      <div className="bg-white rounded-4xl shadow-[0_20px_50px_rgba(29,158,117,0.08)] border border-[#E1F5EE] p-10 w-full max-w-md">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#085041]">Create Account</h1>
          <p className="text-[#5F5E5A] text-sm mt-1">Join UniQuest AI to track your journey</p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col gap-1.5 mb-2">
            <label className="text-xs font-semibold text-[#085041] uppercase tracking-wider">I am joining as a:</label>
            <div className="grid grid-cols-2 gap-3">
              <label className={`border rounded-2xl p-3 flex items-center justify-center gap-2 cursor-pointer transition ${form.role === 'student' ? 'border-[#1D9E75] bg-[#E1F5EE] text-[#085041]' : 'border-gray-200 bg-white text-gray-500 hover:border-[#1D9E75]'}`}>
                <input type="radio" name="role" value="student" checked={form.role === 'student'} onChange={handleChange} className="hidden" />
                <span className="font-semibold text-sm">Student</span>
              </label>
              <label className={`border rounded-2xl p-3 flex items-center justify-center gap-2 cursor-pointer transition ${form.role === 'consultant' ? 'border-[#1D9E75] bg-[#E1F5EE] text-[#085041]' : 'border-gray-200 bg-white text-gray-500 hover:border-[#1D9E75]'}`}>
                <input type="radio" name="role" value="consultant" checked={form.role === 'consultant'} onChange={handleChange} className="hidden" />
                <span className="font-semibold text-sm">Consultant</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#085041] uppercase tracking-wider">Full Name</label>
            <input name="name" value={form.name} onChange={handleChange}
              placeholder="e.g. Ahmed Khan"
              className="border border-[#DDEDE8] bg-white px-3 py-2.5 rounded-2xl text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-2 focus:ring-[#E1F5EE] transition" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#085041] uppercase tracking-wider">Email</label>
            <input name="email" type="email" value={form.email} onChange={handleChange}
              placeholder="you@email.com"
              className="border border-[#DDEDE8] bg-white px-3 py-2.5 rounded-2xl text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-2 focus:ring-[#E1F5EE] transition" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#085041] uppercase tracking-wider">Password</label>
            <div className="relative">
              <input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={handleChange}
                placeholder="Min 6 characters"
                className="w-full border border-[#DDEDE8] bg-white px-3 py-2.5 pr-10 rounded-2xl text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-2 focus:ring-[#E1F5EE] transition" />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <EyeIcon show={showPassword} />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#085041] uppercase tracking-wider">Confirm Password</label>
            <div className="relative">
              <input name="confirm" type={showConfirm ? 'text' : 'password'} value={form.confirm} onChange={handleChange}
                placeholder="Repeat your password"
                className="w-full border border-[#DDEDE8] bg-white px-3 py-2.5 pr-10 rounded-2xl text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-2 focus:ring-[#E1F5EE] transition" />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <EyeIcon show={showConfirm} />
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-2xl px-4 py-3">
              <span className="shrink-0">⚠️</span>
              <span>
                {error}
                {error.includes('already exists') && (
                  <> — <Link href="/login" className="text-[#1D9E75] hover:text-[#0F6E56] underline font-medium">Sign in instead</Link></>
                )}
              </span>
            </div>
          )}

          <button onClick={handleSendOtp} disabled={loading}
            className="w-full bg-[#1D9E75] hover:bg-[#0F6E56] text-white font-semibold py-3 rounded-2xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {loading ? (
              <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>Sending OTP…</>
            ) : 'Continue'}
          </button>

          <p className="text-center text-sm text-[#5F5E5A]">
            Already have an account?{' '}
            <Link href="/login" className="text-[#1D9E75] hover:text-[#0F6E56] hover:underline font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}