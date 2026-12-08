'use client';

import { useMemo, useState } from 'react';
import { Card, Stat } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Badge } from '@/components/ui/badge';
import { RiskNotice } from '@/components/ui/alert';
import { InstrumentSelect } from './instrument-select';
import { IssueList } from './issue-list';
import { calculatePositionSizing, RISK_PRESETS } from '@/engines/position-sizing';
import { getInstrument } from '@/engines/instruments';
import { formatCurrency, formatPercent, formatPrice, formatQuantity } from '@/engines/format';
import type { MarketCategory } from '@/types/market';
import type { TradeDirection } from '@/types/trading';

const CURRENCIES = ['USD', 'NGN', 'EUR', 'GBP', 'JPY', 'USDT'];

export function PositionSizingCalculator() {
  const [symbol, setSymbol] = useState('BTCUSDT.PERP');
  const [direction, setDirection] = useState<TradeDirection>('long');
  const [entry, setEntry] = useState('');
  const [stop, setStop] = useState('');
  const [balance, setBalance] = useState('1000');
  const [currency, setCurrency] = useState('USD');
  const [risk, setRisk] = useState('1');

  const spec = getInstrument(symbol);

  const result = useMemo(
    () =>
      calculatePositionSizing({
        category: (spec?.category ?? 'crypto-futures-linear') as MarketCategory,
        symbol,
        direction,
        entryPrice: Number(entry) || 0,
        stopPrice: Number(stop) || 0,
        accountBalance: Number(balance) || 0,
        accountCurrency: currency,
        riskPercent: Number(risk) || 0,
      }),
    [symbol, direction, entry, stop, balance, currency, risk, spec]
  );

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
          <Field label="Stop-loss" required hint={direction === 'long' ? 'Below entry' : 'Above entry'}>
            <Input type="number" inputMode="decimal" step="any" value={stop} onChange={(e) => setStop(e.target.value)} placeholder="0.00" />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Account balance" required>
            <Input type="number" inputMode="decimal" step="any" value={balance} onChange={(e) => setBalance(e.target.value)} />
          </Field>
          <Field label="Currency">
            <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-content-secondary">Risk per trade</p>
          <div className="flex flex-wrap gap-2">
            {RISK_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setRisk(String(p))}
                className={`focus-ring h-9 rounded-lg border px-3 text-xs font-medium ${
                  Number(risk) === p ? 'border-long bg-long/15 text-long' : 'border-line text-content-secondary hover:bg-base-raised'
                }`}
              >
                {p}%
              </button>
            ))}
            <div className="w-20">
              <Input type="number" inputMode="decimal" step="any" value={risk} onChange={(e) => setRisk(e.target.value)} suffix="%" />
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Position size</h2>
          {result.valid ? <Badge tone="long">Computed</Badge> : <Badge tone="muted">Incomplete</Badge>}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Stat
            label="Position size"
            value={formatQuantity(result.positionSize, spec?.quantityPrecision ?? 4)}
            hint={spec ? `${spec.symbol} units` : undefined}
          />
          <Stat label="Risk budget" value={formatCurrency(result.riskBudget, currency)} />
          <Stat label="Notional" value={formatCurrency(result.notionalExposure, currency)} />
          <Stat label="Required margin" value={formatCurrency(result.requiredMargin, currency)} />
          <Stat label="Estimated fees" value={formatCurrency(result.estimatedFees, currency)} />
          <Stat
            label="Account exposed"
            value={formatPercent(result.accountExposedPercent)}
            tone={result.accountExposedPercent > 50 ? 'short' : 'default'}
          />
        </div>

        <div className="mt-3 rounded-xl border border-line-soft bg-base-soft/50 p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-content-secondary">Stop distance</span>
            <span className="tabular-nums">{formatPrice(result.stopDistance, spec?.pricePrecision ?? 2)}</span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-content-secondary">Max acceptable loss</span>
            <span className="tabular-nums text-short">{formatCurrency(result.maxAcceptableLoss, currency)}</span>
          </div>
        </div>

        <IssueList issues={result.issues} className="mt-3" />
        <RiskNotice className="mt-4">
          Size is derived from your risk budget and the stop distance. It is an estimate — verify against your venue’s
          minimum order size and fees.
        </RiskNotice>
      </Card>
    </div>
  );
}
