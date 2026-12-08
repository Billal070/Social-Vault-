import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Download,
  Globe,
  LifeBuoy,
  Shield,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'About Us — Social Vault Digital Marketplace',
  description:
    'Learn what Social Vault offers, how our USD wallet and digital product catalog work, and how customers access orders and support.',
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="space-y-4">
        <span className="inline-flex items-center gap-2 rounded-lg border border-sv-primary/30 bg-sv-primary-container/10 px-3 py-1 text-xs font-semibold text-sv-primary">
          <Shield className="h-3.5 w-3.5" />
          About Social Vault
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-sv-on-surface sm:text-4xl">
          A Structured Digital Marketplace Built for Clarity and Speed
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-sv-on-surface-variant">
          Social Vault is an online digital marketplace focused on Facebook business assets,
          including Business Managers, aged profiles, ad accounts, and established pages. Our goal
          is to make browsing specifications, managing your USD wallet balance, tracking orders,
          and downloading purchased files straightforward from one account.
        </p>
      </section>

      {/* How It Works */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-sv-on-surface">
          How Purchasing Works on Social Vault
        </h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              icon: Wallet,
              step: '01',
              title: 'Fund Your USD Wallet',
              desc: 'Add funds to your Social Vault account in USD starting from $0.20, and track every deposit request status directly inside your dashboard.',
            },
            {
              icon: ShoppingBag,
              step: '02',
              title: 'Browse & Order',
              desc: 'Filter products by category, price, and availability. Review clear product specifications, select options, apply eligible coupons, and confirm your order.',
            },
            {
              icon: Download,
              step: '03',
              title: 'Access Your Downloads',
              desc: 'View order details anytime in your account history and click Download whenever you are ready to save your order file locally.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sv-primary-container/15 text-sv-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-sv-on-surface-variant">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-sv-on-surface">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-sv-on-surface-variant">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Customer Experience Pillars */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-6 space-y-2.5">
          <div className="flex items-center gap-2.5 text-sv-secondary">
            <Globe className="h-5 w-5" />
            <h3 className="font-display text-base font-semibold text-sv-on-surface">
              International Language &amp; USD Support
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-sv-on-surface-variant">
            Switch seamlessly between English, Chinese, and Vietnamese across the marketplace while
            keeping all pricing, wallet balances, and transaction histories standardized in USD.
          </p>
        </div>

        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-6 space-y-2.5">
          <div className="flex items-center gap-2.5 text-sv-primary">
            <LifeBuoy className="h-5 w-5" />
            <h3 className="font-display text-base font-semibold text-sv-on-surface">
              Direct Customer Support
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-sv-on-surface-variant">
            Open a support ticket directly from your Buyer Dashboard for order, deposit, or account
            questions, or reach out through our official Telegram support channels.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-sv-outline-variant bg-sv-surface-container p-7 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-sv-on-surface">
            Ready to explore our product catalog?
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Compare available Facebook business assets or review answers in our Help &amp; FAQ.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/catalog">
              Explore Catalog
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/contact">Contact Support</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
