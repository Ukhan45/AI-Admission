import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { clientIp, hitRateLimit, waitText } from '@/lib/rateLimit';
import { OTP_LENGTH, consumeOtp, normalizeEmail } from '@/lib/otp';

// The ONLY place accounts are created: the email code is checked first, then the
// server creates the account. Client sign-up must also be switched off in the
// Firebase console, or this check can still be bypassed.

const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) =>
  Response.json({ error, ...extra }, { status });

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const email = normalizeEmail(body?.email);
    const code = typeof body?.otp === 'string' ? body.otp.trim() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    // Check everything BEFORE the code is used up
    if (!email) return fail('Please enter a valid email address.');
    if (!name || name.length > 100) return fail('Please enter your name (up to 100 characters).');
    if (password.length < 6 || password.length > 128) return fail('Password must be 6 to 128 characters.');
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code)) return fail(`Please enter the ${OTP_LENGTH}-digit code.`);

    // Overall guess limit per network, on top of the per-code limit
    const ip = clientIp(req);
    if (ip !== 'unknown') {
      const byIp = await hitRateLimit(`otp:verify:ip:${ip}`, 40, 15 * 60 * 1000);
      if (!byIp.allowed) {
        return fail(`Too many attempts. Please try again in ${waitText(byIp.retryAfterSec)}.`, 429, { retryAfter: byIp.retryAfterSec });
      }
    }

    const outcome = await consumeOtp(email, code);
    if (outcome.kind === 'locked') {
      return fail('Too many incorrect attempts. Please request a new code.', 429, { locked: true });
    }
    if (outcome.kind === 'wrong') {
      return fail(`Incorrect code. ${outcome.left} attempt${outcome.left === 1 ? '' : 's'} left.`, 400, { attemptsLeft: outcome.left });
    }
    if (outcome.kind !== 'ok') return fail('This code has expired or was not found. Please request a new one.');

    let uid: string;
    try {
      uid = (await adminAuth.createUser({ email, password, displayName: name, emailVerified: true })).uid;
    } catch (error) {
      const errorCode = (error as { code?: string })?.code;
      if (errorCode === 'auth/email-already-exists') {
        return fail('An account with this email already exists. Please sign in instead.', 409);
      }
      if (errorCode === 'auth/invalid-password' || errorCode === 'auth/password-does-not-meet-requirements') {
        return fail('That password was not accepted. Go back, choose a stronger one and request a new code.');
      }
      throw error;
    }

    try {
      await adminDb.collection('users').doc(uid).set({
        uid,
        fullName: name,
        email,
        role: 'student',
        createdAt: FieldValue.serverTimestamp(),
      });
    } catch (error) {
      // Do not leave a half-made account that blocks the person from trying again
      await adminAuth.deleteUser(uid).catch(() => {});
      throw error;
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Register error:', error instanceof Error ? error.message : 'unknown error');
    return fail('Could not create your account. Please request a new code and try again.', 500);
  }
}
