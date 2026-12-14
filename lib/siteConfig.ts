const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  'https://alfagaraj-websitesi.vercel.app';

export const SITE_URL = rawSiteUrl.replace(/\/+$/, '');
export const GA4_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA4_ID?.trim() || '';
export const GOOGLE_ADS_ID =
  process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() || '';
