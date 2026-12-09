import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
import { SiteShell } from '@/components/layout/site-shell';

export const metadata: Metadata = {
  title: {
    default: 'Social Vault — Digital Asset Marketplace',
    template: '%s | Social Vault',
  },
  description:
    'Browse verified Facebook Business Managers, aged profiles, ad accounts, and pages with USD wallet checkout, clear order tracking, and downloads.',
  openGraph: {
    title: 'Social Vault — Digital Asset Marketplace',
    description:
      'Browse verified Facebook Business Managers, aged profiles, ad accounts, and pages with USD wallet checkout, clear order tracking, and downloads.',
    siteName: 'Social Vault',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Social Vault — Digital Asset Marketplace',
    description:
      'Browse verified Facebook Business Managers, aged profiles, ad accounts, and pages with USD wallet checkout, clear order tracking, and downloads.',
  },
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Social Vault',
  description:
    'Digital marketplace for Facebook business assets with USD wallet checkout and organized order downloads.',
  potentialAction: {
    '@type': 'SearchAction',
    target: '/search?q={search_term_string}',
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        {/* Applies the persisted theme before first paint to avoid a flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m='dark';var raw=localStorage.getItem('social-vault-buyer-store-v2');if(raw){var s=JSON.parse(raw).state;if(s&&s.theme){m=s.theme;}}var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body
        className="font-sans antialiased bg-sv-surface text-sv-on-surface min-h-screen"
        suppressHydrationWarning
      >
        <Providers>
          <SiteShell>{children}</SiteShell>
        </Providers>
      </body>
    </html>
  );
}
