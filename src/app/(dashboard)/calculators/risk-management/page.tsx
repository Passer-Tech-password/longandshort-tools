import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { RiskManagementCalculator } from '@/components/calculators/risk-management-calculator';

export const metadata: Metadata = { title: 'Risk Management' };

export default function RiskManagementPage() {
  return (
    <>
      <PageHeader title="Risk Management" subtitle="Loss limits & exposure controls" backHref="/calculators" />
      <div className="container-app py-4">
        <RiskManagementCalculator />
      </div>
    </>
  );
}
