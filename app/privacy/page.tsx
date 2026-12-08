import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy — Social Vault',
  description:
    'Read how Social Vault handles customer account preferences, order records, and privacy settings.',
};

const SECTIONS = [
  {
    title: '1. Information You Provide',
    body: 'When using Social Vault, you may provide account details such as your display name, email address, region, language preference, order history selections, and support ticket messages. In this frontend preview environment, these preferences and simulated records are stored locally in your browser so you can explore the full interface without transmitting personal data to an external server.',
  },
  {
    title: '2. How Information Is Used',
    body: 'Account information is used solely to display your saved preferences, maintain your shopping cart and wishlist, show your USD wallet and order history, and provide customer support responses.',
  },
  {
    title: '3. Local Browser Storage',
    body: 'To provide a responsive experience across sessions, your theme choice (Dark, Light, or System), language selection (English, Chinese, or Vietnamese), search history, wishlist, and cart items are persisted in local browser storage. You can clear this data at any time through your browser settings.',
  },
  {
    title: '4. Security & Privacy Controls',
    body: 'Inside Account Settings and Security & Login, customers can review active sessions, toggle balance masking in the navigation bar, and manage notification preferences. Please avoid entering sensitive real-world financial credentials or live private keys in this frontend preview.',
  },
  {
    title: '5. Contacting Us About Privacy',
    body: 'If you have questions about your account data or privacy preferences, please contact our support team through the Contact Us page or open a ticket in your Buyer Dashboard.',
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3 border-b border-sv-outline-variant pb-6">
        <span className="inline-flex items-center gap-2 rounded-lg border border-sv-primary/30 bg-sv-primary-container/10 px-3 py-1 text-xs font-semibold text-sv-primary">
          <Shield className="h-3.5 w-3.5" />
          Legal
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-sv-on-surface sm:text-4xl">
          Privacy Policy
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
        Looking for our marketplace rules? Review our{' '}
        <Link href="/terms" className="font-semibold text-sv-primary hover:underline">
          Terms and Conditions
        </Link>{' '}
        or reach out via{' '}
        <Link href="/contact" className="font-semibold text-sv-primary hover:underline">
          Contact Us
        </Link>
        .
      </p>
    </main>
  );
}
