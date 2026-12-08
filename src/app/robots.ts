import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

/**
 * robots.txt rules.
 *
 * Public marketing/legal pages are crawlable. The API surface and the
 * authenticated application area (which requires a login) are disallowed. Auth
 * pages (`/login`, `/register`, `/forgot-password`) are intentionally left
 * crawlable so their `noindex` meta tag can be read, guaranteeing de-indexing.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/dashboard',
          '/calculators',
          '/markets',
          '/ai-analysis',
          '/journal',
          '/alerts',
          '/notifications',
          '/profile',
          '/subscription',
          '/admin',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
