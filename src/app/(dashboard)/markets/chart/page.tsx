import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ChartView } from './chart-view';

export const metadata: Metadata = { title: 'Chart' };

export default function ChartPage({ searchParams }: { searchParams: { symbol?: string } }) {
  return (
    <>
      <PageHeader title="Chart" subtitle="Candlesticks with indicator overlays" backHref="/markets" />
      <div className="container-app py-4">
        <ChartView initialSymbol={searchParams.symbol} />
      </div>
    </>
  );
}
