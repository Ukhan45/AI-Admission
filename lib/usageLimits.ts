import { adminDb } from '@/lib/firebase-admin';

// Per-user daily limits for the AI features.
//
// Every AI call costs money, so each signed-in user gets a daily allowance per
// feature. The allowance is RESERVED before the AI is called and handed back
// if the request fails, so parallel requests cannot slip past the limit and
// people are not charged for errors.
//
// The counters live in the server-only Firestore collection "usage_daily"
// (one document per user per day), not on the user's own record, so a user
// cannot edit them. Optional: add a Firestore TTL policy on "expireAt".

export type UsageFeature =
  | 'chat'
  | 'sop'
  | 'analyzer'
  | 'universities'
  | 'scholarships'
  | 'doc_analyze'
  | 'doc_review';

const FEATURES: Record<UsageFeature, { limit: number; label: string; env: string }> = {
  chat:         { limit: 60, label: 'AI chat messages',     env: 'LIMIT_CHAT_PER_DAY' },
  sop:          { limit: 15, label: 'letter generations',   env: 'LIMIT_SOP_PER_DAY' },
  analyzer:     { limit: 15, label: 'profile analyses',     env: 'LIMIT_ANALYZER_PER_DAY' },
  universities: { limit: 20, label: 'university searches',  env: 'LIMIT_UNIVERSITIES_PER_DAY' },
  scholarships: { limit: 20, label: 'scholarship searches', env: 'LIMIT_SCHOLARSHIPS_PER_DAY' },
  // One unit is one uploaded document being read, so a full check uses several
  doc_analyze:  { limit: 80, label: 'document scans',       env: 'LIMIT_DOC_ANALYZE_PER_DAY' },
  doc_review:   { limit: 15, label: 'document reviews',     env: 'LIMIT_DOC_REVIEW_PER_DAY' },
};

const TIME_ZONE = process.env.USAGE_TIMEZONE || 'Asia/Karachi';

/** The daily limit, optionally overridden with an environment variable (Vercel). */
export function dailyLimit(feature: UsageFeature): number {
  const cfg = FEATURES[feature];
  const fromEnv = Number.parseInt(process.env[cfg.env] ?? '', 10);
  return Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : cfg.limit;
}

/** Today's date (YYYY-MM-DD) in the usage time zone, so limits reset at local midnight. */
function dayKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function docRef(uid: string) {
  return adminDb.collection('usage_daily').doc(`${uid}_${dayKey()}`);
}

type Reservation = { ok: true } | { ok: false; used: number; limit: number };

async function reserveDaily(uid: string, feature: UsageFeature): Promise<Reservation> {
  const ref = docRef(uid);
  const limit = dailyLimit(feature);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const counts = (snap.data()?.counts ?? {}) as Record<string, number>;
    const used = Number(counts[feature]) || 0;

    if (used >= limit) return { ok: false as const, used, limit };

    tx.set(
      ref,
      {
        uid,
        day: dayKey(),
        counts: { [feature]: used + 1 },
        expireAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
      { merge: true }
    );
    return { ok: true as const };
  });
}

async function refundDaily(uid: string, feature: UsageFeature): Promise<void> {
  const ref = docRef(uid);
  await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const counts = (snap.data()?.counts ?? {}) as Record<string, number>;
    const used = Number(counts[feature]) || 0;
    if (used > 0) tx.set(ref, { counts: { [feature]: used - 1 } }, { merge: true });
  });
}

/** Today's used count and limit for every feature, for showing to the user. */
export async function getDailyUsage(uid: string) {
  const snap = await docRef(uid).get();
  const counts = (snap.data()?.counts ?? {}) as Record<string, number>;
  return {
    features: (Object.keys(FEATURES) as UsageFeature[]).map((key) => ({
      key,
      label: FEATURES[key].label,
      used: Number(counts[key]) || 0,
      limit: dailyLimit(key),
    })),
  };
}

function limitResponse(feature: UsageFeature, used: number, limit: number): Response {
  const { label } = FEATURES[feature];
  return Response.json(
    {
      error: `You have reached today's limit of ${limit} ${label}. The limit resets at midnight (Pakistan time), so please try again tomorrow.`,
      limitReached: true,
      limit,
      used,
    },
    { status: 429 }
  );
}

/**
 * Tracks one request's reservation. Use it through runWithQuota():
 *
 *   async function handle(req: Request, quota: QuotaHandle) {
 *     ...sign-in and input checks...
 *     const limited = await quota.reserve(uid, 'chat');
 *     if (limited) return limited;      // 429, nothing was reserved
 *     ...call the AI...
 *   }
 *   export async function POST(req: Request) { return runWithQuota(req, handle); }
 *
 * If the handler then returns any non-2xx response (or throws), the
 * reservation is handed back automatically. Set `quota.refund = true` to hand
 * it back even for a 200 response (for example, when the AI returned nothing).
 */
export class QuotaHandle {
  uid: string | null = null;
  feature: UsageFeature | null = null;
  refund = false;

  /** Returns a 429 Response when the limit is reached, otherwise null. */
  async reserve(uid: string, feature: UsageFeature): Promise<Response | null> {
    const result = await reserveDaily(uid, feature);
    if (!result.ok) return limitResponse(feature, result.used, result.limit);
    this.uid = uid;
    this.feature = feature;
    return null;
  }

  async release(): Promise<void> {
    if (!this.uid || !this.feature) return;
    const { uid, feature } = this;
    this.uid = null;
    try {
      await refundDaily(uid, feature);
    } catch (error) {
      console.error('Could not hand back a daily allowance:', error instanceof Error ? error.message : 'unknown error');
    }
  }
}

export async function runWithQuota(
  req: Request,
  handler: (req: Request, quota: QuotaHandle) => Promise<Response>
): Promise<Response> {
  const quota = new QuotaHandle();
  let response: Response;
  try {
    response = await handler(req, quota);
  } catch (error) {
    await quota.release();
    throw error;
  }
  if (quota.uid && (quota.refund || !response.ok)) await quota.release();
  return response;
}
