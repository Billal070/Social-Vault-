import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions — Social Vault',
  description:
    'Review the customer terms and conditions governing account access, USD wallet usage, orders, and downloads on Social Vault.',
};

const SECTIONS = [
  {
    title: '1. Marketplace Scope & Frontend Preview',
    body: 'Social Vault provides a digital marketplace interface for browsing Facebook business digital assets, managing a USD wallet balance, placing orders, and accessing order downloads. This build operates in a simulated frontend environment using local sample data—no real financial transactions, live cryptocurrency transfers, or live account credentials are processed here.',
  },
  {
    title: '2. Buyer Accounts',
    body: 'Customers are responsible for maintaining the confidentiality of their account credentials and reviewing their active sessions inside the Security & Login section. Please notify support immediately if you notice unauthorized account activity.',
  },
  {
    title: '3. Pricing, Currency & USD Wallet',
    body: 'All product prices, discounts, coupons, and wallet balances on Social Vault are denominated exclusively in USD ($). Deposits submitted through the Wallet Deposit interface require a minimum amount of $0.20 USD and display clear status updates in Deposit History.',
  },
  {
    title: '4. Orders & Digital Downloads',
    body: 'Before confirming an order at checkout, please review product specifications, selected variants, quantities, and total cost. Completed orders appear in your Order History and Downloads section, where you may click Download to save your sample order file when ready.',
  },
  {
    title: '5. Customer Support & Inquiries',
    body: 'Questions regarding orders, deposits, or product listings can be submitted through the Buyer Dashboard Support Tickets center or via our Contact Us page.',
  },
];

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3 border-b border-sv-outline-variant pb-6">
        <span className="inline-flex items-center gap-2 rounded-lg border border-sv-primary/30 bg-sv-primary-container/10 px-3 py-1 text-xs font-semibold text-sv-primary">
          <FileText className="h-3.5 w-3.5" />
          Legal
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-sv-on-surface sm:text-4xl">
          Terms &amp; Conditions
        </h1>
        <p className="text-xs text-sv-on-surface-variant">Last updated: December 2026</p>
      </div>

      <div className="space-y-6">
        {SECTIONS.map((sec) => (
          <section
            key={sec.title}
            className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-2.5"
          >
            <h2 className="font-display text-lg font-semibold text-sv-on-surface">{sec.title}</h2>
            <p className="text-sm leading-relaxed text-sv-on-surface-variant">{sec.body}</p>
          </section>
        ))}
      </div>

      <p className="text-xs text-sv-on-surface-variant">
        Please also review our{' '}
        <Link href="/privacy" className="font-semibold text-sv-primary hover:underline">
          Privacy Policy
        </Link>{' '}
        or visit our{' '}
        <Link href="/faq" className="font-semibold text-sv-primary hover:underline">
          Help &amp; FAQ
        </Link>
        .
      </p>
    </main>
  );
}
