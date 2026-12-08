'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { Card, Stat } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, RiskNotice } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { InstrumentSelect } from '@/components/calculators/instrument-select';
import { useAuth } from '@/components/providers/auth-provider';
import { getInstrument } from '@/engines/instruments';
import { formatPrice, formatRatio, formatRelativeTime } from '@/engines/format';
import { TIMEFRAMES, type Timeframe } from '@/types/market';
import type { AiAnalysis, AiSignal } from '@/types/ai';

interface AiStatusClient {
  configured: boolean;
  provider: string;
  model: string;
  reason: string;
}

const SIGNAL_TONE: Record<AiSignal, 'long' | 'short' | 'neutral' | 'info' | 'muted'> = {
  LONG: 'long',
  SHORT: 'short',
  NEUTRAL: 'neutral',
  WAIT: 'info',
  INSUFFICIENT_DATA: 'muted',
};

export function AiAnalysisView() {
  const { getIdToken } = useAuth();
  const [status, setStatus] = useState<AiStatusClient | null>(null);
  const [symbol, setSymbol] = useState('BTCUSDT.PERP');
  const [timeframe, setTimeframe] = useState<Timeframe>('1h');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);

  const spec = getInstrument(symbol);

  useEffect(() => {
    let active = true;
    fetch('/api/ai/status', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { ok: boolean; data?: AiStatusClient }) => {
        if (active && j.ok && j.data) setStatus(j.data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const run = useCallback(async () => {
    setRunning(true);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ symbol, timeframe }),
      });
      const json = (await res.json()) as { ok: boolean; data?: AiAnalysis; error?: string };
      if (!json.ok || !json.data) {
        setError(json.error ?? 'AI analysis is unavailable.');
        setAnalysis(null);
        return;
      }
      setAnalysis(json.data);
    } catch {
      setError('Network error while requesting AI analysis.');
    } finally {
      setRunning(false);
    }
  }, [getIdToken, symbol, timeframe]);

  const notConfigured = status !== null && !status.configured;

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-premium" />
          <h2 className="text-sm font-semibold">AI market analysis</h2>
        </div>
        <p className="text-2xs text-content-secondary">
          Analysis is generated strictly from live market data and technical indicators. The model is never given
          permission to invent prices, and any figure that does not match the market is discarded.
        </p>

        <InstrumentSelect value={symbol} onChange={setSymbol} />

        <div>
          <p className="mb-1.5 text-xs font-medium text-content-secondary">Timeframe</p>
          <div className="flex flex-wrap gap-2">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={
                  'focus-ring rounded-lg border px-3 py-1.5 text-xs ' +
                  (timeframe === tf.id ? 'border-premium/40 bg-premium/12 text-premium' : 'border-line text-content-secondary')
                }
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        {notConfigured ? (
          <Alert tone="warning" title="AI analysis is not configured">
            {status?.reason} Add <code className="font-mono">AI_PROVIDER</code>, <code className="font-mono">AI_API_KEY</code>{' '}
            and <code className="font-mono">AI_MODEL</code> to enable this feature.
          </Alert>
        ) : null}

        <Button
          fullWidth
          variant="premium"
          leftIcon={<Sparkles className="h-4 w-4" />}
          loading={running}
          disabled={notConfigured || status === null}
          onClick={run}
        >
          Analyse {symbol}
        </Button>
      </Card>

      {error ? <Alert tone="danger" title="Analysis unavailable">{error}</Alert> : null}

      {running ? (
        <Card className="p-4">
          <LoadingState lines={5} />
        </Card>
      ) : null}

      {analysis && !running ? <AnalysisResult analysis={analysis} pricePrecision={spec?.pricePrecision ?? 2} /> : null}

      <RiskNotice>
        AI output is informational only and is not financial advice. It can be wrong and does not account for your
        personal circumstances. Always verify levels against your own analysis and manage risk.
      </RiskNotice>
    </div>
  );
}

function AnalysisResult({ analysis, pricePrecision }: { analysis: AiAnalysis; pricePrecision: number }) {
  const insufficient = analysis.signal === 'INSUFFICIENT_DATA';
  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{analysis.symbol}</p>
          <p className="text-2xs text-content-muted">
            {analysis.timeframe} · {analysis.provider}
            {analysis.model !== 'none' ? ` · ${analysis.model}` : ''}
          </p>
        </div>
        <Badge tone={SIGNAL_TONE[analysis.signal]}>{analysis.signal.replace(/_/g, ' ')}</Badge>
      </div>

      {insufficient ? (
        <Alert tone="info" title="Insufficient data">
          {analysis.reasoning}
        </Alert>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Bias" value={analysis.bias} />
            <Stat label="Trend" value={analysis.trendStrength} />
            <Stat label="Reference" value={formatPrice(analysis.referencePrice, pricePrecision)} />
            <Stat
              label="Confidence"
              value={analysis.confidenceScore === null ? 'Not calibrated' : `${analysis.confidenceScore}%`}
              tone={analysis.confidenceScore === null ? 'default' : 'premium'}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat
              label="Entry zone"
              value={
                analysis.entryZone
                  ? `${formatPrice(analysis.entryZone.low, pricePrecision)} – ${formatPrice(analysis.entryZone.high, pricePrecision)}`
                  : '—'
              }
            />
            <Stat
              label="Invalidation"
              value={analysis.invalidationLevel ? formatPrice(analysis.invalidationLevel, pricePrecision) : '—'}
            />
            <Stat label="Est. R:R" value={analysis.riskRewardEstimate ? formatRatio(analysis.riskRewardEstimate) : '—'} />
          </div>

          {analysis.targetZones?.length ? (
            <div>
              <p className="mb-1.5 text-xs font-medium text-content-secondary">Targets</p>
              <div className="flex flex-wrap gap-2">
                {analysis.targetZones.map((z, i) => (
                  <Badge key={i} tone="long">
                    {formatPrice(z.low, pricePrecision)} – {formatPrice(z.high, pricePrecision)}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          {analysis.observations.length ? (
            <div>
              <p className="mb-1.5 text-xs font-medium text-content-secondary">Indicator observations</p>
              <ul className="space-y-1.5">
                {analysis.observations.map((o, i) => (
                  <li key={i} className="rounded-lg border border-line-soft p-2 text-2xs">
                    <span className="font-medium text-content">{o.indicator}</span>
                    {o.value !== undefined ? <span className="ml-1 tabular-nums text-content-muted">{o.value}</span> : null}
                    <p className="mt-0.5 text-content-secondary">{o.reading}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div>
            <p className="mb-1 text-xs font-medium text-content-secondary">Reasoning</p>
            <p className="text-xs leading-relaxed text-content-secondary">{analysis.reasoning}</p>
          </div>
        </>
      )}

      {analysis.riskWarnings.length ? (
        <div>
          <p className="mb-1 text-xs font-medium text-content-secondary">Risk warnings</p>
          <ul className="list-inside list-disc space-y-0.5 text-2xs text-content-secondary">
            {analysis.riskWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex items-center justify-between border-t border-line-soft pt-3 text-2xs text-content-muted">
        <span>Data: {analysis.dataFresh ? 'fresh' : 'possibly stale'}</span>
        <span>Updated {formatRelativeTime(analysis.dataTimestamp)}</span>
      </div>
    </Card>
  );
}
