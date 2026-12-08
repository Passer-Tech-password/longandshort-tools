import { NextResponse } from 'next/server';
import { getCandles } from '@/services/market-data';
import { TIMEFRAMES, type Timeframe } from '@/types/market';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID = new Set(TIMEFRAMES.map((t) => t.id));

/** GET /api/market/candles?symbol=BTCUSDT&timeframe=1h&limit=200 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const symbol = url.searchParams.get('symbol')?.trim() ?? '';
  const timeframe = (url.searchParams.get('timeframe') ?? '1h') as Timeframe;
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 200) || 200, 10), 1000);

  if (!symbol) {
    return NextResponse.json({ ok: false, error: 'A symbol is required.' }, { status: 400 });
  }
  if (!VALID.has(timeframe)) {
    return NextResponse.json({ ok: false, error: 'Unsupported timeframe.' }, { status: 400 });
  }

  try {
    const candles = await getCandles(symbol, timeframe, limit);
    return NextResponse.json({ ok: true, data: { symbol, timeframe, candles } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Candle data unavailable.' },
      { status: 503 }
    );
  }
}
