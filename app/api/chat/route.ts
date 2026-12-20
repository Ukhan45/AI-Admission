import Groq from 'groq-sdk';
import { getAuth } from 'firebase-admin/auth';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import { runWithQuota, type QuotaHandle } from '@/lib/usageLimits';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Model can be changed from Vercel env vars (GROQ_MODEL) without touching code.
const MODEL = process.env.GROQ_MODEL ?? 'openai/gpt-oss-120b';

// Only verifies the user. Usage is counted later, after a successful reply.
async function verifyUser(token: string) {
  try {
    const decodedToken = await getAuth().verifyIdToken(token);
    const userId = decodedToken.uid;

    const userDoc = await adminDb.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return { allowed: false as const, reason: 'profile_not_found' };
    }

    return { allowed: true as const, userId };
  } catch (error: any) {
    console.error('Auth error in chat:', error);
    return { allowed: false as const, reason: 'unauthorized' };
  }
}

async function trackUsage(userId: string) {
  try {
    await adminDb.collection('users').doc(userId).update({
      chat_used: FieldValue.increment(1),
    });
  } catch (error) {
    // Never fail the request just because the counter could not be updated.
    console.error('Failed to track chat usage:', error);
  }
}

async function handle(req: Request, quota: QuotaHandle): Promise<Response> {
  try {
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      return Response.json({ error: 'unauthorized' }, { status: 401 });
    }

    const user = await verifyUser(token);
    if (!user.allowed) {
      return Response.json({ error: 'unauthorized' }, { status: 401 });
    }

    const { messages } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return Response.json({ error: 'No messages provided.' }, { status: 400 });
    }

    // Daily limit for this user (reserved now, handed back automatically if the request fails)
    const limited = await quota.reserve(user.userId, 'chat');
    if (limited) return limited;

    const systemPrompt = `You are an AI study-abroad assistant. You help students, mainly from Pakistan, with university selection, scholarships, English and entrance exams, application documents, visas and writing SOPs and recommendation letters.

BE ACCURATE AND HONEST:
- Fees, deadlines, scholarship rules and visa requirements change, and they differ by country, university and program. Give general ranges or typical patterns, say clearly that they vary, and tell the student to confirm on the official university, government or embassy website.
- Never claim certainty about an admission, scholarship or visa outcome. Never state blanket visa approval chances, and never label a country's visa process as "high risk" for any nationality.
- IELTS or another English-language test may be required depending on the university and program. Some universities accept other tests or give exemptions. HEC equivalence is needed only for certain qualifications or processes, not for every application. Do not present either as a universal rule.
- If you are not sure, say so. Do not invent universities, programs, scholarship names, deadlines, figures or web links.
- You are not an official admission, immigration or legal advisor.

FORMAT FOR A SMALL PHONE SCREEN:
- Use short paragraphs, bullet lists and **bold** for key terms. Use Markdown only.
- Never use HTML tags such as <br>.
- Avoid wide tables. If you use a table, use at most 3 columns and keep every cell to one short line. Prefer bullet lists for anything longer.
- End with one or two clear next steps.`;

    // gpt-oss is a reasoning model: reasoning tokens count toward max_tokens,
    // so the limit is higher and reasoning_effort is kept low.
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        ...messages.map((m: any) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.5,
      max_tokens: 4000,
      reasoning_effort: 'low',
    } as any);

    const reply = response.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return Response.json({ error: 'Chat failed. Please try again.' }, { status: 500 });
    }

    // Count usage only after a successful reply
    await trackUsage(user.userId);

    return Response.json({ reply });
  } catch (error) {
    console.error('Chat API error:', error);
    return Response.json({ error: 'Chat failed. Please try again.' }, { status: 500 });
  }
}

// Daily per-user limit: reserved before the AI call, handed back if the request fails
export async function POST(req: Request) {
  return runWithQuota(req, handle);
}
