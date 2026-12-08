import type { Metadata } from 'next';
import { LegalDocument, type LegalSection } from '@/components/layout/legal-document';
import { JsonLd } from '@/components/seo/json-ld';
import { APP_NAME } from '@/constants/app';
import { buildMetadata, webPageJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Privacy Policy',
  description: `How ${APP_NAME} collects, uses and protects your data.`,
  path: '/legal/privacy',
  keywords: ['privacy policy', 'data protection', 'account data'],
});

const sections: LegalSection[] = [
  {
    heading: '1. Information we collect',
    body: (
      <>
        <p>
          We collect the information you provide directly when you create an account (name, email address) and the
          content you create in the app, such as calculator inputs, journal entries, watchlists and alerts.
        </p>
        <p>
          We also collect limited technical information needed to operate the service securely, including device type,
          approximate region derived from your connection, and error diagnostics.
        </p>
      </>
    ),
  },
  {
    heading: '2. How we use your information',
    body: (
      <ul className="list-disc space-y-1 pl-4">
        <li>To authenticate you and secure your account.</li>
        <li>To store and sync your calculations, journal and preferences.</li>
        <li>To process subscription payments through our payment processors.</li>
        <li>To operate, monitor and improve the reliability of the service.</li>
        <li>To send service and, where you opt in, product notifications.</li>
      </ul>
    ),
  },
  {
    heading: '3. Payments',
    body: (
      <p>
        Subscription payments are processed by third-party payment processors. We do not store full card numbers on our
        servers. Payment verification is performed server-side before premium access is granted.
      </p>
    ),
  },
  {
    heading: '4. Data storage and security',
    body: (
      <p>
        Account data is stored in our cloud database with access controls that restrict each record to its owner. Data in
        transit is encrypted. No method of transmission or storage is completely secure, and we cannot guarantee absolute
        security.
      </p>
    ),
  },
  {
    heading: '5. Sharing',
    body: (
      <p>
        We do not sell your personal information. We share data only with service providers that help us operate the
        product (for example authentication, database, payment and market-data providers) and only as needed to deliver
        the service, or where required by law.
      </p>
    ),
  },
  {
    heading: '6. Your rights',
    body: (
      <p>
        You may access, correct or delete your account data from the profile settings, or by contacting us. Deleting your
        account removes your personal data subject to any records we must retain for legal or accounting reasons.
      </p>
    ),
  },
  {
    heading: '7. Children',
    body: <p>The service is not intended for anyone under the age of 18 and we do not knowingly collect their data.</p>,
  },
  {
    heading: '8. Changes to this policy',
    body: (
      <p>
        We may update this policy from time to time. Material changes will be reflected by the “last updated” date above
        and, where appropriate, an in-app notice.
      </p>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <>
      <JsonLd
        data={webPageJsonLd({
          title: 'Privacy Policy',
          description: `How ${APP_NAME} collects, uses and protects your data.`,
          path: '/legal/privacy',
        })}
      />
      <LegalDocument
        title="Privacy Policy"
        updated="6 December 2026"
        intro={`This policy explains what ${APP_NAME} collects, why, and the choices you have.`}
        sections={sections}
      />
    </>
  );
}
