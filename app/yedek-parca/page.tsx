import type { Metadata } from 'next';
import CustomerSite from '@/components/CustomerSite';
import { getCatalog } from '@/lib/catalogStore';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Elektrikli Scooter Yedek Parça & Aksesuar Mağazası | Alfa Garaj Gebze',
  description:
    'Segway Ninebot ve ONVO uyumlu elektrikli scooter tubeless lastik, sürücü kontrol ünitesi, batarya bileşenleri ve hidrolik fren yedek parçaları.',
};

export default async function SparePartsPage() {
  const catalog = await getCatalog();
  return <CustomerSite initialCatalog={catalog} initialTab="parts" />;
}
