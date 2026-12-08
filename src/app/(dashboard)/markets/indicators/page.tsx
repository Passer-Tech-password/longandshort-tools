import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { IndicatorsView } from './indicators-view';

export const metadata: Metadata = { title: 'Indicators' };

export default function IndicatorsPage({ searchParams }: { searchParams: { symbol?: string } }) {
  return (
    <>
      <PageHeader title="Indicators" subtitle="RSI, MACD, EMA, ATR & levels" backHref="/markets" />
      <div className="container-app py-4">
        <IndicatorsView initialSymbol={searchParams.symbol} />
      </div>
    </>
  );
}
