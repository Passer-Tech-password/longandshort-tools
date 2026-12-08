import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { MarketsOverview } from './markets-overview';

export const metadata: Metadata = { title: 'Markets' };

export default function MarketsPage() {
  return (
    <>
      <PageHeader title="Markets" subtitle="Live overview by market category" />
      <div className="container-app py-4">
        <MarketsOverview />
      </div>
    </>
  );
}
