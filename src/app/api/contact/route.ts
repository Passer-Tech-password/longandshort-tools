import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminFirestore } from '@/services/firebase/admin';
import { clientKey, rateLimit } from '@/services/rate-limit';

export const runtime = 'nodejs';

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(120),
  email: z.string().trim().email('Enter a valid email address.').max(200),
  subject: z.string().trim().min(1, 'Please add a subject.').max(160),
  message: z.string().trim().min(10, 'Please write at least 10 characters.').max(4000),
});

/**
 * Contact form endpoint.
 *
 * Messages are stored in Firestore when an admin service account is configured.
 * With no backend configured we return a clear, non-deceptive response rather
 * than pretending the message was delivered.
 */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request.headers, 'contact'), 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false, error: 'Too many messages. Please try again shortly.' }, { status: 429 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(payload);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ ok: false, error: first?.message ?? 'Invalid input.' }, { status: 400 });
  }

  const db = await getAdminFirestore();
  if (!db) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error:
          'The contact inbox is not connected on this deployment. Please email support directly and reference the address shown on this page.',
      },
      { status: 503 }
    );
  }

  try {
    await db.collection('contact_messages').add({
      ...parsed.data,
      status: 'new',
      createdAt: new Date(),
      userAgent: request.headers.get('user-agent') ?? null,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Could not send your message. Please try again.' }, { status: 500 });
  }
}
