import { NextResponse } from 'next/server';
import { getQuotes } from '@/services/market-data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/market/quotes?symbols=BTCUSDT,BTCUSDT.PERP */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const raw = url.searchParams.get('symbols') ?? '';
  const symbols = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 40);

  if (!symbols.length) {
    return NextResponse.json({ ok: false, error: 'Provide a comma-separated symbols list.' }, { status: 400 });
  }

  const results = await getQuotes(symbols);
  return NextResponse.json({ ok: true, data: results });
}
