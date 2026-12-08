'use client';

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BellRing, Plus, Trash2, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Field, Input, Select } from '@/components/ui/field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { Switch } from '@/components/ui/switch';
import { InstrumentSelect } from '@/components/calculators/instrument-select';
import { useAlerts } from '@/hooks/use-user-data';
import { useQuotes } from '@/hooks/use-market-data';
import { getInstrument } from '@/engines/instruments';
import { formatPrice, formatRelativeTime } from '@/engines/format';

const schema = z.object({
  symbol: z.string().min(1, 'Choose an instrument.'),
  type: z.enum(['price-above', 'price-below']),
  targetPrice: z.coerce.number().positive('Enter a target price.'),
  note: z.string().max(200).optional(),
});

type FormValues = z.infer<typeof schema>;

const TYPE_LABEL: Record<string, string> = {
  'price-above': 'Rises above',
  'price-below': 'Falls below',
  support: 'Support',
  resistance: 'Resistance',
};

export function AlertsView() {
  const { alerts, loading, error, refresh, add, update, remove, mode } = useAlerts();
  const [showForm, setShowForm] = useState(false);

  const symbols = useMemo(() => Array.from(new Set(alerts.map((a) => a.symbol))), [alerts]);
  const { data: quotes } = useQuotes(symbols, 30_000);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { symbol: 'BTCUSDT.PERP', type: 'price-above' },
  });

  const symbol = watch('symbol');

  const onSubmit = async (values: FormValues) => {
    await add({ symbol: values.symbol, type: values.type, targetPrice: values.targetPrice, active: true, note: values.note?.trim() || undefined });
    reset({ symbol: values.symbol, type: values.type, targetPrice: undefined as unknown as number, note: '' });
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      {mode === 'demo' ? (
        <Alert tone="info" title="Demo mode">
          Alerts are stored only in this browser while Firebase is not configured. Delivery also requires the alerts
          Cloud Function to be deployed.
        </Alert>
      ) : (
        <Alert tone="info" title="How delivery works">
          Alerts are evaluated server-side by the alerts Cloud Function, which sends a push notification when a target
          is crossed. No price is invented — evaluation uses the same live market data as the rest of the app.
        </Alert>
      )}

      <Button
        fullWidth
        variant={showForm ? 'secondary' : 'primary'}
        leftIcon={showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        onClick={() => setShowForm((v) => !v)}
      >
        {showForm ? 'Close form' : 'Create alert'}
      </Button>

      {showForm ? (
        <Card className="p-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <InstrumentSelect value={symbol} onChange={(s) => setValue('symbol', s)} />

            <Field label="Condition" error={errors.type?.message}>
              <Select {...register('type')}>
                <option value="price-above">Rises above target</option>
                <option value="price-below">Falls below target</option>
              </Select>
            </Field>

            <Field label="Target price" required error={errors.targetPrice?.message}>
              <Input type="number" inputMode="decimal" invalid={Boolean(errors.targetPrice)} {...register('targetPrice')} />
            </Field>

            <Field label="Note" error={errors.note?.message}>
              <Input placeholder="Why this level matters" {...register('note')} />
            </Field>

            <Button type="submit" fullWidth loading={isSubmitting}>
              Save alert
            </Button>
          </form>
        </Card>
      ) : null}

      {loading ? (
        <Card className="p-4">
          <LoadingState lines={3} />
        </Card>
      ) : error ? (
        <ErrorState title="Alerts unavailable" description={error} onRetry={() => void refresh()} />
      ) : alerts.length === 0 ? (
        <EmptyState title="No alerts yet" description="Create an alert to be notified when a price reaches your level." icon={<BellRing className="h-6 w-6" />} />
      ) : (
        <div className="space-y-2">
          {alerts.map((alert) => {
            const spec = getInstrument(alert.symbol);
            const quote = quotes[alert.symbol]?.quote;
            const distance =
              quote && alert.targetPrice ? ((alert.targetPrice - quote.price) / quote.price) * 100 : undefined;
            return (
              <Card key={alert.id} className="p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{alert.symbol}</span>
                      <Badge tone={alert.type === 'price-above' ? 'long' : 'short'}>{TYPE_LABEL[alert.type]}</Badge>
                      {alert.triggeredAt ? <Badge tone="premium">Triggered</Badge> : null}
                    </div>
                    <p className="mt-1 text-2xs text-content-muted">
                      Target {formatPrice(alert.targetPrice, spec?.pricePrecision ?? 2)}
                      {quote ? ` · Now ${formatPrice(quote.price, spec?.pricePrecision ?? 2)}` : ''}
                      {distance !== undefined ? ` · ${distance >= 0 ? '+' : ''}${distance.toFixed(2)}% to target` : ''}
                    </p>
                    {alert.note ? <p className="text-2xs text-content-secondary">{alert.note}</p> : null}
                    <p className="mt-1 text-2xs text-content-muted">Created {formatRelativeTime(alert.createdAt)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Switch checked={alert.active} onChange={(v) => void update(alert.id, { active: v })} label="Active" />
                    <button
                      type="button"
                      aria-label="Delete alert"
                      onClick={() => void remove(alert.id)}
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
