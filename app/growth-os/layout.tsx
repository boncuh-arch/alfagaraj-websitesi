import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Alfa Garaj Growth OS — Canlı Web Kokpit',
  robots: {
    index: false,
    follow: false,
  },
};

export default function GrowthOsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
