import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RiskNotice } from '@/components/ui/alert';
import { JsonLd } from '@/components/seo/json-ld';
import { DEFAULT_PLANS, formatPlanPrice, periodLabel } from '@/constants/plans';
import { APP_NAME } from '@/constants/app';
import { buildMetadata, pricingProductJsonLd } from '@/lib/seo';
import { cn } from '@/lib/utils';

export const metadata: Metadata = buildMetadata({
  title: 'Pricing — Monthly, Quarterly & Annual Premium Plans',
  description: `Compare monthly, quarterly and annual premium plans for ${APP_NAME}. One subscription unlocks the full trading calculator, market analysis and risk management platform.`,
  path: '/pricing',
  keywords: [
    'trading tool pricing',
    'trading calculator subscription',
    'premium trading app plans',
    'monthly trading tools',
    'annual trading subscription',
  ],
});

export default function PricingPage() {
  const plans = DEFAULT_PLANS.filter((p) => p.active).sort((a, b) => a.order - b.order);

  return (
    <div className="container-app py-8">
      <JsonLd data={pricingProductJsonLd()} />
      <h1 className="text-2xl font-semibold tracking-tight">Premium plans</h1>
      <p className="mt-2 max-w-xl text-sm text-content-secondary">
        One subscription unlocks the full platform. Prices are configurable by the administrator and shown in Nigerian
        Naira by default.
      </p>

      <div className="mt-6 space-y-3">
        {plans.map((plan) => (
          <Card key={plan.id} className={cn('p-4', plan.period === 'annual' && 'border-premium/40')}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold">{plan.name}</h2>
                  {plan.period === 'annual' ? <Badge tone="premium">Best value</Badge> : null}
                </div>
                <p className="mt-1 text-2xs text-content-muted">{periodLabel(plan.period)}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold tabular-nums">{formatPlanPrice(plan)}</p>
                <p className="text-2xs text-content-muted">{plan.durationDays} days</p>
              </div>
            </div>

            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-xs text-content-secondary">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-long" />
                  {f}
                </li>
              ))}
            </ul>

            <Link href="/register" className="mt-4 block">
              <Button fullWidth variant={plan.period === 'annual' ? 'premium' : 'primary'}>
                Choose {plan.name}
              </Button>
            </Link>
          </Card>
        ))}
      </div>

      <div className="mt-6">
        <RiskNotice>
          Subscriptions grant access to informational tools only. They are not an investment product and do not guarantee
          trading profits. See the refund policy and risk disclosure for details.
        </RiskNotice>
      </div>

      <Card className="mt-6 p-4">
        <h2 className="text-sm font-semibold">Renewals &amp; expiry</h2>
        <p className="mt-1 text-xs leading-relaxed text-content-secondary">
          Plans are non-recurring by default: you are never charged again automatically unless you explicitly set up a
          recurring agreement with the payment provider. When a subscription expires, premium access ends but your account
          and renewal options remain available.
        </p>
      </Card>
    </div>
  );
}
