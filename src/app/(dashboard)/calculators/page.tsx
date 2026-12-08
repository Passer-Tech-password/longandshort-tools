import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Gauge, Percent, Scale, ShieldHalf, TrendingDown, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/page-header';
import { TOOL_LINKS } from '@/constants/navigation';

export const metadata: Metadata = { title: 'Calculators' };

const ICONS = [TrendingUp, TrendingDown, Scale, ShieldHalf, Gauge, Percent];

export default function CalculatorsPage() {
  return (
    <>
      <PageHeader title="Calculators" subtitle="Plan every trade with the centralised engine" />
      <div className="container-app space-y-3 py-4">
        {TOOL_LINKS.map((tool, i) => {
          const Icon = ICONS[i] ?? Scale;
          return (
            <Link key={tool.href} href={tool.href} className="focus-ring block rounded-2xl">
              <Card className="flex items-center gap-3 p-4 transition-colors hover:bg-base-raised">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-base-raised">
                  <Icon className="h-5 w-5 text-long" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{tool.label}</span>
                  <span className="block text-2xs text-content-secondary">{tool.description}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-content-muted" />
              </Card>
            </Link>
          );
        })}
        <p className="pt-2 text-2xs text-content-muted">
          Every figure is produced by one auditable calculation engine with per-instrument adapters. Switching instruments
          never silently changes the formula.
        </p>
      </div>
    </>
  );
}
