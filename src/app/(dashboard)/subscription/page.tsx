import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { SubscriptionView } from './subscription-view';

export const metadata: Metadata = { title: 'Subscription' };

export default function SubscriptionPage() {
  return (
    <>
      <PageHeader title="Subscription" subtitle="Premium access & billing" backHref="/dashboard" />
      <div className="container-app py-4">
        <SubscriptionView />
      </div>
    </>
  );
}
