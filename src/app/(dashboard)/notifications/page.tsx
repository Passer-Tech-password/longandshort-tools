import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { NotificationsView } from './notifications-view';

export const metadata: Metadata = { title: 'Notifications' };

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" subtitle="Alerts, analysis and account updates" backHref="/profile" />
      <div className="container-app py-4">
        <NotificationsView />
      </div>
    </>
  );
}
