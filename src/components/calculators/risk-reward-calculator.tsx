'use client';

import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Card, Stat } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { RiskNotice } from '@/components/ui/alert';
import { InstrumentSelect } from './instrument-select';
import { IssueList } from './issue-list';
import { calculateRiskReward, RR_PRESETS } from '@/engines/risk-reward';
import { getInstrument } from '@/engines/instruments';
import { formatCurrency, formatPrice } from '@/engines/format';
import type { RiskRewardTarget } from '@/types/trading';
import type { TradeDirection } from '@/types/trading';

interface TargetRow extends RiskRewardTarget {
  id: number;
}

let nextId = 2;

export function RiskRewardCalculator() {
  const [symbol, setSymbol] = useState('BTCUSDT.PERP');
  const [direction, setDirection] = useState<TradeDirection>('long');
  const [entry, setEntry] = useState('');
  const [stop, setStop] = useState('');
  const [riskAmount, setRiskAmount] = useState('100');
  const [targets, setTargets] = useState<TargetRow[]>([{ id: 1, label: 'TP1', price: 0, closePercent: 100 }]);

  const spec = getInstrument(symbol);
  const precision = spec?.pricePrecision ?? 2;

  const result = useMemo(
    () =>
      calculateRiskReward({
        direction,
        entryPrice: Number(entry) || 0,
        stopPrice: Number(stop) || 0,
        riskAmount: Number(riskAmount) || undefined,
        contractMultiplier: spec?.contractMultiplier ?? 1,
        targets: targets.map((t) => ({ label: t.label, price: t.price, closePercent: t.closePercent })),
      }),
    [direction, entry, stop, riskAmount, targets, spec]
  );

  const updateTarget = (id: number, patch: Partial<TargetRow>) =>
    setTargets((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const addTarget = () =>
    setTargets((rows) => [...rows, { id: nextId++, label: `TP${rows.length + 1}`, price: 0, closePercent: 0 }]);

  const removeTarget = (id: number) => setTargets((rows) => rows.filter((r) => r.id !== id));

  const applyRatio = (ratio: number) => {
    const entryN = Number(entry);
    const stopN = Number(stop);
    if (!entryN || !stopN) return;
    const dist = Math.abs(entryN - stopN) * ratio;
    const price = direction === 'long' ? entryN + dist : entryN - dist;
    updateTarget(targets[0].id, { price: Number(price.toFixed(precision)) });
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-4">
        <InstrumentSelect value={symbol} onChange={setSymbol} />

        <SegmentedControl<TradeDirection>
          ariaLabel="Direction"
          value={direction}
          onChange={setDirection}
          options={[
            { value: 'long', label: 'LONG', tone: 'long' },
            { value: 'short', label: 'SHORT', tone: 'short' },
          ]}
        />

        <div className="grid grid-cols-2 gap-3">
          <Field label="Entry price" required>
            <Input type="number" inputMode="decimal" step="any" value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="0.00" />
          </Field>
          <Field label="Stop-loss" required>
            <Input type="number" inputMode="decimal" step="any" value={stop} onChange={(e) => setStop(e.target.value)} placeholder="0.00" />
          </Field>
        </div>

        <Field label="Risk amount" hint="Absolute amount at risk">
          <Input type="number" inputMode="decimal" step="any" value={riskAmount} onChange={(e) => setRiskAmount(e.target.value)} />
        </Field>

        <div>
          <p className="mb-1.5 text-xs font-medium text-content-secondary">Quick ratio → TP1 price</p>
          <div className="flex flex-wrap gap-2">
            {RR_PRESETS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => applyRatio(r)}
                className="focus-ring h-9 rounded-lg border border-line px-3 text-xs font-medium text-content-secondary hover:bg-base-raised"
              >
                1:{r}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Take-profit targets</h2>
          <Button variant="ghost" size="sm" onClick={addTarget} leftIcon={<Plus className="h-3.5 w-3.5" />}>
            Add
          </Button>
        </div>

        <div className="mt-3 space-y-3">
          {targets.map((t) => (
            <div key={t.id} className="rounded-xl border border-line-soft p-3">
              <div className="flex items-center justify-between">
                <input
                  value={t.label}
                  onChange={(e) => updateTarget(t.id, { label: e.target.value })}
                  className="w-24 rounded-md border border-line bg-base-soft px-2 py-1 text-xs"
                  aria-label="Target label"
                />
                {targets.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeTarget(t.id)}
                    aria-label="Remove target"
                    className="focus-ring rounded p-1 text-content-muted hover:text-short"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Field label="Price">
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={t.price || ''}
                    onChange={(e) => updateTarget(t.id, { price: Number(e.target.value) })}
                    placeholder="0.00"
                  />
                </Field>
                <Field label="Close %">
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={t.closePercent || ''}
                    onChange={(e) => updateTarget(t.id, { closePercent: Number(e.target.value) })}
                    suffix="%"
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Blended outcome</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Stat label="Risk / Reward" value={result.ratioLabel ?? '—'} tone="premium" />
          <Stat label="Break-even win rate" value={result.breakEvenWinRate !== undefined ? `${result.breakEvenWinRate}%` : '—'} />
          <Stat label="Risk per unit" value={formatPrice(result.riskPerUnit, precision)} />
          <Stat label="Weighted reward / unit" value={formatPrice(result.weightedRewardPerUnit, precision)} />
          <Stat label="Risk amount" value={result.riskAmount !== undefined ? formatCurrency(result.riskAmount) : '—'} tone="short" />
          <Stat label="Reward amount" value={result.rewardAmount !== undefined ? formatCurrency(result.rewardAmount) : '—'} tone="long" />
        </div>

        {result.targets.length ? (
          <div className="mt-3 space-y-1.5">
            {result.targets.map((t) => (
              <div key={t.label} className="flex items-center justify-between text-xs">
                <span className="text-content-secondary">
                  {t.label} @ {formatPrice(t.price, precision)} ({t.closePercent}%)
                </span>
                <span className="tabular-nums">
                  {t.rewardAmount !== undefined ? formatCurrency(t.rewardAmount) : formatPrice(t.rewardPerUnit, precision)}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        <IssueList issues={result.issues} className="mt-3" />
        <RiskNotice className="mt-4">
          Weighted reward assumes every target fills. Partial fills and slippage will change the realised result.
        </RiskNotice>
      </Card>
    </div>
  );
}
