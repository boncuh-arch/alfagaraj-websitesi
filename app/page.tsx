import React from 'react';
import CustomerSite from '@/components/CustomerSite';
import { getCatalog } from '@/lib/catalogStore';
import { SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const catalog = await getCatalog();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'Store'],
    name: 'Alfa Garaj',
    description:
      "Gebze'de sıfır ve garantili 2. el elektrikli scooter mağazası, Segway ve ONVO uyumlu yedek parça satışı, Torc elektrikli bisiklet bakım ve yedek parça atölyesi, lastik montajı.",
    image: `${SITE_URL}/logo.png`,
    '@id': SITE_URL,
    url: SITE_URL,
    telephone: ['+905321352815', '+905347425268'],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Hacı Halil Mah. Adliye Cad. No:33 (Adliye Yanı)',
      addressLocality: 'Gebze',
      addressRegion: 'Kocaeli',
      postalCode: '41400',
      addressCountry: 'TR',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 40.8021,
      longitude: 29.4307,
    },
    hasMap: 'https://maps.google.com/?q=40.8021,29.4307',
    areaServed: ['Gebze', 'Darıca', 'Çayırova', 'Dilovası', 'Tuzla', 'Kocaeli'],
    brand: ['Segway', 'ONVO', 'Torc'],
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '20:00',
    },
    priceRange: '$$',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CustomerSite initialCatalog={catalog} initialTab="home" />
    </>
  );
}
