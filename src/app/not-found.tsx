import Link from 'next/link';
import { ArrowRight, Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { APP_NAME } from '@/constants/app';

/**
 * Root 404 page. Next.js serves this with an HTTP 404 status, so it is never
 * indexed; it exists to keep visitors and crawlers on a useful path via
 * internal links back into the public site.
 */
export default function NotFound() {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-base px-6 py-10 text-center">
      <div className="w-full max-w-md">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-base-card">
          <Compass className="h-7 w-7 text-content-secondary" />
        </div>

        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-2 text-sm leading-relaxed text-content-secondary">
          The page you are looking for does not exist or may have been moved.
        </p>

        <Card className="mt-6 space-y-2 p-4 text-left">
          {[
            { href: '/', label: 'Home', desc: `Back to the ${APP_NAME} overview` },
            { href: '/pricing', label: 'Pricing', desc: 'Compare premium plans' },
            { href: '/faq', label: 'FAQ', desc: 'Answers to common questions' },
            { href: '/contact', label: 'Contact', desc: 'Get in touch with support' },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="focus-ring flex items-center justify-between rounded-lg px-2 py-2 hover:bg-base-raised">
              <span>
                <span className="block text-sm font-medium">{l.label}</span>
                <span className="block text-2xs text-content-secondary">{l.desc}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-content-muted" />
            </Link>
          ))}
        </Card>

        <Link href="/" className="mt-6 block">
          <Button fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
            Return home
          </Button>
        </Link>
      </div>
    </main>
  );
}
