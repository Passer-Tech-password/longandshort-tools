import type { Metadata, Viewport } from 'next';
import './globals.css';
import { DeviceGate } from '@/components/layout/device-gate';
import { Providers } from '@/components/providers';
import { ServiceWorkerRegistration } from '@/components/pwa/service-worker-registration';
import { JsonLd } from '@/components/seo/json-ld';
import { APP_DESCRIPTION, APP_NAME } from '@/constants/app';
import {
  DEFAULT_KEYWORDS,
  OG_IMAGE,
  SITE_LOCALE,
  SITE_URL,
  organizationJsonLd,
  websiteJsonLd,
} from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${APP_NAME} — Trading Calculators, Market Analysis & Risk Management`,
    template: `%s · ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  keywords: DEFAULT_KEYWORDS,
  authors: [{ name: APP_NAME }],
  creator: APP_NAME,
  publisher: APP_NAME,
  category: 'finance',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: APP_NAME,
  },
  formatDetection: { telephone: false },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  // Default Open Graph/Twitter for routes without their own metadata export.
  // Public pages override these in full via `buildMetadata`.
  openGraph: {
    type: 'website',
    siteName: APP_NAME,
    locale: SITE_LOCALE,
    title: `${APP_NAME} — Trading Calculators, Market Analysis & Risk Management`,
    description: APP_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${APP_NAME} — Trading Calculators, Market Analysis & Risk Management`,
    description: APP_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  icons: {
    icon: '/icons/icon.svg',
    apple: '/icons/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#101820',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans">
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
        <Providers>
          <DeviceGate>{children}</DeviceGate>
        </Providers>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
