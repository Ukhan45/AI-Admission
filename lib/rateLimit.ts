import { createHash } from 'crypto';
import { adminDb } from '@/lib/firebase-admin';

// Rate limiting for server routes.
//
// Serverless functions do not share memory, so the counters live in Firestore
// (collection "rate_limits") and are updated inside a transaction. Only the
// server (Admin SDK) touches this collection. Keys are stored as one-way
// hashes, so no email address or IP address is written in readable form.
//
// Optional: add a Firestore TTL policy on the "expireAt" field of this
// collection so old counters are removed automatically.

export type RateResult = { allowed: boolean; retryAfterSec: number };

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Best-effort client IP. On Vercel these headers are set by the platform. */
export function clientIp(req: Request): string {
  const real = req.headers.get('x-real-ip')?.trim();
  if (real) return real;
  const forwarded = req.headers.get('x-forwarded-for');
  const first = forwarded ? forwarded.split(',')[0].trim() : '';
  return first || 'unknown';
}

/**
 * Counts one hit for `key` and says whether it is allowed.
 * Fixed window: at most `limit` hits per `windowMs`. Blocked hits do not
 * extend the window.
 */
export async function hitRateLimit(key: string, limit: number, windowMs: number): Promise<RateResult> {
  const ref = adminDb.collection('rate_limits').doc(sha256(key));

  return adminDb.runTransaction(async (tx) => {
    const now = Date.now();
    const snap = await tx.get(ref);
    const data = snap.data() as { count?: number; windowStart?: number } | undefined;
    const windowStart = typeof data?.windowStart === 'number' ? data.windowStart : 0;
    const count = typeof data?.count === 'number' ? data.count : 0;

    // No record yet, or the old window is over: start a new window
    if (!data || now - windowStart >= windowMs) {
      tx.set(ref, {
        count: 1,
        windowStart: now,
        expireAt: new Date(now + windowMs + 60 * 60 * 1000),
      });
      return { allowed: true, retryAfterSec: 0 };
    }

    if (count >= limit) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000)),
      };
    }

    tx.update(ref, { count: count + 1 });
    return { allowed: true, retryAfterSec: 0 };
  });
}

/** "about 5 minutes" style text for messages shown to people. */
export function waitText(seconds: number): string {
  if (seconds < 90) return `${seconds} second${seconds === 1 ? '' : 's'}`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 90) return `${minutes} minutes`;
  const hours = Math.ceil(minutes / 60);
  return `${hours} hour${hours === 1 ? '' : 's'}`;
}
