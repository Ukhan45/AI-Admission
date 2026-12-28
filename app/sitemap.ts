import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { POSTS } from '@/lib/blog';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['', '/about', '/contact', '/abroad-guide', '/blog', '/privacy', '/terms', ...POSTS.map((p) => `/blog/${p.slug}`)];
  return pages.map((path) => ({ url: `${SITE_URL}${path}` }));
}
