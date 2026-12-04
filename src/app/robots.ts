import type { MetadataRoute } from 'next';
import { getSiteOrigin } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: origin ? new URL('/sitemap.xml', origin).href : undefined,
  };
}
