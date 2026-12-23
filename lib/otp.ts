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

export type OtpOutcome =
  | { kind: 'ok' }
  | { kind: 'missing' }
  | { kind: 'expired' }
  | { kind: 'locked' }
  | { kind: 'wrong'; left: number };

// The check, the attempt count and the deletion happen in ONE transaction, so
// many parallel guesses cannot beat the attempt limit and a code works once.
export async function consumeOtp(email: string, code: string): Promise<OtpOutcome> {
  const ref = otpDoc(email);
  return adminDb.runTransaction(async (tx): Promise<OtpOutcome> => {
    const snap = await tx.get(ref);
    if (!snap.exists) return { kind: 'missing' };

    const data = snap.data()!;
    if (typeof data.codeHash !== 'string' || Date.now() > Number(data.expiresAt)) {
      tx.delete(ref);
      return { kind: 'expired' };
    }

    const attempts = Number(data.attempts) || 0;
    if (attempts >= OTP_MAX_ATTEMPTS) {
      tx.delete(ref);
      return { kind: 'locked' };
    }

    if (hashesMatch(data.codeHash, hashOtp(email, code))) {
      tx.delete(ref); // single use
      return { kind: 'ok' };
    }

    const next = attempts + 1;
    if (next >= OTP_MAX_ATTEMPTS) {
      tx.delete(ref);
      return { kind: 'locked' };
    }
    tx.update(ref, { attempts: next });
    return { kind: 'wrong', left: OTP_MAX_ATTEMPTS - next };
  });
}
