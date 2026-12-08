import type { Metadata } from 'next';
import { LegalDocument, type LegalSection } from '@/components/layout/legal-document';
import { JsonLd } from '@/components/seo/json-ld';
import { APP_NAME } from '@/constants/app';
import { buildMetadata, webPageJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Refund Policy',
  description: `Subscription refund terms for ${APP_NAME}.`,
  path: '/legal/refund-policy',
  keywords: ['refund policy', 'subscription refund'],
});

const sections: LegalSection[] = [
  {
    heading: '1. Scope',
    body: (
      <p>
        This policy applies to paid premium subscriptions purchased for {APP_NAME}. Prices and durations are shown before
        you pay.
      </p>
    ),
  },
  {
    heading: '2. Cooling-off period',
    body: (
      <p>
        Because premium access is delivered immediately on payment and unlocks digital content, refunds are handled on a
        case-by-case basis. Where required by law, you may request a refund within 7 days of purchase provided you have
        not extensively used premium features.
      </p>
    ),
  },
  {
    heading: '3. Duplicate and failed charges',
    body: (
      <p>
        If you are charged twice for the same subscription, or charged without receiving premium access due to a technical
        failure, we will verify the transaction server-side and refund the affected amount.
      </p>
    ),
  },
  {
    heading: '4. Non-refundable cases',
    body: (
      <ul className="list-disc space-y-1 pl-4">
        <li>Subscriptions requested for refund after the cooling-off period has passed.</li>
        <li>Losses arising from trading decisions, which are outside our control and not a product of the service.</li>
        <li>Accounts terminated for violating the terms of service.</li>
      </ul>
    ),
  },
  {
    heading: '5. How to request a refund',
    body: (
      <p>
        Contact support from your account or the contact page with your account email, the payment reference, the amount
        and the date. We aim to respond within a few business days. Approved refunds are returned to the original payment
        method.
      </p>
    ),
  },
  {
    heading: '6. Processing time',
    body: (
      <p>
        Refund processing times depend on your payment provider and may take several business days to appear on your
        statement after approval.
      </p>
    ),
  },
];

export default function RefundPolicyPage() {
  return (
    <>
      <JsonLd
        data={webPageJsonLd({
          title: 'Refund Policy',
          description: `Subscription refund terms for ${APP_NAME}.`,
          path: '/legal/refund-policy',
        })}
      />
      <LegalDocument
        title="Refund Policy"
        updated="6 December 2026"
        intro={`This policy describes when subscription payments for ${APP_NAME} may be refunded.`}
        sections={sections}
      />
    </>
  );
}
