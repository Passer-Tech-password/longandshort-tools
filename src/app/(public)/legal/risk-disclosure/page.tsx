import type { Metadata } from 'next';
import { LegalDocument, type LegalSection } from '@/components/layout/legal-document';
import { JsonLd } from '@/components/seo/json-ld';
import { APP_NAME } from '@/constants/app';
import { buildMetadata, webPageJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Risk Disclosure',
  description: `Important risk information for users of ${APP_NAME}.`,
  path: '/legal/risk-disclosure',
  keywords: ['risk disclosure', 'trading risk', 'leverage risk'],
});

const sections: LegalSection[] = [
  {
    heading: '1. Trading risk',
    body: (
      <p>
        Trading and investing in financial markets — including cryptocurrencies, forex, stocks, indices, commodities and
        derivatives — carries a high level of risk and can result in the loss of some or all of your capital. You should
        never trade with money you cannot afford to lose.
      </p>
    ),
  },
  {
    heading: '2. Leverage and margin',
    body: (
      <p>
        Leverage magnifies both gains and losses. A small adverse price movement on a leveraged position can trigger
        margin calls or liquidation and result in losses that exceed your initial deposit depending on the venue and
        product.
      </p>
    ),
  },
  {
    heading: '3. Estimates, not guarantees',
    body: (
      <p>
        All figures produced by {APP_NAME} — including profit and loss, liquidation levels, margin requirements, fees and
        position sizes — are estimates derived from your inputs and the instrument specification we hold. Actual results
        at a live venue may differ due to funding rates, spread, slippage, latency, rounding and venue-specific rules.
      </p>
    ),
  },
  {
    heading: '4. Market data limitations',
    body: (
      <p>
        Market data may be delayed, interrupted or inaccurate. Pricing shown is for informational purposes only and is not
        a tradeable quote. We clearly label the status of data and do not present fabricated prices as live.
      </p>
    ),
  },
  {
    heading: '5. AI-generated analysis',
    body: (
      <p>
        AI analysis is generated from real market data and indicator computations where available, and is explicitly
        marked INSUFFICIENT_DATA when data is inadequate. AI output is contextual commentary, not advice, and may be wrong.
        You remain solely responsible for your decisions.
      </p>
    ),
  },
  {
    heading: '6. No execution',
    body: (
      <p>
        {APP_NAME} does not execute trades, hold client funds, or connect to your exchange or brokerage accounts. We
        cannot place, modify or close orders on your behalf.
      </p>
    ),
  },
  {
    heading: '7. Past performance',
    body: (
      <p>
        Past performance is not indicative of future results. Backtests, historical examples and journal statistics
        describe what has happened, not what will happen.
      </p>
    ),
  },
  {
    heading: '8. Your responsibility',
    body: (
      <p>
        You must understand the instruments you trade, use appropriate risk management, and consider seeking independent
        professional advice before making trading decisions.
      </p>
    ),
  },
];

export default function RiskDisclosurePage() {
  return (
    <>
      <JsonLd
        data={webPageJsonLd({
          title: 'Risk Disclosure',
          description: `Important risk information for users of ${APP_NAME}.`,
          path: '/legal/risk-disclosure',
        })}
      />
      <LegalDocument
        title="Risk Disclosure"
        updated="6 December 2026"
        intro={`Please read this risk disclosure carefully before using the analytical and calculation tools in ${APP_NAME}.`}
        sections={sections}
      />
    </>
  );
}
