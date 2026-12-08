import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.APP_URL || 'https://socialvault.example';
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/catalog', '/category/', '/product/', '/about', '/faq', '/contact', '/privacy', '/terms'],
        disallow: ['/dashboard/', '/wallet/', '/checkout', '/cart', '/orders/', '/auth/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
