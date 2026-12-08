/**
 * Central SEO configuration and structured-data builders.
 *
 * Everything a page needs for on-page SEO (canonical URL, Open Graph, Twitter,
 * keywords) and JSON-LD structured data lives here so the whole site stays
 * consistent. The module is server-only by usage (imported from layouts,
 * metadata exports and server components) and performs no browser work.
 */

import type { Metadata } from 'next';
import { APP_DESCRIPTION, APP_NAME } from '@/constants/app';
import { DEFAULT_PLANS } from '@/constants/plans';
import { appUrl } from '@/lib/config';

/** Absolute, origin-only base URL used for canonical + structured data. */
export const SITE_URL = (() => {
  const raw = (appUrl || '').trim();
  if (!raw) return 'http://localhost:3000';
  try {
    return new URL(raw).origin;
  } catch {
    return 'http://localhost:3000';
  }
})();

export const SITE_LOCALE = 'en_US';
export const SITE_LANGUAGE = 'en';

/** Public support mailbox (kept in sync with the contact page). */
export const SUPPORT_EMAIL = 'support@longandshorttool.app';

/**
 * Default keyword set. Kept intentionally focused on the product's real value
 * propositions rather than keyword-stuffed micro-variations.
 */
export const DEFAULT_KEYWORDS = [
  'trading calculator',
  'position size calculator',
  'risk management calculator',
  'forex position size calculator',
  'crypto position size calculator',
  'leverage and margin calculator',
  'risk reward calculator',
  'long and short calculator',
  'AI trading analysis',
  'trading journal',
  'market analysis tool',
];

/** Absolute URL for a site-relative path. */
export function absoluteUrl(path = '/'): string {
  return `${SITE_URL}${path === '/' ? '' : path}`;
}

/**
 * Shared Open Graph image, produced on demand by the `/og` route handler.
 * Referenced explicitly so every page keeps its social preview image even when
 * it overrides the Open Graph object.
 */
export const OG_IMAGE = {
  url: absoluteUrl('/og'),
  width: 1200,
  height: 630,
  alt: `${APP_NAME} — Trading calculators, market analysis & risk management`,
  type: 'image/png',
} as const;

export interface PageSeoInput {
  /** Page title (string). Rendered through the root `%s · APP_NAME` template. */
  title: string;
  description: string;
  /** Site-relative path, e.g. `/pricing`. Used for the canonical URL. */
  path: string;
  keywords?: string[];
  openGraphType?: 'website' | 'article';
}

/**
 * Build a complete `Metadata` object for a public page.
 *
 * Open Graph and Twitter objects are returned in full because Next.js replaces
 * (never deep-merges) these fields when a child segment defines them, so every
 * key the page needs must be provided here.
 */
export function buildMetadata({
  title,
  description,
  path,
  keywords = DEFAULT_KEYWORDS,
  openGraphType = 'website',
}: PageSeoInput): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: {
      type: openGraphType,
      title,
      description,
      url,
      siteName: APP_NAME,
      locale: SITE_LOCALE,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

/* ───────────────────────── Structured data (JSON-LD) ───────────────────────── */

export type JsonLdNode = Record<string, unknown>;

/** Organization node — identifies the publisher of the site. */
export function organizationJsonLd(): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: APP_NAME,
    url: SITE_URL,
    logo: absoluteUrl('/icons/icon.svg'),
    description: APP_DESCRIPTION,
    email: SUPPORT_EMAIL,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: SUPPORT_EMAIL,
        availableLanguage: ['English'],
      },
    ],
  };
}

/** WebSite node — describes the site itself for search engines. */
export function websiteJsonLd(): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: APP_NAME,
    alternateName: APP_NAME,
    url: SITE_URL,
    description: APP_DESCRIPTION,
    inLanguage: SITE_LANGUAGE,
  };
}

/** SoftwareApplication node — the product the site offers. */
export function softwareApplicationJsonLd(): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: APP_NAME,
    applicationCategory: 'FinanceApplication',
    applicationSubCategory: 'Trading & Risk Management',
    operatingSystem: 'Android, iOS',
    url: SITE_URL,
    description: APP_DESCRIPTION,
    inLanguage: SITE_LANGUAGE,
    isAccessibleForFree: true,
  };
}

/**
 * Product node with one Offer per active plan. Only emitted on the pricing
 * page, where those exact prices are visible to the user.
 */
export function pricingProductJsonLd(): JsonLdNode {
  const plans = DEFAULT_PLANS.filter((p) => p.active).sort((a, b) => a.order - b.order);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${APP_NAME} Premium Subscription`,
    description: 'Premium access to the full trading calculator, market analysis and risk management platform.',
    brand: { '@type': 'Brand', name: APP_NAME },
    url: absoluteUrl('/pricing'),
    offers: plans.map((plan) => ({
      '@type': 'Offer',
      name: plan.name,
      url: absoluteUrl('/pricing'),
      price: (plan.amountMinor / 100).toString(),
      priceCurrency: plan.currency,
      availability: 'https://schema.org/InStock',
      category: 'Subscription',
    })),
  };
}

/** FAQPage node built from visible question/answer pairs on the page. */
export function faqJsonLd(items: { q: string; a: string }[]): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

/** ContactPage node with the support email. */
export function contactPageJsonLd(): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: `Contact ${APP_NAME}`,
    url: absoluteUrl('/contact'),
    inLanguage: SITE_LANGUAGE,
    mainEntity: {
      '@type': 'Organization',
      name: APP_NAME,
      email: SUPPORT_EMAIL,
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: SUPPORT_EMAIL,
          availableLanguage: ['English'],
        },
      ],
    },
  };
}

/** Generic informational WebPage node used by about/legal pages. */
export function webPageJsonLd({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url: absoluteUrl(path),
    inLanguage: SITE_LANGUAGE,
    isPartOf: { '@type': 'WebSite', name: APP_NAME, url: SITE_URL },
  };
}
