import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { WatchlistView } from './watchlist-view';

export const metadata: Metadata = { title: 'Watchlist' };

export default function WatchlistPage() {
  return (
    <>
      <PageHeader title="Watchlist" subtitle="Your tracked instruments" backHref="/markets" />
      <div className="container-app py-4">
        <WatchlistView />
      </div>
    </>
  );
}
