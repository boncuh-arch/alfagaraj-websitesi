import type { Metadata } from 'next';
import Script from 'next/script';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import {
  GA4_MEASUREMENT_ID,
  GOOGLE_ADS_ID,
  SITE_URL,
} from '@/lib/siteConfig';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  title: 'Alfa Garaj | Gebze Elektrikli Scooter Mağazası, Yedek Parça ve Bakım Atölyesi',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Alfa Garaj',
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  description:
    "Gebze'de garantili 2. el ve sıfır elektrikli scooter mağazası, Segway & ONVO uyumlu yedek parça satışı, Torc elektrikli bisiklet bakım atölyesi ve tubeless lastik montaj merkezi.",
  keywords:
    'gebze elektrikli scooter mağazası, ikinci el elektrikli scooter gebze, elektrikli scooter yedek parça gebze, segway yedek parça kocaeli, onvo yedek parça gebze, scooter lastik değişimi gebze, elektrikli scooter bakım kocaeli, torc elektrikli bisiklet servisi, torc servis gebze, elektrikli bisiklet bakım kocaeli',
  verification: {
    google: [
      'Qqxue1O21lq5cLP1zjNuTYvM-qmHE-t66P9Bq0bgkvQ',
      'OdaBLbhp0s1I4bjfARjfaG8C4KeS9qJGXRaIt3naGB8',
    ],
  },
  openGraph: {
    title: 'Alfa Garaj | Gebze Elektrikli Scooter Mağazası ve Yedek Parça Merkezi',
    description:
      "Gebze'de sıfır ve garantili ikinci el elektrikli scooter mağazası, yedek parça satışı ve Torc elektrikli bisiklet fiziksel bakım atölyesi.",
    url: SITE_URL,
    siteName: 'Alfa Garaj',
    images: [
      {
        url: `${SITE_URL}/logo.png`,
        width: 800,
        height: 600,
      },
    ],
    locale: 'tr_TR',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const primaryGoogleTagId = GA4_MEASUREMENT_ID || GOOGLE_ADS_ID;
  const googleTagConfigLines = [
    GA4_MEASUREMENT_ID ? `gtag('config', '${GA4_MEASUREMENT_ID}');` : '',
    GOOGLE_ADS_ID ? `gtag('config', '${GOOGLE_ADS_ID}');` : '',
  ]
    .filter(Boolean)
    .join('\n              ');

  return (
    <html lang="tr" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {children}
        {primaryGoogleTagId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${primaryGoogleTagId}`}
              strategy="afterInteractive"
            />
            <Script id="google-gtag-init" strategy="afterInteractive">
              {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              ${googleTagConfigLines}
              `}
            </Script>
            <AnalyticsTracker />
          </>
        ) : null}
        {/* Vercel Web Analytics (Panelden Enable Analytics açıldığında otomatik izler) */}
        <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
