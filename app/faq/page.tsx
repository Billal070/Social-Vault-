import type { Metadata } from 'next';
import Link from 'next/link';
import { HelpCircle, LifeBuoy, MessageSquare } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/controls';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Help & FAQ — Social Vault',
  description:
    'Find answers about browsing products, funding your USD wallet, placing orders, accessing digital downloads, and contacting Social Vault support.',
};

const FAQ_SECTIONS = [
  {
    category: 'Browsing & Ordering',
    items: [
      {
        q: 'What products are available on Social Vault?',
        a: 'Social Vault currently focuses on Facebook business digital assets, including Business Managers (BM1, BM3, BM5, BM10), aged profiles, advertising accounts, established brand pages, and ID-verified profiles. Additional categories are planned for future releases.',
      },
      {
        q: 'How do I find the right product specification?',
        a: 'Use the Product Catalog filters to narrow listings by category, keyword, price range, and stock availability. Each product page lists its detailed specifications, available variants, pricing, and customer reviews.',
      },
      {
        q: 'Can I apply a coupon code to my order?',
        a: 'Yes. Add products to your shopping cart and enter an active coupon code in the Coupon Code field on either the Cart or Checkout page to preview your updated subtotal and discount before confirming.',
      },
    ],
  },
  {
    category: 'USD Wallet & Deposits',
    items: [
      {
        q: 'What currency does Social Vault use?',
        a: 'All prices, wallet balances, deposit amounts, and transaction logs are displayed in United States Dollars (USD).',
      },
      {
        q: 'What is the minimum wallet deposit amount?',
        a: 'The minimum deposit amount is $0.20 USD. You can choose a preset amount or enter any custom amount of $0.20 or higher on the Wallet Deposit page.',
      },
      {
        q: 'How do I check the status of my deposit?',
        a: 'Every submitted deposit appears under Wallet > Deposit History and in your Buyer Dashboard, showing its current status (Pending, Confirming, Under Review, Approved, Rejected, or Expired) along with your submitted transaction reference.',
      },
    ],
  },
  {
    category: 'Orders & Downloads',
    items: [
      {
        q: 'Where do I find my purchased orders and files?',
        a: 'Open My Orders or Dashboard > Downloads to see all past orders, order statuses, transaction references, and available download files.',
      },
      {
        q: 'Will files download automatically after checkout?',
        a: 'No. Files only download when you explicitly click the Download button on your Order Details or Downloads page, so you stay in control of when and where files are saved.',
      },
      {
        q: 'Can I re-download a file from an earlier order?',
        a: 'Yes. Completed orders remain accessible in your Order History and Downloads section, where you can download your order file again and view your download history.',
      },
    ],
  },
  {
    category: 'Account & Support',
    items: [
      {
        q: 'Which languages and themes are supported?',
        a: 'Social Vault supports English, Chinese, and Vietnamese, as well as Dark, Light, and System color themes. You can change both anytime from the top navigation bar or your Profile settings.',
      },
      {
        q: 'How can I contact customer support?',
        a: 'You can open a support ticket from your Buyer Dashboard (with optional order linking and file attachments), use our Contact Us form, or message our Telegram support desk.',
      },
    ],
  },
];

export default function FaqPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_SECTIONS.flatMap((section) =>
      section.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    ),
  };

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-lg border border-sv-primary/30 bg-sv-primary-container/10 px-3 py-1 text-xs font-semibold text-sv-primary">
          <HelpCircle className="h-3.5 w-3.5" />
          Customer Help Center
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-sv-on-surface sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="text-sm leading-relaxed text-sv-on-surface-variant">
          Clear guidance on browsing products, managing your USD wallet, checking order statuses,
          and downloading your purchased files.
        </p>
      </div>

      <div className="space-y-6">
        {FAQ_SECTIONS.map((section) => (
          <section
            key={section.category}
            className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6"
          >
            <h2 className="mb-2 font-display text-lg font-semibold text-sv-on-surface">
              {section.category}
            </h2>
            <Accordion type="single" collapsible className="w-full">
              {section.items.map((item, idx) => (
                <AccordionItem key={item.q} value={`${section.category}-${idx}`}>
                  <AccordionTrigger>{item.q}</AccordionTrigger>
                  <AccordionContent>{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        ))}
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-lg font-semibold text-sv-on-surface">
            Still need assistance?
          </h2>
          <p className="mt-0.5 text-xs text-sv-on-surface-variant">
            Open a support ticket in your dashboard or send us a message directly.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild size="sm">
            <Link href="/dashboard/support">
              <LifeBuoy className="h-4 w-4" />
              Support Tickets
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/contact">
              <MessageSquare className="h-4 w-4" />
              Contact Us
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
