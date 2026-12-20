import { createHash, timingSafeEqual } from 'crypto';
import { adminDb } from '@/lib/firebase-admin';
import { sha256 } from '@/lib/rateLimit';

// Shared settings and helpers for the email login code (OTP).

export const OTP_LENGTH = 6;
export const OTP_TTL_MS = 5 * 60 * 1000; // a code is valid for 5 minutes
export const OTP_MAX_ATTEMPTS = 5; // wrong guesses allowed before the code is destroyed

/** Lower-cased, trimmed email, or null when it does not look like an email. */
export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length < 5 || email.length > 254) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
}

/** One-way hash of the code. Set OTP_SECRET in the environment to harden it further. */
export function hashOtp(email: string, code: string): string {
  return createHash('sha256')
    .update(`${email}:${code}:${process.env.OTP_SECRET ?? ''}`)
    .digest('hex');
}

export function hashesMatch(a: unknown, b: string): boolean {
  if (typeof a !== 'string' || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/** The email is hashed for the document id, so odd characters never break the path. */
export function otpDoc(email: string) {
  return adminDb.collection('otps').doc(sha256(`otp:${email}`));
}
