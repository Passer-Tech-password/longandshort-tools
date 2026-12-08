import type { Metadata } from 'next';
import { LegalDocument, type LegalSection } from '@/components/layout/legal-document';
import { JsonLd } from '@/components/seo/json-ld';
import { APP_NAME } from '@/constants/app';
import { buildMetadata, webPageJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Terms & Conditions',
  description: `The terms governing your use of ${APP_NAME}.`,
  path: '/legal/terms',
  keywords: ['terms and conditions', 'terms of service'],
});

const sections: LegalSection[] = [
  {
    heading: '1. Acceptance of terms',
    body: (
      <p>
        By creating an account or using {APP_NAME}, you agree to these terms. If you do not agree, do not use the
        service.
      </p>
    ),
  },
  {
    heading: '2. Eligibility',
    body: (
      <p>
        You must be at least 18 years old and legally able to enter into these terms. The service is accessible only on
        supported smartphones and tablets.
      </p>
    ),
  },
  {
    heading: '3. What the service is',
    body: (
      <p>
        {APP_NAME} is an informational tool for trade planning, calculation, market analysis and risk management. It does
        not execute trades, hold funds, connect to your brokerage or exchange accounts, or provide personalised financial
        advice. All outputs are estimates based on the inputs and data you provide.
      </p>
    ),
  },
  {
    heading: '4. No financial advice',
    body: (
      <p>
        Nothing in the service constitutes financial, investment, legal or tax advice. You are solely responsible for your
        trading decisions and their outcomes. Seek independent professional advice where appropriate.
      </p>
    ),
  },
  {
    heading: '5. Market data',
    body: (
      <p>
        Market data is sourced from third-party providers and may be delayed, incomplete or unavailable. We label data
        status clearly and never present fabricated prices as live. We are not liable for decisions made using third-party
        data.
      </p>
    ),
  },
  {
    heading: '6. Accounts',
    body: (
      <p>
        You are responsible for keeping your credentials secure and for all activity under your account. Notify us
        immediately of any unauthorised use. We may suspend accounts that violate these terms or attempt to abuse the
        service.
      </p>
    ),
  },
  {
    heading: '7. Subscriptions',
    body: (
      <p>
        Premium features require an active subscription. Prices, durations and features are displayed at purchase and may
        change prospectively. Subscriptions are non-recurring by default and expire after their stated duration unless
        renewed.
      </p>
    ),
  },
  {
    heading: '8. Acceptable use',
    body: (
      <ul className="list-disc space-y-1 pl-4">
        <li>Do not attempt to access data belonging to other users.</li>
        <li>Do not scrape, resell or redistribute market data in breach of provider terms.</li>
        <li>Do not reverse engineer, overload or interfere with the service.</li>
        <li>Do not use the service for unlawful purposes.</li>
      </ul>
    ),
  },
  {
    heading: '9. Intellectual property',
    body: <p>The service, its design and its content are owned by us or our licensors and are protected by law.</p>,
  },
  {
    heading: '10. Disclaimer of warranties',
    body: (
      <p>
        The service is provided “as is” and “as available” without warranties of any kind, express or implied, including
        fitness for a particular purpose and uninterrupted availability.
      </p>
    ),
  },
  {
    heading: '11. Limitation of liability',
    body: (
      <p>
        To the maximum extent permitted by law, we are not liable for any trading losses or indirect, incidental or
        consequential damages arising from your use of the service.
      </p>
    ),
  },
  {
    heading: '12. Changes and termination',
    body: (
      <p>
        We may modify or discontinue the service or these terms. Continued use after changes constitutes acceptance. You
        may stop using the service and delete your account at any time.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <>
      <JsonLd
        data={webPageJsonLd({
          title: 'Terms & Conditions',
          description: `The terms governing your use of ${APP_NAME}.`,
          path: '/legal/terms',
        })}
      />
      <LegalDocument
        title="Terms & Conditions"
        updated="6 December 2026"
        intro={`These terms govern your access to and use of ${APP_NAME}.`}
        sections={sections}
      />
    </>
  );
}
