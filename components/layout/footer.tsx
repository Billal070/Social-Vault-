'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, MessageCircle, Shield } from 'lucide-react';
import { useT } from '@/hooks/use-t';
import { TELEGRAM_LINKS } from '@/data/mock-data';

export function Footer() {
  const { t } = useT();

  return (
    <footer className="mt-auto border-t border-sv-outline-variant bg-sv-surface-low">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:px-8">
        <div className="space-y-3 lg:col-span-2">
          <Link href="/" className="inline-flex items-center gap-2.5 text-sv-on-surface">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sv-primary-container text-sv-on-primary-container">
              <Shield className="h-4 w-4 stroke-[2.2]" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">Social Vault</span>
          </Link>
          <p className="max-w-md text-sm text-sv-on-surface-variant leading-relaxed">
            {t('footer_tagline')}
          </p>
          <p className="text-xs text-sv-on-surface-variant pt-1">
            Frontend Preview Environment · Wallet balances, deposits, and sample order files are simulated locally in your browser.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-sv-on-surface">Marketplace</h3>
          <ul className="space-y-2 text-sm text-sv-on-surface-variant">
            <li>
              <Link href="/catalog" className="hover:text-sv-on-surface transition-colors">
                Product Catalog
              </Link>
            </li>
            <li>
              <Link
                href="/category/facebook-business-managers"
                className="hover:text-sv-on-surface transition-colors"
              >
                Facebook Business Managers
              </Link>
            </li>
            <li>
              <Link
                href="/category/facebook-aged-profiles"
                className="hover:text-sv-on-surface transition-colors"
              >
                Aged Facebook Profiles
              </Link>
            </li>
            <li>
              <Link href="/recently-viewed" className="hover:text-sv-on-surface transition-colors">
                Recently Viewed
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-sv-on-surface transition-colors">
                Wishlist
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-sv-on-surface">Company &amp; Help</h3>
          <ul className="space-y-2 text-sm text-sv-on-surface-variant">
            <li>
              <Link href="/about" className="hover:text-sv-on-surface transition-colors">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-sv-on-surface transition-colors">
                Help &amp; FAQ
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-sv-on-surface transition-colors">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-sv-on-surface transition-colors">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-sv-on-surface transition-colors">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-sv-on-surface">Wallet &amp; Support</h3>
          <ul className="space-y-2 text-sm text-sv-on-surface-variant">
            <li>
              <Link href="/wallet/deposit" className="hover:text-sv-on-surface transition-colors">
                Crypto Deposit (Min $0.20)
              </Link>
            </li>
            <li>
              <Link href="/dashboard/support" className="hover:text-sv-on-surface transition-colors">
                Support Tickets
              </Link>
            </li>
            <li>
              <a
                href={TELEGRAM_LINKS.supportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sv-primary hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Telegram Support
              </a>
            </li>
            <li>
              <a
                href={TELEGRAM_LINKS.channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-sv-on-surface transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Official Telegram Channel
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-sv-outline-variant">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-sv-on-surface-variant sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Social Vault. All rights reserved. Currency: USD ($).</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy" className="hover:text-sv-on-surface transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-sv-on-surface transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link href="/dashboard/security" className="hover:text-sv-on-surface transition-colors">
              Account Security
            </Link>
            <Link href="/auth/sign-in" className="hover:text-sv-on-surface transition-colors">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
