'use client';

import React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { HelpCircle, Info, LifeBuoy, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const contactSchema = z.object({
  name: z.string().min(2, 'Please enter your name'),
  email: z.string().email('Please enter a valid email address'),
  topic: z.enum(['Order Question', 'Wallet & Deposit', 'Product Inquiry', 'Account Help']),
  message: z.string().min(10, 'Please include at least 10 characters in your message'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      email: '',
      topic: 'Product Inquiry',
      message: '',
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-lg border border-sv-primary/30 bg-sv-primary-container/10 px-3 py-1 text-xs font-semibold text-sv-primary">
          <Mail className="h-3.5 w-3.5" />
          Contact Social Vault
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-sv-on-surface sm:text-4xl">
          Get in Touch With Customer Support
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-sv-on-surface-variant">
          Have a question about a product specification, your USD wallet deposit, or an existing
          order? Review our Help &amp; FAQ or manage support tickets from your Buyer Dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form */}
        <section className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 sm:p-7 lg:col-span-7 space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-3.5 text-xs text-sv-on-surface-variant">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sv-primary" />
            <span>
              The support form is temporarily unavailable. Please email us directly or open a ticket
              from your Buyer Dashboard.
            </span>
          </div>

          <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-sv-on-surface">
              Send a Support Inquiry
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contact-name">Your Name</Label>
                <Input
                  id="contact-name"
                  placeholder="Your full name"
                  disabled
                  {...form.register('name')}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-sv-error">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-email">Email Address</Label>
                <Input
                  id="contact-email"
                  type="email"
                  placeholder="you@example.com"
                  disabled
                  {...form.register('email')}
                />
                {form.formState.errors.email && (
                  <p className="text-xs text-sv-error">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-topic">Topic</Label>
              <select
                id="contact-topic"
                disabled
                {...form.register('topic')}
                className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface disabled:opacity-60"
              >
                <option value="Product Inquiry">Product Inquiry</option>
                <option value="Order Question">Order Question</option>
                <option value="Wallet & Deposit">Wallet &amp; Deposit</option>
                <option value="Account Help">Account Help</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-message">Message</Label>
              <textarea
                id="contact-message"
                rows={5}
                disabled
                placeholder="Include your Order ID or question details..."
                {...form.register('message')}
                className="w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest p-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none disabled:opacity-60"
              />
              {form.formState.errors.message && (
                <p className="text-xs text-sv-error">
                  {form.formState.errors.message.message}
                </p>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full sm:w-auto" disabled>
              Support Form Unavailable
            </Button>
          </form>
        </section>

        {/* Direct Support Resources */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-sv-primary">
              <LifeBuoy className="h-5 w-5" />
              <h2 className="font-display text-base font-semibold text-sv-on-surface">
                Buyer Support Tickets
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-sv-on-surface-variant">
              Track inquiries tied to your orders and wallet directly from your Buyer Dashboard once
              you are signed in.
            </p>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/dashboard/support">Go to Support Tickets</Link>
            </Button>
          </div>

          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-sv-secondary">
              <HelpCircle className="h-5 w-5" />
              <h2 className="font-display text-base font-semibold text-sv-on-surface">
                Help Center &amp; FAQ
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-sv-on-surface-variant">
              Browse answers to common questions about browsing the catalog, managing your USD
              wallet, checking order statuses, and downloading files.
            </p>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/faq">Visit Help &amp; FAQ</Link>
            </Button>
          </div>
        </aside>
      </div>
    </main>
  );
}
