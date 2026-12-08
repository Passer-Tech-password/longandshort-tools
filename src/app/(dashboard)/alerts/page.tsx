import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { AlertsView } from './alerts-view';

export const metadata: Metadata = { title: 'Price Alerts' };

export default function AlertsPage() {
  return (
    <>
      <PageHeader title="Price Alerts" subtitle="Watch the levels that matter" backHref="/markets" />
      <div className="container-app py-4">
        <AlertsView />
      </div>
    </>
  );
}
