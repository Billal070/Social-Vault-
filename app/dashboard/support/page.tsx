'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Info, MessageSquare, Paperclip, Plus, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { listOrders } from '@/services/order-service';
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
  closeTicket,
  createSupportTicket,
  downloadTicketAttachment,
  isTerminalTicketStatus,
  listMyTickets,
  listTicketMessages,
  replyToTicket,
  type TicketPriority,
} from '@/services/support-service';
import {
  SUPPORT_ATTACHMENT_EXTENSIONS,
  SUPPORT_ATTACHMENT_LIMITS,
  validateAttachmentBatch,
} from '@/lib/support-attachments';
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

const ACCEPT_ATTACHMENTS = SUPPORT_ATTACHMENT_EXTENSIONS.map((ext) => `.${ext}`).join(',');

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function mergeFiles(
  current: File[],
  incoming: FileList | null
): { files: File[]; error: string | null } {
  const next = [...current, ...Array.from(incoming ?? [])];
  const error = validateAttachmentBatch(
    next.map((file) => ({ name: file.name, size: file.size, type: file.type }))
  );
  return error ? { files: current, error } : { files: next, error: null };
}

const STATUS_STYLES: Record<string, string> = {
  open: 'border-sv-primary/35 bg-sv-primary-container/15 text-sv-primary',
  in_progress: 'border-sv-primary/35 bg-sv-primary-container/15 text-sv-primary',
  awaiting_buyer: 'border-sv-tertiary/35 bg-sv-tertiary/10 text-sv-tertiary',
  waiting_for_support: 'border-sv-tertiary/35 bg-sv-tertiary/10 text-sv-tertiary',
  resolved: 'border-sv-secondary/35 bg-sv-secondary/10 text-sv-secondary',
  closed: 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant',
};

export default function DashboardSupportPage() {
  const mounted = useMounted();
  const queryClient = useQueryClient();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);

  const signedIn = mounted && isAuthenticated;

  const [selectedId, setSelectedId] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [replyBody, setReplyBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('normal');
  const [relatedOrderId, setRelatedOrderId] = useState('');
  const [relatedTicketId, setRelatedTicketId] = useState('');
  const [message, setMessage] = useState('');

  const [newTicketFiles, setNewTicketFiles] = useState<File[]>([]);
  const [composerFiles, setComposerFiles] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);
  const newTicketInputRef = useRef<HTMLInputElement>(null);
  const composerInputRef = useRef<HTMLInputElement>(null);
  const newTicketRequestId = useRef<string | null>(null);
  const replyRequestId = useRef<string | null>(null);

  const ticketsQuery = useQuery({
    queryKey: ['buyer-support-tickets'],
    queryFn: () => listMyTickets(50),
    enabled: signedIn,
    staleTime: 15_000,
  });
  const tickets = ticketsQuery.data ?? [];

  const ordersQuery = useQuery({
    queryKey: ['buyer-orders'],
    queryFn: () => listOrders(50),
    enabled: signedIn && dialogOpen,
    staleTime: 15_000,
  });
  const orders = ordersQuery.data ?? [];

  const activeTicket = tickets.find((t) => t.id === selectedId) ?? tickets[0];
  const activeIsTerminal = activeTicket
    ? isTerminalTicketStatus(activeTicket.status)
    : false;
  const resolvedTickets = tickets.filter((t) =>
    isTerminalTicketStatus(t.status),
  );

  useEffect(() => {
    if (!selectedId && tickets[0]) setSelectedId(tickets[0].id);
  }, [selectedId, tickets]);

  const messagesQuery = useQuery({
    queryKey: ['buyer-ticket-messages', activeTicket?.id],
    queryFn: () => listTicketMessages(activeTicket!.id),
    enabled: signedIn && Boolean(activeTicket?.id),
    staleTime: 5_000,
  });
  const messages = messagesQuery.data ?? [];

  const refreshTicket = async (ticketId: string) => {
    await queryClient.invalidateQueries({ queryKey: ['buyer-support-tickets'] });
    await queryClient.invalidateQueries({ queryKey: ['buyer-ticket-messages', ticketId] });
  };

  const onCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!signedIn || submitting) return;
    setSubmitting(true);
    const requestId =
      newTicketRequestId.current ?? (newTicketRequestId.current = crypto.randomUUID());

    const res = await createSupportTicket({
      subject,
      message,
      priority,
      orderId: relatedOrderId || null,
      relatedTicketId: relatedTicketId || null,
      files: newTicketFiles,
      requestId,
    });
    setSubmitting(false);
    if (!res.ok) {
      toast.error('Ticket could not be created', { description: res.message });
      return;
    }
    newTicketRequestId.current = null;
    setSelectedId(res.ticketId);
    setSubject('');
    setPriority('normal');
    setRelatedOrderId('');
    setRelatedTicketId('');
    setMessage('');
    setNewTicketFiles([]);
    setAttachmentError(null);
    setDialogOpen(false);
    await refreshTicket(res.ticketId);
    toast.success('Support ticket created');
  };

  const handleReply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (
      !activeTicket ||
      activeIsTerminal ||
      (!replyBody.trim() && composerFiles.length === 0) ||
      submitting
    )
      return;
    setSubmitting(true);
    const requestId =
      replyRequestId.current ?? (replyRequestId.current = crypto.randomUUID());
    const res = await replyToTicket(activeTicket.id, replyBody, {
      files: composerFiles,
      requestId,
    });
    setSubmitting(false);
    if (!res.ok) {
      toast.error('Reply could not be sent', { description: res.message });
      return;
    }
    replyRequestId.current = null;
    setReplyBody('');
    setComposerFiles([]);
    setComposerError(null);
    await refreshTicket(activeTicket.id);
  };

  const handleDownloadAttachment = async (attachmentId: string) => {
    const file = await downloadTicketAttachment(attachmentId);
    if (!file) {
      toast.error('This attachment could not be downloaded right now.');
      return;
    }
    const link = document.createElement('a');
    link.href = file.signedUrl;
    link.download = file.fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleClose = async () => {
    if (!activeTicket || activeIsTerminal) return;
    const res = await closeTicket(activeTicket.id);
    if (!res.ok) {
      toast.error('Ticket could not be closed', { description: res.message });
      return;
    }
    await refreshTicket(activeTicket.id);
    toast.success('Ticket marked as resolved');
  };

  return (
    <DashboardShell
      title="Support Tickets"
      subtitle="Open tickets, follow replies from Social Vault Support, and review your conversation history."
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
                Describe your order, deposit, or account question. Our support team replies in
                the conversation.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={onCreate} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tk-subject">Subject</Label>
                <Input
                  id="tk-subject"
                  placeholder="Summarize your support request"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="tk-priority">Priority</Label>
                  <select
                    id="tk-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TicketPriority)}
                    className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tk-order">Related Order (Optional)</Label>
                  <select
                    id="tk-order"
                    value={relatedOrderId}
                    onChange={(e) => setRelatedOrderId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface"
                  >
                    <option value="">None</option>
                    {orders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.transactionRef} · {o.items[0]?.productName ?? 'Order'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tk-related-ticket">Related Resolved Ticket (Optional)</Label>
                <select
                  id="tk-related-ticket"
                  value={relatedTicketId}
                  onChange={(e) => setRelatedTicketId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface"
                >
                  <option value="">None</option>
                  {resolvedTickets.map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.id.slice(0, 8)} · {t.subject}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-sv-on-surface-variant">
                  Resolved and closed tickets are read-only. Reference one here when you need
                  follow-up help.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tk-msg">Message</Label>
                <textarea
                  id="tk-msg"
                  rows={4}
                  placeholder="Describe your question, transaction reference, or order ID..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest p-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <Label>Attachments (optional)</Label>
                <input
                  ref={newTicketInputRef}
                  type="file"
                  multiple
                  accept={ACCEPT_ATTACHMENTS}
                  className="hidden"
                  onChange={(event) => {
                    const merged = mergeFiles(newTicketFiles, event.target.files);
                    setNewTicketFiles(merged.files);
                    setAttachmentError(merged.error);
                    event.target.value = '';
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => newTicketInputRef.current?.click()}
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  Add files
                </Button>
                <p className="text-[11px] text-sv-on-surface-variant">
                  Screenshots and documents: PNG, JPG, WEBP, PDF, TXT, DOCX, XLSX, XLS, CSV.
                  Up to {SUPPORT_ATTACHMENT_LIMITS.maxFilesForNewTicket} files, 10 MB each.
                </p>

                {newTicketFiles.length > 0 && (
                  <ul className="space-y-1.5">
                    {newTicketFiles.map((file, index) => (
                      <li
                        key={`${file.name}-${index}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-sv-outline-variant bg-sv-surface-low px-3 py-2 text-xs"
                      >
                        <span className="min-w-0 truncate font-mono text-sv-on-surface">
                          {file.name}{' '}
                          <span className="text-sv-on-surface-variant">
                            · {formatBytes(file.size)}
                          </span>
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          className="shrink-0 text-sv-on-surface-variant hover:text-sv-error"
                          onClick={() =>
                            setNewTicketFiles((current) =>
                              current.filter((_, fileIndex) => fileIndex !== index)
                            )
                          }
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {attachmentError && <p className="text-xs text-sv-error">{attachmentError}</p>}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Uploading…' : 'Submit Ticket'}
                </Button>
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
            Sign in to open and track support tickets.
          </p>
        </div>
      )}

      {signedIn && ticketsQuery.isPending ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center text-sm text-sv-on-surface-variant">
          Loading your tickets…
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <MessageSquare className="mx-auto h-9 w-9 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            {signedIn ? 'You haven’t created any support tickets yet.' : 'No tickets to show.'}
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
                    <span className="truncate font-mono text-[11px] font-semibold text-sv-on-surface-variant">
                      #{t.id.slice(0, 8)}
                    </span>
                    <span
                      className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-semibold ${
                        STATUS_STYLES[t.status] ?? STATUS_STYLES.open
                      }`}
                    >
                      {TICKET_STATUS_LABELS[t.status]}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-sm font-semibold text-sv-on-surface">
                    {t.subject}
                  </p>
                  <p className="mt-1 text-xs text-sv-on-surface-variant">
                    {TICKET_PRIORITY_LABELS[t.priority]} priority
                    {t.orderReference ? ` · Order ${t.orderReference}` : ''}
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-sv-primary">
                        #{activeTicket.id.slice(0, 8)}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                          STATUS_STYLES[activeTicket.status] ?? STATUS_STYLES.open
                        }`}
                      >
                        {TICKET_STATUS_LABELS[activeTicket.status]}
                      </span>
                      <span className="text-xs text-sv-on-surface-variant">
                        Priority: {TICKET_PRIORITY_LABELS[activeTicket.priority]}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-semibold text-sv-on-surface">
                      {activeTicket.subject}
                    </h2>
                  </div>
                  {!activeIsTerminal && (
                    <Button variant="outline" size="sm" onClick={handleClose}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Resolved
                    </Button>
                  )}
                </div>

                <div className="max-h-[420px] flex-1 space-y-4 overflow-y-auto p-5">
                  {messagesQuery.isPending ? (
                    <p className="py-8 text-center text-sm text-sv-on-surface-variant">
                      Loading conversation…
                    </p>
                  ) : messages.length === 0 ? (
                    <p className="py-8 text-center text-sm text-sv-on-surface-variant">
                      No messages yet.
                    </p>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-xl border p-4 text-sm ${
                          msg.senderRole === 'buyer'
                            ? 'ml-6 border-sv-primary/30 bg-sv-primary-container/10'
                            : 'mr-6 border-sv-outline-variant bg-sv-surface-low'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-sv-on-surface">
                            {msg.senderRole === 'buyer' ? 'You' : 'Social Vault Support'}
                          </span>
                          <span className="tabular-nums text-sv-on-surface-variant">
                            {new Date(msg.createdAt).toLocaleString()}
                          </span>
                        </div>
                        {msg.body && (
                          <p className="mt-2 whitespace-pre-wrap leading-relaxed text-sv-on-surface">
                            {msg.body}
                          </p>
                        )}

                        {msg.attachments.length > 0 && (
                          <ul className="mt-2 space-y-1.5">
                            {msg.attachments.map((attachment) => (
                              <li
                                key={attachment.id}
                                className="flex items-center justify-between gap-2 rounded-md border border-sv-outline-variant bg-sv-surface-lowest px-2.5 py-1.5"
                              >
                                <span className="min-w-0 truncate font-mono text-[11px] text-sv-on-surface">
                                  {attachment.fileName}{' '}
                                  <span className="text-sv-on-surface-variant">
                                    · {formatBytes(attachment.sizeBytes)}
                                  </span>
                                </span>
                                {attachment.deletedAt ? (
                                  <span className="shrink-0 text-[11px] text-sv-on-surface-variant">
                                    Expired — Retention Period Ended
                                  </span>
                                ) : (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 shrink-0 px-2 text-[11px]"
                                    onClick={() => handleDownloadAttachment(attachment.id)}
                                  >
                                    Download
                                  </Button>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {activeIsTerminal ? (
                  <div className="space-y-3 border-t border-sv-outline-variant p-4">
                    <p className="text-xs text-sv-on-surface-variant">
                      This conversation is read-only (
                      {activeTicket ? TICKET_STATUS_LABELS[activeTicket.status] : 'closed'}).
                      Open a new ticket for further help.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setRelatedTicketId(activeTicket?.id ?? '');
                        setDialogOpen(true);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Open New Ticket
                    </Button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleReply}
                    className="space-y-2.5 border-t border-sv-outline-variant p-4"
                  >
                    <input
                      ref={composerInputRef}
                      type="file"
                      multiple
                      accept={ACCEPT_ATTACHMENTS}
                      className="hidden"
                      onChange={(event) => {
                        const merged = mergeFiles(composerFiles, event.target.files);
                        setComposerFiles(merged.files);
                        setComposerError(merged.error);
                        event.target.value = '';
                      }}
                    />

                    {composerFiles.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5">
                        {composerFiles.map((file, index) => (
                          <li
                            key={`${file.name}-${index}`}
                            className="flex max-w-full items-center gap-1.5 rounded-md border border-sv-outline-variant bg-sv-surface-low px-2 py-1 text-[11px]"
                          >
                            <span className="max-w-[180px] truncate font-mono text-sv-on-surface">
                              {file.name}
                            </span>
                            <span className="shrink-0 text-sv-on-surface-variant">
                              {formatBytes(file.size)}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${file.name}`}
                              className="shrink-0 text-sv-on-surface-variant hover:text-sv-error"
                              onClick={() =>
                                setComposerFiles((current) =>
                                  current.filter((_, fileIndex) => fileIndex !== index)
                                )
                              }
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {composerError && <p className="text-xs text-sv-error">{composerError}</p>}

                    <div className="flex items-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Attach files"
                        className="h-10 w-10 shrink-0 rounded-full"
                        onClick={() => composerInputRef.current?.click()}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                      <textarea
                        rows={2}
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="Write a reply to Social Vault Support..."
                        className="min-w-0 flex-1 rounded-lg border border-sv-outline-variant bg-sv-surface-lowest p-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        className="h-10 shrink-0"
                        disabled={(!replyBody.trim() && composerFiles.length === 0) || submitting}
                      >
                        <Send className="h-3.5 w-3.5" />
                        {submitting ? 'Sending…' : 'Send'}
                      </Button>
                    </div>
                  </form>
                )}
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
