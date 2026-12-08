'use client';

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, X } from 'lucide-react';
import { Card, Stat } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { InstrumentSelect } from '@/components/calculators/instrument-select';
import { useJournal } from '@/hooks/use-user-data';
import { getInstrument, isInverseContract } from '@/engines/instruments';
import { grossPerUnit } from '@/engines/position';
import { formatCurrency, formatNumber, formatPrice, formatRatio } from '@/engines/format';
import type { JournalTrade } from '@/types/user';
import type { TradeDirection } from '@/types/trading';

const schema = z
  .object({
    symbol: z.string().min(1, 'Choose an instrument.'),
    direction: z.enum(['long', 'short']),
    status: z.enum(['open', 'closed']),
    entryPrice: z.coerce.number().positive('Enter the entry price.'),
    stopPrice: z.string().optional(),
    takeProfitPrice: z.string().optional(),
    quantity: z.coerce.number().positive('Enter a quantity.'),
    leverage: z.coerce.number().min(1, 'Leverage must be at least 1.'),
    fees: z.coerce.number().min(0, 'Fees cannot be negative.'),
    exitPrice: z.string().optional(),
    notes: z.string().max(2000).optional(),
    tags: z.string().max(200).optional(),
  })
  .refine((v) => v.status === 'open' || (v.exitPrice && Number(v.exitPrice) > 0), {
    path: ['exitPrice'],
    message: 'A closed trade needs an exit price.',
  });

type FormValues = z.infer<typeof schema>;

function toNumber(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

/** Realized P&L for a closed trade, using the instrument's P&L model. */
function realizedPnl(trade: JournalTrade): number | undefined {
  if (trade.status !== 'closed' || trade.exitPrice === undefined) return trade.realizedPnl;
  const spec = getInstrument(trade.symbol);
  const inverse = spec ? isInverseContract(spec) : false;
  const multiplier = spec?.contractMultiplier ?? 1;
  const gross = grossPerUnit(inverse, trade.direction, trade.entryPrice, trade.exitPrice, multiplier) * trade.quantity;
  return gross - (trade.fees ?? 0);
}

export function JournalView() {
  const { trades, loading, error, refresh, add, remove, mode } = useJournal();
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      symbol: 'BTCUSDT.PERP',
      direction: 'long',
      status: 'open',
      quantity: 0.1,
      leverage: 10,
      fees: 0,
    },
  });

  const direction = watch('direction');
  const status = watch('status');
  const symbol = watch('symbol');

  const stats = useMemo(() => {
    const closed = trades.filter((t) => t.status === 'closed');
    const withPnl = closed.map((t) => ({ t, pnl: realizedPnl(t) ?? 0 }));
    const net = withPnl.reduce((sum, x) => sum + x.pnl, 0);
    const wins = withPnl.filter((x) => x.pnl > 0).length;
    const winRate = withPnl.length ? (wins / withPnl.length) * 100 : 0;
    const avgRr = trades.length
      ? trades.reduce((sum, t) => sum + (t.riskReward ?? 0), 0) / trades.filter((t) => t.riskReward).length || 0
      : 0;
    return { total: trades.length, closed: closed.length, net, winRate, avgRr };
  }, [trades]);

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    const spec = getInstrument(values.symbol);
    const entryPrice = values.entryPrice;
    const stopPrice = toNumber(values.stopPrice);
    const takeProfitPrice = toNumber(values.takeProfitPrice);
    const exitPrice = toNumber(values.exitPrice);
    const now = Date.now();

    const stopDistance = stopPrice !== undefined ? Math.abs(entryPrice - stopPrice) : undefined;
    const tpDistance = takeProfitPrice !== undefined ? Math.abs(takeProfitPrice - entryPrice) : undefined;
    const riskReward = stopDistance && tpDistance ? tpDistance / stopDistance : undefined;

    try {
      await add({
        symbol: values.symbol,
        category: spec?.category ?? 'crypto-futures-linear',
        direction: values.direction as TradeDirection,
        status: values.status,
        entryPrice,
        stopPrice,
        takeProfitPrice,
        quantity: values.quantity,
        leverage: values.leverage,
        fees: values.fees,
        exitPrice,
        riskReward,
        openedAt: now,
        closedAt: values.status === 'closed' ? now : undefined,
        notes: values.notes?.trim() || undefined,
        tags: values.tags
          ? values.tags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : undefined,
      });
      reset({
        symbol: values.symbol,
        direction: values.direction,
        status: 'open',
        quantity: values.quantity,
        leverage: values.leverage,
        fees: 0,
        entryPrice: undefined as unknown as number,
        stopPrice: '',
        takeProfitPrice: '',
        exitPrice: '',
        notes: '',
        tags: '',
      });
      setShowForm(false);
    } catch {
      setFormError('Could not save the trade. Please try again.');
    }
  };

  return (
    <div className="space-y-4">
      {mode === 'demo' ? (
        <Alert tone="info" title="Demo mode">
          Your journal is stored only in this browser because Firebase is not configured. Configure Firebase to sync
          your trades securely across devices.
        </Alert>
      ) : null}

      <Card className="p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Trades" value={formatNumber(stats.total, 0)} />
          <Stat label="Closed" value={formatNumber(stats.closed, 0)} />
          <Stat label="Net P&L" value={formatCurrency(stats.net)} tone={stats.net >= 0 ? 'long' : 'short'} />
          <Stat label="Win rate" value={`${formatNumber(stats.winRate, 1)}%`} />
        </div>
      </Card>

      <Button
        fullWidth
        variant={showForm ? 'secondary' : 'primary'}
        leftIcon={showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        onClick={() => setShowForm((v) => !v)}
      >
        {showForm ? 'Close form' : 'Log a trade'}
      </Button>

      {showForm ? (
        <Card className="p-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {formError ? <Alert tone="danger">{formError}</Alert> : null}

            <InstrumentSelect value={symbol} onChange={(s) => setValue('symbol', s)} />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="mb-1.5 text-xs font-medium text-content-secondary">Direction</p>
                <SegmentedControl
                  value={direction}
                  onChange={(v) => setValue('direction', v)}
                  options={[
                    { value: 'long', label: 'LONG', tone: 'long' },
                    { value: 'short', label: 'SHORT', tone: 'short' },
                  ]}
                />
              </div>
              <Field label="Status">
                <Select {...register('status')}>
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Entry price" required error={errors.entryPrice?.message}>
                <Input type="number" inputMode="decimal" invalid={Boolean(errors.entryPrice)} {...register('entryPrice')} />
              </Field>
              <Field label="Quantity" required error={errors.quantity?.message}>
                <Input type="number" inputMode="decimal" invalid={Boolean(errors.quantity)} {...register('quantity')} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Stop price" error={errors.stopPrice?.message}>
                <Input type="number" inputMode="decimal" {...register('stopPrice')} />
              </Field>
              <Field label="Take-profit price" error={errors.takeProfitPrice?.message}>
                <Input type="number" inputMode="decimal" {...register('takeProfitPrice')} />
              </Field>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Field label="Leverage" error={errors.leverage?.message}>
                <Input type="number" inputMode="numeric" invalid={Boolean(errors.leverage)} {...register('leverage')} />
              </Field>
              <Field label="Fees" error={errors.fees?.message}>
                <Input type="number" inputMode="decimal" invalid={Boolean(errors.fees)} {...register('fees')} />
              </Field>
              <Field label="Exit price" error={errors.exitPrice?.message} hint={status === 'closed' ? 'Required' : 'If closed'}>
                <Input type="number" inputMode="decimal" invalid={Boolean(errors.exitPrice)} {...register('exitPrice')} />
              </Field>
            </div>

            <Field label="Notes">
              <Textarea rows={3} placeholder="What was the setup? What did you learn?" {...register('notes')} />
            </Field>

            <Field label="Tags" hint="Comma separated, e.g. breakout, reversal">
              <Input placeholder="breakout, news" {...register('tags')} />
            </Field>

            <Button type="submit" fullWidth loading={isSubmitting}>
              Save trade
            </Button>
          </form>
        </Card>
      ) : null}

      {loading ? (
        <Card className="p-4">
          <LoadingState lines={4} />
        </Card>
      ) : error ? (
        <ErrorState title="Journal unavailable" description={error} onRetry={() => void refresh()} />
      ) : trades.length === 0 ? (
        <EmptyState title="No trades logged yet" description="Log your first trade to start building a performance record." />
      ) : (
        <div className="space-y-2">
          {trades.map((trade) => {
            const pnl = realizedPnl(trade);
            const spec = getInstrument(trade.symbol);
            return (
              <Card key={trade.id} className="p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{trade.symbol}</span>
                      <Badge tone={trade.direction === 'long' ? 'long' : 'short'}>{trade.direction.toUpperCase()}</Badge>
                      <Badge tone={trade.status === 'open' ? 'info' : 'muted'}>{trade.status}</Badge>
                    </div>
                    <p className="mt-1 text-2xs text-content-muted">
                      Entry {formatPrice(trade.entryPrice, spec?.pricePrecision ?? 2)} · Qty{' '}
                      {formatNumber(trade.quantity, spec?.quantityPrecision ?? 4)}
                      {trade.exitPrice !== undefined ? ` · Exit ${formatPrice(trade.exitPrice, spec?.pricePrecision ?? 2)}` : ''}
                    </p>
                    {trade.riskReward ? <p className="text-2xs text-content-muted">Planned R:R {formatRatio(trade.riskReward)}</p> : null}
                    {trade.notes ? <p className="mt-1 line-clamp-2 text-2xs text-content-secondary">{trade.notes}</p> : null}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {pnl !== undefined ? (
                      <span className={`text-sm font-semibold tabular-nums ${pnl >= 0 ? 'text-long' : 'text-short'}`}>
                        {formatCurrency(pnl)}
                      </span>
                    ) : (
                      <span className="text-2xs text-content-muted">Open</span>
                    )}
                    <button
                      type="button"
                      aria-label="Delete trade"
                      onClick={() => void remove(trade.id)}
                      className="focus-ring rounded-lg p-1.5 text-content-muted hover:text-short"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
