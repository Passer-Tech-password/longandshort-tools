import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { PositionSizingCalculator } from '@/components/calculators/position-sizing-calculator';

export const metadata: Metadata = { title: 'Position Sizing' };

export default function PositionSizingPage() {
  return (
    <>
      <PageHeader title="Position Sizing" subtitle="Size from a fixed risk budget" backHref="/calculators" />
      <div className="container-app py-4">
        <PositionSizingCalculator />
      </div>
    </>
  );
}
