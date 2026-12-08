import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { PositionCalculator } from '@/components/calculators/position-calculator';

export const metadata: Metadata = { title: 'LONG Calculator' };

export default function LongCalculatorPage() {
  return (
    <>
      <PageHeader title="LONG Calculator" subtitle="Plan a long position" backHref="/calculators" />
      <div className="container-app py-4">
        <PositionCalculator direction="long" />
      </div>
    </>
  );
}
