'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Header } from './header';
import { Footer } from './footer';

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Auth and maintenance pages render without the storefront chrome.
  const isBarePage =
    pathname.startsWith('/auth') || pathname.startsWith('/maintenance');

  if (isBarePage) {
    return <div className="min-h-screen flex flex-col bg-sv-surface">{children}</div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-sv-surface">
      <Header />
      <div className="flex-1 flex flex-col">{children}</div>
      <Footer />
    </div>
  );
}
