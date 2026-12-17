import { NextRequest } from 'next/server';
import { verifySession } from '@/lib/session';
import { getUsage } from '@/lib/usageLimit';

// Tells the signed-in user how many AI requests they have used today.
export async function GET(req: NextRequest) {
  let uid: string;
  try {
    uid = (await verifySession(req)).uid;
  } catch {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    return Response.json(await getUsage(uid), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Usage API error:', error instanceof Error ? error.message : 'unknown error');
    return Response.json({ error: 'Could not load usage.' }, { status: 500 });
  }
}
