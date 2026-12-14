// lib/accountStats.ts
// Dashboard and Profile numbers that belong to the SIGNED-IN ACCOUNT.
//
// They used to come from a counter kept in the browser (lib/stats.ts), which is
// shared by everyone who uses that browser, so a brand-new account showed the
// previous user's activity. These numbers now come from the user's own Firestore
// record, so a new account always starts at zero.
import type { User } from 'firebase/auth';
import { doc, updateDoc, increment } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { Stats } from '@/lib/stats';

const count = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

// When the account last signed in, as an ISO date ('' when unknown)
export function lastSignInIso(user: Pick<User, 'metadata'>): string {
  const raw = user.metadata?.lastSignInTime ?? user.metadata?.creationTime;
  const t = raw ? new Date(raw) : null;
  return t && !Number.isNaN(t.getTime()) ? t.toISOString() : '';
}

// Server counters (sop_used, analyzer_used, chat_used) plus the university
// search counter, all read from the account's own record.
export function statsFromUserDoc(d: Record<string, unknown>, lastActive: string): Stats {
  return {
    sopsGenerated: count(d.sop_used),
    universitiesSearched: count(d.university_searches_used),
    profilesAnalyzed: count(d.analyzer_used),
    chatMessages: count(d.chat_used),
    lastActive,
  };
}

// Called after a successful university search. The server has no counter for
// this tool, so it is saved on the signed-in user's own record. Never throws.
export function countUniversitySearch(): void {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  updateDoc(doc(db, 'users', uid), { university_searches_used: increment(1) }).catch((e) =>
    console.warn('Could not count university search:', e)
  );
}

// Keeps the best matches of the latest university search on the signed-in
// user's own record so the Dashboard can show them. Only a few short fields are
// stored. Never throws.
export function saveRecentUniversityMatches(
  list: Array<{ name?: unknown; country?: unknown; city?: unknown; admissionChance?: unknown; website?: unknown }>
): void {
  const uid = auth.currentUser?.uid;
  if (!uid || !Array.isArray(list)) return;
  const text = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const matches = list
    .map((u) => ({
      name: text(u?.name, 120),
      country: text(u?.country, 60),
      city: text(u?.city, 60),
      admissionChance: u?.admissionChance === 'High' || u?.admissionChance === 'Low' ? u.admissionChance : 'Medium',
      website: text(u?.website, 120),
    }))
    .filter((u) => u.name)
    .slice(0, 6);
  if (!matches.length) return;
  updateDoc(doc(db, 'users', uid), { recent_university_matches: matches }).catch((e) =>
    console.warn('Could not save university matches:', e)
  );
}
