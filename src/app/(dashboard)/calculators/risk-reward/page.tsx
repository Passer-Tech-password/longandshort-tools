import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { RiskRewardCalculator } from '@/components/calculators/risk-reward-calculator';

export const metadata: Metadata = { title: 'Risk / Reward' };

export default function RiskRewardPage() {
  return (
    <>
      <PageHeader title="Risk / Reward" subtitle="Multiple take-profit targets" backHref="/calculators" />
      <div className="container-app py-4">
        <RiskRewardCalculator />
      </div>
    </>
  );
}
