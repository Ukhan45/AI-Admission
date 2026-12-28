import nodemailer from 'nodemailer';
import { clientIp, hitRateLimit, waitText } from '@/lib/rateLimit';

const HOUR = 60 * 60 * 1000;
const TO = process.env.CONTACT_TO || 'ariesiantech.officiall@gmail.com';
const fail = (error: string, status: number) => Response.json({ error }, { status });
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const oneLine = (v: unknown) => text(v).replace(/[\r\n]+/g, ' ');

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (body?.website) return Response.json({ success: true }); // hidden field: only bots fill it

    const name = oneLine(body?.name);
    const email = oneLine(body?.email).toLowerCase();
    const subject = oneLine(body?.subject);
    const message = text(body?.message);

    if (!name || name.length > 80) return fail('Please enter your name (up to 80 characters).', 400);
    if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return fail('Please enter a valid email address.', 400);
    if (!subject || subject.length > 150) return fail('Please enter a subject (up to 150 characters).', 400);
    if (message.length < 10 || message.length > 3000) return fail('Your message should be 10 to 3000 characters.', 400);

    const byIp = await hitRateLimit(`contact:ip:${clientIp(req)}`, 5, HOUR);
    if (!byIp.allowed) return fail(`Too many messages. Please try again in ${waitText(byIp.retryAfterSec)}.`, 429);
    // Gmail also sends your sign-up codes, so cap contact mail per day
    const overall = await hitRateLimit('contact:global', 50, 24 * HOUR);
    if (!overall.allowed) return fail('The form is busy today. Please email us directly.', 429);

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
    });
    await transporter.sendMail({
      from: `"UniQuest AI Contact" <${process.env.GMAIL_USER}>`,
      to: TO,
      replyTo: email,
      subject: `[Contact] ${subject}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    });
    return Response.json({ success: true });
  } catch (error) {
    console.error('Contact form error:', error instanceof Error ? error.message : 'unknown error');
    return fail('Your message could not be sent. Please email us directly.', 500);
  }
}