'use client';

import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Switch } from '@/components/ui/switch';
import { InstrumentSelect } from './instrument-select';
import { PositionResultPanel } from './position-result-panel';
import { calculatePosition } from '@/engines/position';
import { getInstrument, INSTRUMENTS } from '@/engines/instruments';
import { RISK_PRESETS } from '@/engines/position-sizing';
import type { MarketCategory, MarginMode } from '@/types/market';
import type { TradeDirection } from '@/types/trading';

const CURRENCIES = ['USD', 'NGN', 'EUR', 'GBP', 'JPY', 'USDT'];

interface FormState {
  symbol: string;
  entryPrice: string;
  stopPrice: string;
  takeProfitPrice: string;
  accountBalance: string;
  accountCurrency: string;
  riskPercent: string;
  leverage: string;
  marginMode: MarginMode;
  slippagePercent: string;
  flatFee: string;
  quantity: string;
  conversionRate: string;
}

const DEFAULT_SYMBOL = 'BTCUSDT.PERP';

function initialState(direction: TradeDirection): FormState {
  const spec = getInstrument(DEFAULT_SYMBOL);
  return {
    symbol: DEFAULT_SYMBOL,
    entryPrice: '',
    stopPrice: '',
    takeProfitPrice: '',
    accountBalance: '1000',
    accountCurrency: 'USD',
    riskPercent: '1',
    leverage: String(spec?.defaultLeverage ?? 1),
    marginMode: 'isolated',
    slippagePercent: '0',
    flatFee: '',
    quantity: '',
    conversionRate: '1',
  };
}

const num = (v: string): number | undefined => {
  if (v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/**
 * Shared LONG / SHORT calculator. Both directions run through the same
 * centralised engine — only the `direction` flag differs.
 */
export function PositionCalculator({ direction }: { direction: TradeDirection }) {
  const [form, setForm] = useState<FormState>(() => initialState(direction));
  const [manualQuantity, setManualQuantity] = useState(false);

  const spec = getInstrument(form.symbol);

  const result = useMemo(
    () =>
      calculatePosition({
        category: (spec?.category ?? 'crypto-futures-linear') as MarketCategory,
        symbol: form.symbol,
        direction,
        entryPrice: num(form.entryPrice) ?? 0,
        stopPrice: num(form.stopPrice) ?? 0,
        takeProfitPrice: num(form.takeProfitPrice),
        accountBalance: num(form.accountBalance) ?? 0,
        accountCurrency: form.accountCurrency,
        riskPercent: num(form.riskPercent) ?? 0,
        leverage: num(form.leverage) ?? 1,
        marginMode: form.marginMode,
        quantity: manualQuantity ? num(form.quantity) : undefined,
        conversionRate: num(form.conversionRate),
        slippagePercent: num(form.slippagePercent),
        flatFee: num(form.flatFee),
      }),
    [form, direction, spec, manualQuantity]
  );

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onSymbolChange = (symbol: string) => {
    const next = getInstrument(symbol);
    setForm((f) => ({ ...f, symbol, leverage: String(next?.defaultLeverage ?? f.leverage) }));
  };

  const reset = () => {
    setForm(initialState(direction));
    setManualQuantity(false);
  };

  const accent = direction === 'long' ? 'text-long' : 'text-short';

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className={`text-sm font-semibold ${accent}`}>
            {direction === 'long' ? 'LONG position inputs' : 'SHORT position inputs'}
          </h2>
          <Button variant="ghost" size="sm" onClick={reset} leftIcon={<RotateCcw className="h-3.5 w-3.5" />}>
            Reset
          </Button>
        </div>

        <div className="space-y-4">
          <InstrumentSelect value={form.symbol} onChange={onSymbolChange} />

          <div className="grid grid-cols-2 gap-3">
            <Field label="Entry price" required>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="0.00"
                value={form.entryPrice}
                onChange={(e) => set('entryPrice', e.target.value)}
              />
            </Field>
            <Field label="Stop-loss" required hint={direction === 'long' ? 'Below entry' : 'Above entry'}>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="0.00"
                value={form.stopPrice}
                onChange={(e) => set('stopPrice', e.target.value)}
              />
            </Field>
          </div>

          <Field label="Take-profit" hint={direction === 'long' ? 'Optional · above entry' : 'Optional · below entry'}>
            <Input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="Optional"
              value={form.takeProfitPrice}
              onChange={(e) => set('takeProfitPrice', e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Account balance" required>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                value={form.accountBalance}
                onChange={(e) => set('accountBalance', e.target.value)}
              />
            </Field>
            <Field label="Currency">
              <Select value={form.accountCurrency} onChange={(e) => set('accountCurrency', e.target.value)}>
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
                  onClick={() => set('riskPercent', String(p))}
                  className={`focus-ring h-9 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    Number(form.riskPercent) === p
                      ? 'border-long bg-long/15 text-long'
                      : 'border-line text-content-secondary hover:bg-base-raised'
                  }`}
                >
                  {p}%
                </button>
              ))}
              <div className="w-20">
                <Input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={form.riskPercent}
                  onChange={(e) => set('riskPercent', e.target.value)}
                  suffix="%"
                  aria-label="Custom risk percent"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Leverage" hint={spec ? `Max ${spec.maxLeverage}×` : undefined}>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                value={form.leverage}
                onChange={(e) => set('leverage', e.target.value)}
                suffix="×"
              />
            </Field>
            <Field label="Margin mode">
              <SegmentedControl<MarginMode>
                ariaLabel="Margin mode"
                value={form.marginMode}
                onChange={(v) => set('marginMode', v)}
                size="sm"
                options={[
                  { value: 'isolated', label: 'Isolated' },
                  { value: 'cross', label: 'Cross' },
                ]}
              />
            </Field>
          </div>

          <Switch
            checked={manualQuantity}
            onChange={(v) => {
              setManualQuantity(v);
              if (v && !form.quantity) set('quantity', '');
            }}
            label="Set quantity manually"
            description="Off = derive the position size from your risk budget."
          />

          {manualQuantity ? (
            <Field label="Quantity" hint={spec ? `Min ${spec.minQuantity} · step ${spec.quantityStep}` : undefined}>
              <Input
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="e.g. 0.1"
                value={form.quantity}
                onChange={(e) => set('quantity', e.target.value)}
              />
            </Field>
          ) : null}

          <details className="rounded-xl border border-line-soft bg-base-soft/40 p-3">
            <summary className="cursor-pointer text-xs font-medium text-content-secondary">
              Advanced (fees, slippage, conversion)
            </summary>
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Slippage" hint="% of price">
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={form.slippagePercent}
                    onChange={(e) => set('slippagePercent', e.target.value)}
                    suffix="%"
                  />
                </Field>
                <Field label="Flat fee / side" hint="Overrides % model">
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    placeholder="0.00"
                    value={form.flatFee}
                    onChange={(e) => set('flatFee', e.target.value)}
                  />
                </Field>
              </div>
              <Field label="P&L conversion rate" hint={`Multiply instrument P&L into ${form.accountCurrency}`}>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={form.conversionRate}
                  onChange={(e) => set('conversionRate', e.target.value)}
                />
              </Field>
              {spec ? (
                <p className="text-2xs text-content-muted">
                  {spec.name} · contract multiplier {spec.contractMultiplier} · fees{' '}
                  {spec.feeModel === 'percentage' ? `${spec.takerFeeRate * 100}%` : `flat ${spec.takerFeeRate}`}
                  {spec.assumptions?.length ? ` · ${spec.assumptions.join(' ')}` : ''}
                </p>
              ) : null}
            </div>
          </details>
        </div>
      </Card>

      <PositionResultPanel result={result} accountCurrency={form.accountCurrency} />
    </div>
  );
}

export { INSTRUMENTS };
