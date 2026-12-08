import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { PositionCalculator } from '@/components/calculators/position-calculator';

export const metadata: Metadata = { title: 'SHORT Calculator' };

export default function ShortCalculatorPage() {
  return (
    <>
      <PageHeader title="SHORT Calculator" subtitle="Plan a short position" backHref="/calculators" />
      <div className="container-app py-4">
        <PositionCalculator direction="short" />
      </div>
    </>
  );
}
