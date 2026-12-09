'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Info, MessageSquare, Paperclip, Plus, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import type { TicketCategory, TicketPriority } from '@/types';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const ticketSchema = z.object({
  subject: z.string().min(5, 'Enter a concise ticket subject (5+ characters)'),
  category: z.enum([
    'Deposit Verification',
    'Order & Delivery',
    'Product Replacement',
    'Account & Security',
    'General Inquiry',
  ]),
  priority: z.enum(['Low', 'Normal', 'High', 'Urgent']),
  relatedOrderId: z.string().optional(),
  message: z.string().min(10, 'Provide at least 10 characters describing your issue'),
});

type TicketFormValues = z.infer<typeof ticketSchema>;

export default function DashboardSupportPage() {
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const tickets = useVaultStore((s) => s.tickets);
  const orders = useVaultStore((s) => s.orders);
  const createSupportTicket = useVaultStore((s) => s.createSupportTicket);
  const replySupportTicket = useVaultStore((s) => s.replySupportTicket);
  const closeSupportTicket = useVaultStore((s) => s.closeSupportTicket);

  const signedIn = mounted && isAuthenticated;

  const [selectedId, setSelectedId] = useState<string>(tickets[0]?.id ?? '');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newAttachment, setNewAttachment] = useState<string | undefined>(undefined);
  const [replyBody, setReplyBody] = useState('');
  const [replyAttachment, setReplyAttachment] = useState<string | undefined>(undefined);

  const activeTicket = tickets.find((t) => t.id === selectedId) ?? tickets[0];

  const form = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      subject: '',
      category: 'Order & Delivery',
      priority: 'Normal',
      relatedOrderId: '',
      message: '',
    },
  });

  const onCreate = (values: TicketFormValues) => {
    const created = createSupportTicket({
      subject: values.subject,
      category: values.category as TicketCategory,
      priority: values.priority as TicketPriority,
      relatedOrderId: values.relatedOrderId,
      message: values.message,
      attachmentName: newAttachment,
    });
    if (!created) {
      toast.error('Support ticket submission is currently unavailable.');
      return;
    }
    setSelectedId(created.id);
    setNewAttachment(undefined);
    form.reset();
    setDialogOpen(false);
    toast.success(`Support ticket #${created.id} created`);
  };

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyBody.trim()) return;
    replySupportTicket(activeTicket.id, replyBody, replyAttachment);
    setReplyBody('');
    setReplyAttachment(undefined);
    toast.success('Reply added to ticket conversation');
  };

  return (
    <DashboardShell
      title="Support Tickets"
      subtitle="Create and track customer support tickets for deposits, orders, and account assistance."
      headerRight={
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button disabled={!signedIn}>
              <Plus className="h-4 w-4" />
              New Support Ticket
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Support Ticket</DialogTitle>
              <DialogDescription>
                Provide details about your order, deposit, or account question.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onCreate)} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tk-subject">Subject</Label>
                <Input
                  id="tk-subject"
                  placeholder="Summarize your support request"
                  {...form.register('subject')}
                />
                {form.formState.errors.subject && (
                  <p className="text-xs text-sv-error">
                    {form.formState.errors.subject.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="tk-category">Category</Label>
                  <select
                    id="tk-category"
                    {...form.register('category')}
                    className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface"
                  >
                    <option value="Deposit Verification">Deposit Verification</option>
                    <option value="Order & Delivery">Order &amp; Delivery</option>
                    <option value="Product Replacement">Product Replacement</option>
                    <option value="Account & Security">Account &amp; Security</option>
                    <option value="General Inquiry">General Inquiry</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tk-priority">Priority</Label>
                  <select
                    id="tk-priority"
                    {...form.register('priority')}
                    className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface"
                  >
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tk-order">Related Order ID (Optional)</Label>
                <select
                  id="tk-order"
                  {...form.register('relatedOrderId')}
                  className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface"
                >
                  <option value="">None</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.id} — {o.items[0]?.productName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tk-msg">Message</Label>
                <textarea
                  id="tk-msg"
                  rows={4}
                  placeholder="Describe your question, transaction reference, or order ID..."
                  {...form.register('message')}
                  className="w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest p-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none"
                />
                {form.formState.errors.message && (
                  <p className="text-xs text-sv-error">
                    {form.formState.errors.message.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tk-file">Attachment (Optional)</Label>
                <input
                  id="tk-file"
                  type="file"
                  onChange={(e) => setNewAttachment(e.target.files?.[0]?.name)}
                  className="block w-full text-xs text-sv-on-surface-variant file:mr-3 file:rounded-lg file:border-0 file:bg-sv-surface-high file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sv-on-surface"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Submit Ticket</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      }
    >
      {!signedIn && (
        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">
            Support ticket creation requires an active customer account. Sign in once account
            services are connected to open and track tickets.
          </p>
        </div>
      )}

      {tickets.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <MessageSquare className="mx-auto h-9 w-9 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            You haven&apos;t created any support tickets yet.
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Your support conversations and replies will appear here once you open a ticket.
          </p>
        </div>
      ) : (
        /* Split Ticket List + Conversation */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            {tickets.map((t) => {
              const selected = activeTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-sv-primary bg-sv-surface-high'
                      : 'border-sv-outline-variant bg-sv-surface-container hover:bg-sv-surface-low'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-sv-primary">#{t.id}</span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                        t.status === 'Resolved' || t.status === 'Closed'
                          ? 'border-sv-secondary/35 bg-sv-secondary/10 text-sv-secondary'
                          : 'border-sv-tertiary/35 bg-sv-tertiary/10 text-sv-tertiary'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-sm font-semibold text-sv-on-surface">
                    {t.subject}
                  </p>
                  <p className="mt-1 text-xs text-sv-on-surface-variant">
                    {t.category} · {t.priority}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container lg:col-span-8">
            {activeTicket ? (
              <div className="flex h-full flex-col">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sv-outline-variant p-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-sv-primary">
                        #{activeTicket.id}
                      </span>
                      <span className="text-xs text-sv-on-surface-variant">
                        {activeTicket.category} · Priority: {activeTicket.priority}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-semibold text-sv-on-surface">
                      {activeTicket.subject}
                    </h2>
                  </div>
                  {activeTicket.status !== 'Closed' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        closeSupportTicket(activeTicket.id);
                        toast.info(`Ticket #${activeTicket.id} closed`);
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Close Ticket
                    </Button>
                  )}
                </div>

                <div className="flex-1 space-y-4 p-5 max-h-[420px] overflow-y-auto">
                  {activeTicket.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl border p-4 text-sm ${
                        msg.sender === 'buyer'
                          ? 'ml-6 border-sv-primary/30 bg-sv-primary-container/10'
                          : 'mr-6 border-sv-outline-variant bg-sv-surface-low'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-sv-on-surface">{msg.senderName}</span>
                        <span className="text-sv-on-surface-variant tabular-nums">
                          {new Date(msg.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-2 leading-relaxed text-sv-on-surface">{msg.body}</p>
                      {msg.attachmentName && (
                        <p className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-sv-primary">
                          <Paperclip className="h-3 w-3" />
                          {msg.attachmentName}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleReply}
                  className="border-t border-sv-outline-variant p-4 space-y-3"
                >
                  <textarea
                    rows={2}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Write a reply to Social Vault Support..."
                    className="w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest p-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-sv-on-surface-variant cursor-pointer hover:text-sv-on-surface">
                      <Paperclip className="h-3.5 w-3.5" />
                      <span>{replyAttachment ?? 'Attach screenshot/file'}</span>
                      <input
                        type="file"
                        className="sr-only"
                        onChange={(e) => setReplyAttachment(e.target.files?.[0]?.name)}
                      />
                    </label>
                    <Button type="submit" size="sm" disabled={!replyBody.trim()}>
                      <Send className="h-3.5 w-3.5" />
                      Send Reply
                    </Button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <MessageSquare className="h-8 w-8 text-sv-on-surface-variant" />
                <p className="mt-2 text-sm text-sv-on-surface-variant">
                  Select a ticket to view the conversation.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
