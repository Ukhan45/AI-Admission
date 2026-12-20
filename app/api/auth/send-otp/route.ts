import { randomInt } from 'crypto';
import nodemailer from 'nodemailer';
import { clientIp, hitRateLimit, waitText } from '@/lib/rateLimit';
import { OTP_LENGTH, OTP_TTL_MS, hashOtp, normalizeEmail, otpDoc } from '@/lib/otp';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

// Gmail allows roughly 500 messages a day, so stop well before that.
// Change it on Vercel with OTP_GLOBAL_DAILY_LIMIT.
const GLOBAL_DAILY_LIMIT = Number.parseInt(process.env.OTP_GLOBAL_DAILY_LIMIT ?? '', 10) || 400;

function tooMany(error: string, retryAfterSec: number) {
  return Response.json(
    { error, retryAfter: retryAfterSec },
    { status: 429, headers: { 'Retry-After': String(retryAfterSec) } }
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const email = normalizeEmail(body?.email);

    if (!email) {
      return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    // ── Abuse protection (checked before any code is created or sent) ──
    const ip = clientIp(req);
    if (ip !== 'unknown') {
      const byIp = await hitRateLimit(`otp:send:ip:${ip}`, 15, HOUR);
      if (!byIp.allowed) {
        return tooMany(`Too many requests from your network. Please try again in ${waitText(byIp.retryAfterSec)}.`, byIp.retryAfterSec);
      }
    }

    const cooldown = await hitRateLimit(`otp:send:cooldown:${email}`, 1, MINUTE);
    if (!cooldown.allowed) {
      return tooMany(`Please wait ${waitText(cooldown.retryAfterSec)} before requesting another code.`, cooldown.retryAfterSec);
    }

    const byEmail = await hitRateLimit(`otp:send:email:${email}`, 5, HOUR);
    if (!byEmail.allowed) {
      return tooMany(`Too many codes were requested for this email. Please try again in ${waitText(byEmail.retryAfterSec)}.`, byEmail.retryAfterSec);
    }

    const overall = await hitRateLimit('otp:send:global', GLOBAL_DAILY_LIMIT, 24 * HOUR);
    if (!overall.allowed) {
      return tooMany('We are receiving a lot of sign-ups right now. Please try again in a little while.', overall.retryAfterSec);
    }

    // ── Create the code ──
    // randomInt uses a cryptographically secure source (Math.random does not)
    const code = randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, '0');
    const now = Date.now();
    const ref = otpDoc(email);

    // Only a hash of the code is stored, never the code itself
    await ref.set({
      codeHash: hashOtp(email, code),
      attempts: 0,
      createdAt: now,
      expiresAt: now + OTP_TTL_MS,
      expireAt: new Date(now + OTP_TTL_MS + 60 * MINUTE), // lets a Firestore TTL policy clean up
    });

    // ── Send it ──
    try {
      await transporter.sendMail({
        from: `"AI Admission" <${process.env.GMAIL_USER}>`,
        to: email,
        subject: 'Your AI Admission OTP Code',
        text: `Your ${OTP_LENGTH}-digit OTP Code is ${code}. It is valid for 5 minutes. If you did not request it, you can ignore this email.`,
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f8fafc; border-radius: 12px;">
          <h2 style="color: #1e293b; margin-bottom: 8px;">Verify your email</h2>
          <p style="color: #64748b; margin-bottom: 24px;">Enter this code to complete your AI Admission signup.</p>
          <div style="background: #fff; border: 2px solid #e2e8f0; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
            <span style="font-size: 36px; font-weight: 800; letter-spacing: 10px; color: #2563eb;">${code}</span>
          </div>
          <p style="color: #94a3b8; font-size: 13px;">This code expires in <strong>5 minutes</strong>. If you didn't request this, ignore this email.</p>
        </div>
      `,
      });
    } catch (mailError) {
      // No email went out, so do not leave a usable code behind
      await ref.delete().catch(() => {});
      throw mailError;
    }

    return Response.json({ success: true, length: OTP_LENGTH });
  } catch (error) {
    console.error('Send OTP error:', error instanceof Error ? error.message : 'unknown error');
    return Response.json({ error: 'Failed to send OTP. Please try again.' }, { status: 500 });
  }
}
