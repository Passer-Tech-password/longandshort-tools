import type { ReactNode } from 'react';
import { APP_NAME, RISK_DISCLAIMER } from '@/constants/app';

export interface LegalSection {
  heading: string;
  body: ReactNode;
}

/**
 * Shared shell for legal documents so privacy, terms, risk and refund pages
 * stay visually consistent and easy to maintain.
 */
export function LegalDocument({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro?: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <article className="container-app py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-2xs text-content-muted">Last updated: {updated}</p>
      {intro ? <p className="mt-4 max-w-2xl text-sm leading-relaxed text-content-secondary">{intro}</p> : null}

      <div className="mt-6 space-y-6">
        {sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-sm font-semibold">{s.heading}</h2>
            <div className="mt-1.5 space-y-2 text-xs leading-relaxed text-content-secondary">{s.body}</div>
          </section>
        ))}
      </div>

      <p className="mt-8 rounded-xl border border-line-soft bg-base-card p-3 text-2xs leading-relaxed text-content-muted">
        {RISK_DISCLAIMER} {APP_NAME} is a software tool and not a licensed financial adviser, broker or exchange.
      </p>
    </article>
  );
}
