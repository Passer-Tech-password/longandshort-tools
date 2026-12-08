import Link from 'next/link';
import { APP_NAME, RISK_DISCLAIMER } from '@/constants/app';

const columns = [
  {
    title: 'Product',
    links: [
      { href: '/#features', label: 'Features' },
      { href: '/#tools', label: 'Calculators' },
      { href: '/#markets', label: 'Markets' },
      { href: '/pricing', label: 'Pricing' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/legal/privacy', label: 'Privacy Policy' },
      { href: '/legal/terms', label: 'Terms & Conditions' },
      { href: '/legal/risk-disclosure', label: 'Risk Disclosure' },
      { href: '/legal/refund-policy', label: 'Refund Policy' },
    ],
  },
];

export function MarketingFooter() {
  return (
    <footer className="border-t border-line-soft bg-base-soft safe-bottom">
      <div className="container-app py-8">
        <div className="flex items-center gap-2">
          <img src="/icons/icon.svg" alt="" className="h-7 w-7" width={28} height={28} />
          <span className="text-sm font-semibold">{APP_NAME}</span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-4">
          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-2xs font-semibold uppercase tracking-wide text-content-muted">{col.title}</p>
              <ul className="mt-2 space-y-1.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-xs text-content-secondary hover:text-content">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="text-2xs font-semibold uppercase tracking-wide text-content-muted">Devices</p>
            <p className="mt-2 text-xs leading-relaxed text-content-secondary">
              Smartphones and tablets only. Desktop and laptop access is not supported.
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-line-soft bg-base-card p-3">
          <p className="text-2xs leading-relaxed text-content-muted">{RISK_DISCLAIMER}</p>
        </div>

        <p className="mt-6 text-2xs text-content-muted">
          © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
