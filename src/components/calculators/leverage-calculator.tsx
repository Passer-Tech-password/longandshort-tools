'use client';

import { useMemo, useState } from 'react';
import { Card, Stat } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Alert, RiskNotice } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { InstrumentSelect } from './instrument-select';
import { calculateLeverage } from '@/engines/leverage';
import { getInstrument } from '@/engines/instruments';
import { formatCurrency, formatPercent, formatPrice, formatQuantity } from '@/engines/format';
import type { MarginMode } from '@/types/market';

const CURRENCIES = ['USD', 'NGN', 'EUR', 'GBP', 'JPY', 'USDT'];

export function LeverageCalculator() {
  const [symbol, setSymbol] = useState('BTCUSDT.PERP');
  const [entry, setEntry] = useState('');
  const [quantity, setQuantity] = useState('');
  const [leverage, setLeverage] = useState('10');
  const [marginMode, setMarginMode] = useState<MarginMode>('isolated');
  const [balance, setBalance] = useState('1000');
  const [currency, setCurrency] = useState('USD');

  const spec = getInstrument(symbol);

  const result = useMemo(
    () =>
      calculateLeverage({
        entryPrice: Number(entry) || 0,
        quantity: Number(quantity) || 0,
        leverage: Number(leverage) || 1,
        marginMode,
        accountBalance: Number(balance) || 0,
        spec,
      }),
    [entry, quantity, leverage, marginMode, balance, spec]
  );

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-4">
        <InstrumentSelect value={symbol} onChange={setSymbol} />

        <div className="grid grid-cols-2 gap-3">
          <Field label="Entry price" required>
            <Input type="number" inputMode="decimal" step="any" value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="0.00" />
          </Field>
          <Field label="Quantity" required hint={spec ? `Min ${spec.minQuantity}` : undefined}>
            <Input type="number" inputMode="decimal" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="0.00" />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Leverage" hint={spec ? `Max ${spec.maxLeverage}×` : undefined}>
            <Input type="number" inputMode="decimal" step="any" value={leverage} onChange={(e) => setLeverage(e.target.value)} suffix="×" />
          </Field>
          <Field label="Account balance">
            <Input type="number" inputMode="decimal" step="any" value={balance} onChange={(e) => setBalance(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Margin mode">
            <SegmentedControl<MarginMode>
              ariaLabel="Margin mode"
              size="sm"
              value={marginMode}
              onChange={setMarginMode}
              options={[
                { value: 'isolated', label: 'Isolated' },
                { value: 'cross', label: 'Cross' },
              ]}
            />
          </Field>
          <Field label="Display currency">
            <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Margin requirements</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Stat label="Notional exposure" value={formatCurrency(result.notionalExposure, currency)} />
          <Stat label="Initial margin" value={formatCurrency(result.initialMargin, currency)} />
          <Stat label="Maintenance margin" value={result.maintenanceMargin !== undefined ? formatCurrency(result.maintenanceMargin, currency) : '—'} />
          <Stat label="Effective leverage" value={`${result.effectiveLeverage}×`} />
          <Stat
            label="Margin utilization"
            value={formatPercent(result.marginUtilization)}
            tone={result.marginUtilization > 100 ? 'short' : 'default'}
          />
          <Stat
            label="Est. liquidation"
            value={result.liquidationPrice !== undefined ? formatPrice(result.liquidationPrice, spec?.pricePrecision ?? 2) : 'Unavailable'}
            hint={result.liquidationIsEstimate ? 'Estimate' : undefined}
            tone={result.liquidationPrice !== undefined ? 'premium' : 'default'}
          />
        </div>

        {result.liquidationPrice === undefined ? (
          <Alert tone="info" className="mt-3">
            {result.liquidationSupported
              ? 'Cross-margin liquidation cannot be estimated without full account and position data.'
              : 'A precise liquidation price is unavailable for this instrument without exchange-specific margin rules.'}
          </Alert>
        ) : (
          <Alert tone="warning" className="mt-3" title="Estimate only">
            Liquidation assumes isolated margin, no funding payments and a constant maintenance margin rate. Your venue’s
            figure may differ.
          </Alert>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="muted">{spec?.name ?? symbol}</Badge>
          <Badge tone="muted">{formatQuantity(Number(quantity) || 0, spec?.quantityPrecision ?? 4)} units</Badge>
        </div>

        <RiskNotice className="mt-4" />
      </Card>
    </div>
  );
}
