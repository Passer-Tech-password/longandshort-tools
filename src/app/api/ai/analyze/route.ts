import { NextResponse } from 'next/server';
import { z } from 'zod';
import { analyzeMarket, getAiStatus } from '@/services/ai';
import { AiAnalysisError, AiUnavailableError } from '@/services/ai/types';
import { isAdminConfigured, verifyIdToken } from '@/services/firebase/admin';
import { clientKey, pruneRateLimiter, rateLimit } from '@/services/rate-limit';
import { serverConfig } from '@/lib/server-config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DAY_MS = 24 * 60 * 60 * 1000;

const bodySchema = z.object({
  symbol: z.string().trim().min(1).max(40),
  timeframe: z.enum(['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w']),
});

/**
 * POST /api/ai/analyze
 *
 * Runs a grounded AI analysis. Requires a valid Firebase ID token whenever an
 * admin service account is configured; enforces a per-user daily limit.
 */
export async function POST(request: Request) {
  pruneRateLimiter();

  const status = getAiStatus();
  if (!status.configured) {
    return NextResponse.json({ ok: false, configured: false, error: status.reason }, { status: 503 });
  }

  let uid = 'anonymous';
  if (isAdminConfigured()) {
    const header = request.headers.get('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const decoded = token ? await verifyIdToken(token) : null;
    if (!decoded) {
      return NextResponse.json({ ok: false, error: 'Sign in to run AI analysis.' }, { status: 401 });
    }
    uid = decoded.uid;
  }

  const limit = rateLimit(
    clientKey(request.headers, `ai:${uid}`),
    serverConfig.ai.maxRequestsPerDay,
    DAY_MS
  );
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Daily AI analysis limit reached (${serverConfig.ai.maxRequestsPerDay}). Please try again later.`,
      },
      { status: 429 }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Provide a valid symbol and timeframe.' }, { status: 400 });
  }

  try {
    const analysis = await analyzeMarket(parsed.data.symbol, parsed.data.timeframe);
    return NextResponse.json({ ok: true, data: analysis });
  } catch (err) {
    if (err instanceof AiUnavailableError) {
      return NextResponse.json({ ok: false, configured: false, error: err.message }, { status: 503 });
    }
    if (err instanceof AiAnalysisError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 502 });
    }
    return NextResponse.json({ ok: false, error: 'AI analysis failed. Please try again.' }, { status: 500 });
  }
}
