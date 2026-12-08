'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Candle, Quote, Timeframe } from '@/types/market';

interface QuoteResult {
  symbol: string;
  quote?: Quote;
  error?: string;
}

/** Polls live quotes for a set of symbols. Never invents data on failure. */
export function useQuotes(symbols: string[], intervalMs = 15_000) {
  const [data, setData] = useState<Record<string, QuoteResult>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const key = symbols.join(',');
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    if (!symbols.length) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`/api/market/quotes?symbols=${encodeURIComponent(key)}`, { cache: 'no-store' });
      const json = (await res.json()) as { ok: boolean; data?: QuoteResult[]; error?: string };
      if (!json.ok || !json.data) {
        setError(json.error ?? 'Market data unavailable.');
        return;
      }
      const next: Record<string, QuoteResult> = {};
      for (const r of json.data) next[r.symbol] = r;
      setData(next);
      setError(null);
    } catch {
      setError('Network error while loading market data.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    setLoading(true);
    void load();
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => void load(), intervalMs);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [load, intervalMs]);

  return { data, loading, error, refresh: load };
}

/** Loads candles for a symbol/timeframe. */
export function useCandles(symbol: string, timeframe: Timeframe, limit = 200) {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!symbol) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/market/candles?symbol=${encodeURIComponent(symbol)}&timeframe=${timeframe}&limit=${limit}`,
        { cache: 'no-store' }
      );
      const json = (await res.json()) as { ok: boolean; data?: { candles: Candle[] }; error?: string };
      if (!json.ok || !json.data) {
        setError(json.error ?? 'Candle data unavailable.');
        setCandles([]);
        return;
      }
      setCandles(json.data.candles);
      setError(null);
    } catch {
      setError('Network error while loading candles.');
      setCandles([]);
    } finally {
      setLoading(false);
    }
  }, [symbol, timeframe, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  return { candles, loading, error, refresh: load };
}
