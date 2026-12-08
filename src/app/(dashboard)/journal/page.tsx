import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { JournalView } from './journal-view';

export const metadata: Metadata = { title: 'Trading Journal' };

export default function JournalPage() {
  return (
    <>
      <PageHeader title="Trading Journal" subtitle="Log and review every trade" backHref="/dashboard" />
      <div className="container-app py-4">
        <JournalView />
      </div>
    </>
  );
}
