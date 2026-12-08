'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CheckCircle2,
  ExternalLink,
  LifeBuoy,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { TELEGRAM_LINKS } from '@/data/mock-data';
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
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      email: '',
      topic: 'Product Inquiry',
      message: '',
    },
  });

  const onSubmit = () => {
    setSubmitted(true);
    form.reset();
    toast.success('Message received (Frontend preview submission)');
  };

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
          order? Send a message below or open a tracked ticket from your Buyer Dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form */}
        <section className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 sm:p-7 lg:col-span-7">
          {submitted ? (
            <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sv-secondary/15 text-sv-secondary">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="font-display text-xl font-bold text-sv-on-surface">
                Message Submitted
              </h2>
              <p className="max-w-md text-sm text-sv-on-surface-variant">
                Thank you for reaching out. In this frontend preview, messages are simulated
                locally. For tracked conversations tied to your orders, you can also use Support
                Tickets in your dashboard.
              </p>
              <div className="flex gap-3 pt-2">
                <Button onClick={() => setSubmitted(false)} variant="outline">
                  Send Another Message
                </Button>
                <Button asChild>
                  <Link href="/dashboard/support">Open Support Tickets</Link>
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-sv-on-surface">
                Send a Support Inquiry
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="contact-name">Your Name</Label>
                  <Input
                    id="contact-name"
                    placeholder="Alex Mercer"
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
                    placeholder="you@domain.com"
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
                  {...form.register('topic')}
                  className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface"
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
                  placeholder="Include your Order ID or question details..."
                  {...form.register('message')}
                  className="w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest p-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none"
                />
                {form.formState.errors.message && (
                  <p className="text-xs text-sv-error">
                    {form.formState.errors.message.message}
                  </p>
                )}
              </div>

              <Button type="submit" size="lg" className="w-full sm:w-auto">
                <Send className="h-4 w-4" />
                Send Message
              </Button>
            </form>
          )}
        </section>

        {/* Direct Support Channels */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-sv-primary">
              <LifeBuoy className="h-5 w-5" />
              <h2 className="font-display text-base font-semibold text-sv-on-surface">
                Buyer Support Tickets
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-sv-on-surface-variant">
              Already have an account? Open a support ticket directly from your Buyer Dashboard to
              attach files, reference an order ID, and track replies in one thread.
            </p>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/dashboard/support">Go to Support Tickets</Link>
            </Button>
          </div>

          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-sv-secondary">
              <MessageCircle className="h-5 w-5" />
              <h2 className="font-display text-base font-semibold text-sv-on-surface">
                Telegram Channels (Placeholder Links)
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-sv-on-surface-variant">
              Connect via our support desk or follow marketplace announcements on Telegram.
            </p>
            <div className="space-y-2 pt-1">
              <a
                href={TELEGRAM_LINKS.supportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-lg border border-sv-primary/35 bg-sv-primary-container/10 px-3.5 py-2.5 text-xs font-semibold text-sv-primary hover:bg-sv-primary-container/20"
              >
                <span>Telegram Support ({TELEGRAM_LINKS.supportHandle})</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={TELEGRAM_LINKS.channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-lg border border-sv-outline-variant bg-sv-surface-low px-3.5 py-2.5 text-xs font-semibold text-sv-on-surface hover:border-sv-primary/40"
              >
                <span>Official Channel ({TELEGRAM_LINKS.channelHandle})</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
