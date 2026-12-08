import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { LeverageCalculator } from '@/components/calculators/leverage-calculator';

export const metadata: Metadata = { title: 'Leverage & Margin' };

export default function LeveragePage() {
  return (
    <>
      <PageHeader title="Leverage & Margin" subtitle="Margin and estimated liquidation" backHref="/calculators" />
      <div className="container-app py-4">
        <LeverageCalculator />
      </div>
    </>
  );
}
