import type { Metadata } from 'next';
import { Alert } from '@/components/ui/alert';
import { JsonLd } from '@/components/seo/json-ld';
import { APP_NAME } from '@/constants/app';
import { buildMetadata, faqJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'FAQ — Trading Calculator, Subscriptions, Market Data & AI',
  description: `Answers about calculations, subscriptions, market data, AI analysis and account security in ${APP_NAME}.`,
  path: '/faq',
  keywords: [
    'trading calculator faq',
    'position sizing questions',
    'leverage explained',
    'subscription activation',
    'market data accuracy',
  ],
});

const groups: { title: string; items: { q: string; a: string }[] }[] = [
  {
    title: 'Calculations',
    items: [
      { q: 'Why do LONG and SHORT give slightly different results on the same prices?', a: 'They should not for symmetric inputs. Both call the same engine; only validation rules and colour coding differ. If you see a difference, check that the stop and target are on the correct side for the direction.' },
      { q: 'Does leverage change my profit?', a: 'No. Leverage changes the margin required, not the gross P&L of a fixed position size. The engine separates notional exposure from P&L so you can see this clearly.' },
      { q: 'Why is my liquidation price an estimate?', a: 'A precise liquidation depends on exchange-specific margin tiers, funding and account state. Unless the instrument declares a supported model, we label the value as an estimate — or omit it entirely.' },
      { q: 'How are fees handled?', a: 'Gross and net P&L are separate. Fees are applied per side according to the instrument fee model, and slippage and holding costs can be added.' },
    ],
  },
  {
    title: 'Subscriptions & payments',
    items: [
      { q: 'When does premium access activate?', a: 'Only after the payment provider webhook arrives and the backend independently verifies the transaction. A browser success callback alone never activates access.' },
      { q: 'Will I be charged automatically?', a: 'Not unless you explicitly establish a recurring agreement. Plans are one-off purchases of a fixed duration by default.' },
      { q: 'What happens when my plan expires?', a: 'Premium features are locked, but your account, journal history and renewal options remain available.' },
    ],
  },
  {
    title: 'Market data',
    items: [
      { q: 'Is the data real-time?', a: 'It depends on the configured provider. Every quote shows its source, last-updated time and whether it is live, delayed or stale. We never present stale data as live.' },
      { q: 'What happens if a provider is down?', a: 'The app shows a clear data-unavailable warning rather than substituting an old price silently.' },
    ],
  },
  {
    title: 'AI analysis',
    items: [
      { q: 'Is AI analysis financial advice?', a: 'No. It is informational analysis derived from market data and calculated indicators. It is timestamped, carries risk warnings and never executes trades.' },
      { q: 'Can the AI invent prices?', a: 'No. The model only receives data we supply and its structured output is validated against that data. If the data is insufficient it must return INSUFFICIENT DATA.' },
      { q: 'What does the confidence score mean?', a: 'It is only displayed when it is statistically calibrated. It is never a probability of profit.' },
    ],
  },
  {
    title: 'Account & security',
    items: [
      { q: 'Can another user read my journal?', a: 'No. Firestore security rules enforce per-user ownership on all private collections.' },
      { q: 'How do I delete my account?', a: 'From Profile → Security you can request account deletion. The workflow removes your personal data in line with the privacy policy.' },
      { q: 'Are my API keys safe?', a: 'Secret keys (payment, AI, market data) never reach the browser — all sensitive calls happen on the server.' },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="container-app py-8">
      <JsonLd data={faqJsonLd(groups.flatMap((g) => g.items))} />
      <h1 className="text-2xl font-semibold tracking-tight">Frequently asked questions</h1>

      <div className="mt-6 space-y-6">
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="text-sm font-semibold text-content-secondary">{g.title}</h2>
            <div className="mt-2 space-y-2">
              {g.items.map((item) => (
                <details key={item.q} className="rounded-xl border border-line bg-base-card p-4">
                  <summary className="focus-ring cursor-pointer list-none text-sm font-medium marker:content-none">{item.q}</summary>
                  <p className="mt-2 text-xs leading-relaxed text-content-secondary">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-8">
        <Alert tone="info" title="Still stuck?">
          Visit the contact page and send us a message — we will respond as soon as possible.
        </Alert>
      </div>
      <p className="mt-4 text-2xs text-content-muted">
        {APP_NAME} provides informational tools only and does not offer financial advice.
      </p>
    </div>
  );
}
