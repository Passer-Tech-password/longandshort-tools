import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpenCheck,
  BrainCircuit,
  Calculator,
  CandlestickChart,
  Coins,
  Gauge,
  LineChart,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, Stat } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { JsonLd } from '@/components/seo/json-ld';
import { APP_DESCRIPTION, APP_NAME, RISK_DISCLAIMER } from '@/constants/app';
import { TOOL_LINKS } from '@/constants/navigation';
import { formatCurrency, formatPrice, formatRatio } from '@/engines/format';
import { calculateLong } from '@/engines/long-calculator';
import { buildMetadata, faqJsonLd, softwareApplicationJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Trading Calculators, Market Analysis & Risk Management',
  description: APP_DESCRIPTION,
  path: '/',
});

/**
 * Landing page (spec section 6).
 * The calculator preview values are computed live by the shared engine from the
 * example inputs shown — no prices are fabricated and no live data is implied.
 */
const example = calculateLong({
  category: 'crypto-futures-linear',
  symbol: 'BTCUSDT.PERP',
  entryPrice: 50000,
  stopPrice: 49000,
  takeProfitPrice: 52000,
  accountBalance: 10000,
  accountCurrency: 'USD',
  riskPercent: 1,
  leverage: 10,
  marginMode: 'isolated',
});

const features = [
  { icon: Calculator, title: 'Precision calculators', body: 'LONG and SHORT position tools with instrument-specific contract specifications.' },
  { icon: Gauge, title: 'Risk-first sizing', body: 'Size every position from a fixed risk budget instead of guessing.' },
  { icon: BrainCircuit, title: 'Grounded AI analysis', body: 'Analysis built on real market data and calculated indicators — never invented prices.' },
  { icon: CandlestickChart, title: 'Live charts', body: 'Interactive candlesticks with multiple timeframes and indicator overlays.' },
  { icon: BookOpenCheck, title: 'Trading journal', body: 'Record real trades and review genuine performance statistics.' },
  { icon: Bell, title: 'Alerts & notifications', body: 'Price and level alerts processed on the backend without duplicates.' },
];

const markets = [
  { icon: Coins, label: 'Crypto', detail: 'BTC, ETH, SOL & more' },
  { icon: LineChart, label: 'Forex', detail: 'EUR/USD, GBP/USD, USD/JPY' },
  { icon: Activity, label: 'Stocks', detail: 'AAPL, MSFT, NVDA, TSLA' },
  { icon: TrendingUp, label: 'Indices', detail: 'NASDAQ 100, S&P 500, Dow' },
  { icon: Wallet, label: 'Commodities', detail: 'Gold, Silver, Crude Oil' },
  { icon: CandlestickChart, label: 'Futures', detail: 'Exchange-listed contracts' },
];

const faqs = [
  { q: 'How are the calculations performed?', a: 'Every figure comes from one centralised, decimal-safe engine. Instrument adapters apply the correct contract multiplier, fee schedule and margin model for each asset class.' },
  { q: 'Is the analysis financial advice?', a: 'No. AI analysis and calculators are informational tools. They never execute trades and are not a guarantee of profit.' },
  { q: 'Where does market data come from?', a: 'From configurable licensed providers. The data source, last-updated time and live/delayed status are displayed for every quote.' },
  { q: 'Which devices are supported?', a: 'Smartphones and tablets only. Desktop and laptop access is restricted by design.' },
];

export default function LandingPage() {
  return (
    <>
      <JsonLd data={[softwareApplicationJsonLd(), faqJsonLd(faqs)]} />
      {/* Hero */}
      <section className="container-app pt-10 pb-8">
        <Badge tone="premium" className="mb-4">
          <Sparkles className="h-3 w-3" /> Premium trading intelligence
        </Badge>
        <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          Plan every trade with precision.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-content-secondary">
          {APP_NAME} is a premium trading calculator, market analysis, AI intelligence and risk management platform built
          for smartphones and tablets.
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/register" className="flex-1">
            <Button size="lg" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
              Create account
            </Button>
          </Link>
          <Link href="/login" className="flex-1">
            <Button size="lg" variant="outline" fullWidth>
              Log in
            </Button>
          </Link>
        </div>
        <div className="mt-4 flex items-center gap-2 text-2xs text-content-muted">
          <Smartphone className="h-3.5 w-3.5" />
          Designed for phones and tablets · installable as an app
        </div>
      </section>

      {/* Calculator previews */}
      <section id="tools" className="container-app pb-10">
        <h2 className="text-lg font-semibold">Two calculators, one engine</h2>
        <p className="mt-1 text-xs text-content-secondary">
          Live example computed by the shared calculation engine from the inputs below.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line-soft p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-long" />
                <span className="text-sm font-semibold text-long">LONG preview</span>
              </div>
              <Badge tone="long">BTCUSDT · 10×</Badge>
            </div>
            <div className="p-4">
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div><dt className="text-content-muted">Entry</dt><dd className="font-mono">{formatPrice(50000, 2)}</dd></div>
                <div><dt className="text-content-muted">Stop</dt><dd className="font-mono">{formatPrice(49000, 2)}</dd></div>
                <div><dt className="text-content-muted">Target</dt><dd className="font-mono">{formatPrice(52000, 2)}</dd></div>
                <div><dt className="text-content-muted">Account</dt><dd className="font-mono">{formatCurrency(10000, 'USD', 0)} · 1%</dd></div>
              </dl>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Stat label="Position size" value={`${example.positionSize} BTC`} />
                <Stat label="Risk" value={formatCurrency(example.riskBudget)} tone="short" />
                <Stat label="Net profit" value={formatCurrency(example.netProfit)} tone="long" />
                <Stat label="Risk / reward" value={formatRatio(example.riskRewardRatio)} />
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line-soft p-4">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-short" />
                <span className="text-sm font-semibold text-short">SHORT preview</span>
              </div>
              <Badge tone="short">Mirror logic</Badge>
            </div>
            <div className="p-4 text-xs text-content-secondary">
              <p className="leading-relaxed">
                The SHORT calculator uses the exact same engine with direction-aware validation: the stop sits above
                entry, the target below it, and P&amp;L, margin and fees mirror the LONG model precisely.
              </p>
              <ul className="mt-4 space-y-2">
                {['Notional exposure & initial margin', 'Gross and net P&L separation', 'Break-even including fees', 'Estimated liquidation (labelled)'].map((i) => (
                  <li key={i} className="flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-long" /> {i}
                  </li>
                ))}
              </ul>
              <Link href="/calculators" className="mt-4 inline-block">
                <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>Open the tools</Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container-app pb-10">
        <h2 className="text-lg font-semibold">Everything you need to trade deliberately</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-base-soft">
                  <Icon className="h-4 w-4 text-long" />
                </div>
                <p className="mt-3 text-sm font-medium">{f.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-content-secondary">{f.body}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Tools list */}
      <section className="container-app pb-10">
        <h2 className="text-lg font-semibold">The toolkit</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {TOOL_LINKS.map((t) => (
            <Link key={t.href} href={t.href} className="focus-ring rounded-2xl">
              <Card className="flex items-center gap-3 p-4 transition-colors hover:border-long/40">
                <Target className="h-5 w-5 shrink-0 text-long" />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{t.label}</p>
                  <p className="text-2xs text-content-secondary">{t.description}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* AI */}
      <section className="container-app pb-10">
        <Card className="overflow-hidden">
          <div className="border-b border-line-soft p-4">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-premium" />
              <h2 className="text-base font-semibold">AI market analysis, grounded in data</h2>
            </div>
            <p className="mt-1 text-xs text-content-secondary">
              Trend, price action, support &amp; resistance, moving averages, RSI, MACD, volume, volatility and momentum
              across multiple timeframes.
            </p>
          </div>
          <div className="grid gap-3 p-4 md:grid-cols-2">
            <ul className="space-y-2 text-xs text-content-secondary">
              {['Reference price from live market data', 'Entry zone, invalidation and target zones', 'Confidence shown only when calibrated', 'Timestamp, data source and risk warnings'].map((i) => (
                <li key={i} className="flex gap-2"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-long" />{i}</li>
              ))}
            </ul>
            <Alert tone="warning" title="No LONG/SHORT signal without sufficient data">
              When market data is unavailable, stale or insufficient, the analysis engine returns INSUFFICIENT DATA instead
              of guessing.
            </Alert>
          </div>
        </Card>
      </section>

      {/* Markets */}
      <section id="markets" className="container-app pb-10">
        <h2 className="text-lg font-semibold">Market coverage</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {markets.map((m) => {
            const Icon = m.icon;
            return (
              <Card key={m.label} className="p-4">
                <Icon className="h-5 w-5 text-content-secondary" />
                <p className="mt-2 text-sm font-medium">{m.label}</p>
                <p className="text-2xs text-content-muted">{m.detail}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Security */}
      <section className="container-app pb-10">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Lock, t: 'Server-side entitlements', d: 'Premium access is verified on the backend — never from a browser callback.' },
            { icon: ShieldCheck, t: 'Ownership-enforced rules', d: 'Firestore rules stop any user reading another user’s data.' },
            { icon: Bell, t: 'Verified payments', d: 'Webhooks are signature-checked and processed idempotently.' },
          ].map((i) => {
            const Icon = i.icon;
            return (
              <Card key={i.t} className="p-4">
                <Icon className="h-5 w-5 text-premium" />
                <p className="mt-2 text-sm font-medium">{i.t}</p>
                <p className="mt-1 text-2xs leading-relaxed text-content-secondary">{i.d}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Pricing teaser */}
      <section id="pricing" className="container-app pb-10">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg font-semibold">Premium subscriptions</h2>
            <p className="mt-1 text-xs text-content-secondary">Monthly, quarterly and annual plans.</p>
          </div>
          <Link href="/pricing" className="text-xs text-long hover:underline">View pricing</Link>
        </div>
        <Card className="mt-4 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="premium">Gold membership</Badge>
            <span className="text-xs text-content-secondary">Full access to calculators, markets, AI analysis and journal.</span>
          </div>
          <Link href="/pricing" className="mt-4 block">
            <Button fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>Compare plans</Button>
          </Link>
        </Card>
      </section>

      {/* FAQ */}
      <section id="faq" className="container-app pb-10">
        <h2 className="text-lg font-semibold">Frequently asked questions</h2>
        <div className="mt-4 space-y-2">
          {faqs.map((f) => (
            <details key={f.q} className="group rounded-xl border border-line bg-base-card p-4">
              <summary className="focus-ring cursor-pointer list-none text-sm font-medium marker:content-none">
                <span className="flex items-center justify-between gap-3">
                  {f.q}
                  <ArrowRight className="h-4 w-4 shrink-0 text-content-muted transition-transform group-open:rotate-90" />
                </span>
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-content-secondary">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-app pb-12">
        <Card className="p-5 text-center">
          <h2 className="text-base font-semibold">Start planning your trades</h2>
          <p className="mt-1 text-xs text-content-secondary">Create an account and open the calculators in seconds.</p>
          <div className="mt-4 flex gap-3">
            <Link href="/register" className="flex-1"><Button fullWidth>Create account</Button></Link>
            <Link href="/login" className="flex-1"><Button variant="outline" fullWidth>Log in</Button></Link>
          </div>
          <p className="mt-4 text-2xs text-content-muted">{RISK_DISCLAIMER}</p>
        </Card>
      </section>
    </>
  );
}
