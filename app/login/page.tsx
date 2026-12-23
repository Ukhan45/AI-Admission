'use client';

import { useEffect, useRef, useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRedirectIfAuthenticated } from '@/lib/useRedirectIfAuthenticated';
import AuthLoading from '@/components/AuthLoading';

export default function Login() {
  const router = useRouter();

  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  // Already signed in? Go to the dashboard instead of showing the login form.
  // busyRef pauses that redirect while this page is signing the user in itself.
  const busyRef = useRef(false);
  const checking = useRedirectIfAuthenticated(busyRef);

  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleLogin = async () => {
    if (!form.email || !form.password) {
      setError('Please fill in all fields.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setError('');
    busyRef.current = true;

    try {
      await signInWithEmailAndPassword(auth, form.email, form.password);
      router.push('/dashboard');
    } catch (err: unknown) {
      busyRef.current = false;
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setError('Incorrect email or password. Please try again.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please try again later or reset your password.');
      } else if (code === 'auth/user-disabled') {
        setError('This account has been disabled. Please contact support.');
      } else {
        const e = err as Error;
        setError(e.message ?? 'An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleLogin();
  };

  if (checking) return <AuthLoading />;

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
      <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] p-10 w-full max-w-md">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#F4F8FC]">Welcome Back</h1>
          <p className="text-[#A9B8CC] text-sm mt-1">Sign in to your UniQuest AI account</p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#00D6A0] uppercase tracking-wider">
              Email
            </label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              onKeyDown={handleKey}
              placeholder="you@email.com"
              className="border border-[#1D3350] bg-[#12233A] text-[#F4F8FC] placeholder-[#5E7391] px-3 py-2.5 rounded-2xl text-sm focus:outline-none focus:border-[#2A6B63] focus:ring-2 focus:ring-[#00D6A0]/15 transition"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#00D6A0] uppercase tracking-wider">
                Password
              </label>
              <Link href="/forgot-password" className="text-sm font-semibold text-[#00D6A0] hover:text-[#34E0B1] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange}
                onKeyDown={handleKey}
                placeholder="Your password"
                className="w-full border border-[#1D3350] bg-[#12233A] text-[#F4F8FC] placeholder-[#5E7391] px-3 py-2.5 pr-10 rounded-2xl text-sm focus:outline-none focus:border-[#2A6B63] focus:ring-2 focus:ring-[#00D6A0]/15 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7488A3] hover:text-[#F4F8FC]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="ux-shake flex items-start gap-2 bg-[#2A1219] border border-[#5B2230] text-[#FB7185] text-sm rounded-2xl px-4 py-3">
              <span>⚠️</span> {error}
            </div>
          )}

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-[#00D6A0] hover:brightness-110 text-[#03150F] font-bold py-3 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Signing in…
              </>
            ) : (
              'Sign In'
            )}
          </button>

          <p className="text-center text-sm text-[#A9B8CC]">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="text-[#00D6A0] hover:text-[#34E0B1] font-semibold">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}