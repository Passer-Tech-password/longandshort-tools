import type { Metadata } from 'next';
import { Mail, ShieldCheck, Clock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { JsonLd } from '@/components/seo/json-ld';
import { ContactForm } from './contact-form';
import { APP_NAME } from '@/constants/app';
import { buildMetadata, contactPageJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Contact',
  description: `Get in touch with the ${APP_NAME} team for support, billing and product questions.`,
  path: '/contact',
  keywords: ['contact long and short tool', 'trading app support', 'billing support'],
});

const SUPPORT_EMAIL = 'support@longandshorttool.app';

export default function ContactPage() {
  return (
    <div className="container-app py-8">
      <JsonLd data={contactPageJsonLd()} />
      <h1 className="text-2xl font-semibold tracking-tight">Contact us</h1>
      <p className="mt-2 max-w-xl text-sm text-content-secondary">
        Questions about your account, a subscription, or the tools? Send us a message and we will get back to you.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-5">
        <div className="md:col-span-3">
          <Card className="p-4">
            <ContactForm />
          </Card>
        </div>

        <div className="space-y-3 md:col-span-2">
          <Card className="p-4">
            <Mail className="h-5 w-5 text-long" />
            <p className="mt-2 text-sm font-medium">Email</p>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="focus-ring mt-1 inline-block rounded text-xs text-content-secondary hover:text-content">
              {SUPPORT_EMAIL}
            </a>
          </Card>
          <Card className="p-4">
            <Clock className="h-5 w-5 text-long" />
            <p className="mt-2 text-sm font-medium">Response time</p>
            <p className="mt-1 text-xs text-content-secondary">We aim to reply within 1–2 business days.</p>
          </Card>
          <Card className="p-4">
            <ShieldCheck className="h-5 w-5 text-long" />
            <p className="mt-2 text-sm font-medium">Billing</p>
            <p className="mt-1 text-xs text-content-secondary">
              For subscription issues, include your account email and the payment reference so we can verify the
              transaction server-side.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
