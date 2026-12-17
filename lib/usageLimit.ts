// lib/usageLimit.ts
// Per-user DAILY limit for every feature that spends Groq tokens (beta protection).
//
// - One shared budget per user per day, counted across all AI tools.
// - Counted on the SERVER in the `usage_daily` collection (doc id: <uid>_<YYYY-MM-DD>).
//   The browser can never edit it as long as your Firestore rules do not allow
//   client writes to `usage_daily` (see the note at the bottom of this file).
// - The credit is reserved atomically BEFORE the AI call, so a user cannot beat the
//   limit by firing many requests at the same time. If the request then fails, the
//   credit is given back.
// - The day resets at midnight Pakistan time (UTC+5, no daylight saving).
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';

const DEFAULT_DAILY_LIMIT = 40;

// Change without touching code: set DAILY_AI_LIMIT in .env.local / Vercel env vars.
export function getDailyLimit(): number {
  const n = Number(process.env.DAILY_AI_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : DEFAULT_DAILY_LIMIT;
}

const PK_OFFSET_MS = 5 * 60 * 60 * 1000;

function dayKey(now = Date.now()): string {
  return new Date(now + PK_OFFSET_MS).toISOString().slice(0, 10); // YYYY-MM-DD in PKT
}

// ISO time of the next midnight in Pakistan (when the counter starts again)
export function nextResetIso(now = Date.now()): string {
  const DAY = 24 * 60 * 60 * 1000;
  const nextPk = (Math.floor((now + PK_OFFSET_MS) / DAY) + 1) * DAY;
  return new Date(nextPk - PK_OFFSET_MS).toISOString();
}

const usageRef = (uid: string) => adminDb.collection('usage_daily').doc(`${uid}_${dayKey()}`);

export type UsageInfo = { used: number; limit: number; remaining: number; resetsAt: string };

export async function getUsage(uid: string): Promise<UsageInfo> {
  const limit = getDailyLimit();
  const snap = await usageRef(uid).get();
  const raw = snap.exists ? Number(snap.data()?.count) : 0;
  const used = Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  return { used, limit, remaining: Math.max(limit - used, 0), resetsAt: nextResetIso() };
}

// Atomically takes `cost` credits. Returns ok:false (nothing is taken) when the user
// has not got enough left today.
export async function reserveCredit(uid: string, cost = 1): Promise<{ ok: boolean } & UsageInfo> {
  const limit = getDailyLimit();
  const ref = usageRef(uid);
  const result = await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const raw = snap.exists ? Number(snap.data()?.count) : 0;
    const used = Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
    if (used + cost > limit) return { ok: false, used };
    tx.set(
      ref,
      { uid, date: dayKey(), count: used + cost, updatedAt: FieldValue.serverTimestamp() },
      { merge: true }
    );
    return { ok: true, used: used + cost };
  });
  return {
    ok: result.ok,
    used: result.used,
    limit,
    remaining: Math.max(limit - result.used, 0),
    resetsAt: nextResetIso(),
  };
}

// Gives credits back after a failed request (bad AI reply, error, etc.). Never throws.
export async function refundCredit(uid: string, cost = 1): Promise<void> {
  try {
    await adminDb.runTransaction(async (tx) => {
      const ref = usageRef(uid);
      const snap = await tx.get(ref);
      const used = snap.exists ? Math.floor(Number(snap.data()?.count) || 0) : 0;
      if (used <= 0) return;
      tx.update(ref, { count: Math.max(used - cost, 0), updatedAt: FieldValue.serverTimestamp() });
    });
  } catch (e) {
    console.error('Could not refund usage credit:', e instanceof Error ? e.message : 'unknown error');
  }
}

// The response every route sends when the daily limit is used up.
export function limitReachedResponse(info: UsageInfo): Response {
  return Response.json(
    {
      error: `You have used all ${info.limit} free AI requests for today (beta limit). Your limit resets at midnight Pakistan time. Please come back tomorrow.`,
      code: 'daily_limit',
      limit: info.limit,
      used: info.used,
      resetsAt: info.resetsAt,
    },
    { status: 429 }
  );
}

// Wraps a route handler so that credits are given back automatically whenever the
// handler ends with an error response (4xx/5xx) or throws.
//   ctx.reserved(uid, cost)  -> call this once the credit has been taken
export type CreditContext = { uid: string | null; cost: number };

export async function withCreditRefund(
  handler: (ctx: CreditContext) => Promise<Response>
): Promise<Response> {
  const ctx: CreditContext = { uid: null, cost: 0 };
  let res: Response;
  try {
    res = await handler(ctx);
  } catch (e) {
    if (ctx.uid) await refundCredit(ctx.uid, ctx.cost);
    throw e;
  }
  if (ctx.uid && !res.ok) await refundCredit(ctx.uid, ctx.cost);
  return res;
}

// Takes the credit for this request. Returns a ready-made 429 Response when the user
// is out of credits, or null when the request may go ahead.
export async function takeCredit(ctx: CreditContext, uid: string, cost = 1): Promise<Response | null> {
  const info = await reserveCredit(uid, cost);
  if (!info.ok) return limitReachedResponse(info);
  ctx.uid = uid;
  ctx.cost = cost;
  return null;
}

// FIRESTORE RULES NOTE: make sure clients cannot write to this collection, e.g.
//   match /usage_daily/{doc} { allow read, write: if false; }
// (The server uses the Admin SDK, which ignores these rules.)
