'use client';

import { useEffect } from 'react';

type GtagWindow = Window & {
  gtag?: (...args: unknown[]) => void;
};

export default function AnalyticsTracker() {
  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a') as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute('href') || '';
      const gtag = (window as GtagWindow).gtag;
      if (typeof gtag !== 'function') return;

      if (href.startsWith('tel:')) {
        gtag('event', 'tel_click', { phone_number: href });
      } else if (href.includes('wa.me')) {
        gtag('event', 'whatsapp_click', { link_url: href });
      } else if (href.includes('maps.google') || href.includes('google.com/maps')) {
        gtag('event', 'directions_click', { link_url: href });
      }
    }

    document.addEventListener('click', handleDocumentClick, true);
    return () => document.removeEventListener('click', handleDocumentClick, true);
  }, []);

  return null;
}
