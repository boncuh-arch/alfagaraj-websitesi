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
  title: 'Alfa Garaj | Gebze Segway & ONVO Elektrikli Scooter Servis, Yedek Parça ve Satış',
  description:
    "Gebze'de Segway ve ONVO elektrikli scooter tamiri, canlı servis takip, orijinal yedek parça satışı, batarya BMS onarımı ve sıfır / garantili 2. el scooter mağazası.",
  keywords:
    'gebze elektrikli scooter tamiri, onvo yetkili servis gebze, segway servis gebze, segway tamiri kocaeli, onvo yedek parça, segway yedek parça, ikinci el elektrikli scooter gebze, scooter batarya tamiri gebze',
  verification: {
    google: [
      'Qqxue1O21lq5cLP1zjNuTYvM-qmHE-t66P9Bq0bgkvQ',
      'OdaBLbhp0s1I4bjfARjfaG8C4KeS9qJGXRaIt3naGB8',
    ],
  },
  openGraph: {
    title: 'Alfa Garaj | Gebze Segway & ONVO Elektrikli Scooter Servis ve Mağaza',
    description:
      "Gebze'de Segway ve ONVO elektrikli scooter teknik servisi, yedek parça satışı, canlı servis sorgulama ve sıfır/ikinci el scooter mağazası.",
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
