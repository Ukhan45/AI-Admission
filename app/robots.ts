import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/dashboard', '/profile', '/settings', '/sop-history'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
