import { NextRequest } from 'next/server';
import { verifySession } from '@/lib/session';
import { getDailyUsage } from '@/lib/usageLimits';

// Tells the signed-in user how much of each daily limit they have used today.
export async function GET(req: NextRequest) {
  let uid: string;
  try {
    uid = (await verifySession(req)).uid;
  } catch {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    return Response.json(await getDailyUsage(uid), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Usage API error:', error instanceof Error ? error.message : 'unknown error');
    return Response.json({ error: 'Could not load usage.' }, { status: 500 });
  }
}
