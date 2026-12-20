import { adminDb } from '@/lib/firebase-admin';
import { clientIp, hitRateLimit, waitText } from '@/lib/rateLimit';
import { OTP_LENGTH, OTP_MAX_ATTEMPTS, hashOtp, hashesMatch, normalizeEmail, otpDoc } from '@/lib/otp';

type Outcome =
  | { kind: 'ok' }
  | { kind: 'missing' }
  | { kind: 'expired' }
  | { kind: 'locked' }
  | { kind: 'wrong'; left: number };

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const email = normalizeEmail(body?.email);
    const code = typeof body?.otp === 'string' ? body.otp.trim() : '';

    if (!email || !code) {
      return Response.json({ error: 'Email and OTP are required' }, { status: 400 });
    }
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code)) {
      return Response.json({ error: `Please enter the ${OTP_LENGTH}-digit code.` }, { status: 400 });
    }

    // Overall guess limit per network, on top of the per-code limit below
    const ip = clientIp(req);
    if (ip !== 'unknown') {
      const byIp = await hitRateLimit(`otp:verify:ip:${ip}`, 40, 15 * 60 * 1000);
      if (!byIp.allowed) {
        return Response.json(
          { error: `Too many attempts. Please try again in ${waitText(byIp.retryAfterSec)}.`, retryAfter: byIp.retryAfterSec },
          { status: 429, headers: { 'Retry-After': String(byIp.retryAfterSec) } }
        );
      }
    }

    // The check, the attempt count and the deletion happen in ONE transaction, so
    // many parallel guesses cannot beat the attempt limit and a code works once.
    const ref = otpDoc(email);
    const outcome: Outcome = await adminDb.runTransaction(async (tx) => {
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

    switch (outcome.kind) {
      case 'ok':
        return Response.json({ success: true });
      case 'locked':
        return Response.json(
          { error: 'Too many incorrect attempts. Please request a new code.', locked: true },
          { status: 429 }
        );
      case 'wrong':
        return Response.json(
          { error: `Incorrect code. ${outcome.left} attempt${outcome.left === 1 ? '' : 's'} left.`, attemptsLeft: outcome.left },
          { status: 400 }
        );
      default:
        return Response.json(
          { error: 'This code has expired or was not found. Please request a new one.' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Verify OTP error:', error instanceof Error ? error.message : 'unknown error');
    return Response.json({ error: 'Verification failed. Please try again.' }, { status: 500 });
  }
}
