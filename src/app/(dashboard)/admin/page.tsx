import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { AdminView } from './admin-view';

export const metadata: Metadata = { title: 'Administration' };

export default function AdminPage() {
  return (
    <>
      <PageHeader title="Administration" subtitle="Integrations, plans, users and roles" backHref="/profile" />
      <div className="container-app py-4">
        <AdminView />
      </div>
    </>
  );
}
