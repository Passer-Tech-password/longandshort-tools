import type { Metadata } from 'next';
import { Compass, Layers, ShieldCheck, Target } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { JsonLd } from '@/components/seo/json-ld';
import { APP_NAME, RISK_DISCLAIMER } from '@/constants/app';
import { buildMetadata, webPageJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'About',
  description: `Why ${APP_NAME} exists: institutional-grade trade planning, risk tooling and transparent market analysis for retail traders on phones and tablets.`,
  path: '/about',
  keywords: ['about long and short tool', 'trading risk tool', 'trade planning app', 'retail trading tools'],
});

const aboutSeo = {
  title: 'About',
  description: `Why ${APP_NAME} exists: institutional-grade trade planning, risk tooling and transparent market analysis for retail traders.`,
  path: '/about',
};

export default function AboutPage() {
  return (
    <div className="container-app py-8">
      <JsonLd data={webPageJsonLd(aboutSeo)} />
      <h1 className="text-2xl font-semibold tracking-tight">About {APP_NAME}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-content-secondary">
        {APP_NAME} exists to make disciplined trading planning accessible from the device that is always with you. Most
        trading mistakes are sizing mistakes: positions that are too large for the account, stops that are placed by feel
        rather than by structure, and risk that is never quantified before a trade is opened.
      </p>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-content-secondary">
        We built a platform that answers one question precisely and transparently: <em>what does this trade actually cost
        me if I am wrong?</em> Every number you see is produced by one auditable calculation engine, not a marketing
        diagram.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {[
          { icon: Target, t: 'Vision', d: 'Give every retail trader institutional-grade risk tooling in their pocket.' },
          { icon: ShieldCheck, t: 'Principle', d: 'Never fabricate data. Never promise profit. Always show the assumptions.' },
          { icon: Layers, t: 'Method', d: 'One centralised, decimal-safe, independently tested calculation engine.' },
          { icon: Compass, t: 'Scope', d: 'Informational tools — we do not execute trades or connect to exchange accounts.' },
        ].map((i) => {
          const Icon = i.icon;
          return (
            <Card key={i.t} className="p-4">
              <Icon className="h-5 w-5 text-long" />
              <p className="mt-2 text-sm font-medium">{i.t}</p>
              <p className="mt-1 text-xs leading-relaxed text-content-secondary">{i.d}</p>
            </Card>
          );
        })}
      </div>

      <Card className="mt-8 p-4">
        <h2 className="text-sm font-semibold">What we do not do</h2>
        <ul className="mt-2 space-y-1.5 text-xs text-content-secondary">
          <li>• We do not execute trades or route orders.</li>
          <li>• We do not connect to your exchange accounts.</li>
          <li>• We do not provide financial advice or guaranteed returns.</li>
          <li>• We do not publish market prices that are not sourced from licensed providers.</li>
        </ul>
      </Card>

      <p className="mt-6 text-2xs leading-relaxed text-content-muted">{RISK_DISCLAIMER}</p>
    </div>
  );
}
