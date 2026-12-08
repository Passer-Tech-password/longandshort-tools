import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { AiAnalysisView } from './ai-analysis-view';

export const metadata: Metadata = { title: 'AI Analysis' };

export default function AiAnalysisPage() {
  return (
    <>
      <PageHeader title="AI Analysis" subtitle="Grounded, data-backed analysis" backHref="/markets" />
      <div className="container-app py-4">
        <AiAnalysisView />
      </div>
    </>
  );
}
