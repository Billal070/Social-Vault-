'use client';

import React from 'react';
import Link from 'next/link';
import { useT } from '@/hooks/use-t';

export function Footer() {
  const { t } = useT();

  return (
    <footer className="mt-auto border-t border-sv-hairline bg-sv-surface-low">
      <div className="sv-shell grid grid-cols-1 gap-8 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-2">
          <Link href="/" className="inline-flex items-center gap-2.5 text-sv-on-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo.webp"
              alt=""
              width={28}
              height={28}
              loading="lazy"
              decoding="async"
              className="h-7 w-7 shrink-0 rounded-lg object-contain"
            />
            <span className="font-display text-lg font-bold tracking-tight">Social Vault</span>
          </Link>
          <p className="max-w-md text-sm text-sv-on-surface-variant leading-relaxed">
            {t('footer_tagline')}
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
              <Link href="/wallet" className="hover:text-sv-on-surface transition-colors">
                USD Wallet
              </Link>
            </li>
            <li>
              <Link href="/wallet/deposit" className="hover:text-sv-on-surface transition-colors">
                Deposit Funds
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-sv-on-surface transition-colors">
                Orders &amp; Downloads
              </Link>
            </li>
            <li>
              <Link href="/dashboard/support" className="hover:text-sv-on-surface transition-colors">
                Support Tickets
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-sv-hairline">
        <div className="sv-shell flex flex-col items-center justify-between gap-3 py-5 text-xs text-sv-on-surface-variant sm:flex-row">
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
