'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { toast } from 'sonner';
import { PRODUCTS } from '@/data/mock-data';
import { useVaultStore } from '@/store/use-vault-store';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function DashboardReviewsPage() {
  const reviews = useVaultStore((s) => s.reviews);
  const addReview = useVaultStore((s) => s.addReview);
  const voteReview = useVaultStore((s) => s.voteReview);

  const [productId, setProductId] = useState(PRODUCTS[0].id);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !comment.trim()) {
      toast.error('Please enter both a review headline and comment.');
      return;
    }
    const product = PRODUCTS.find((p) => p.id === productId) ?? PRODUCTS[0];
    addReview({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      rating,
      title,
      comment,
    });
    setTitle('');
    setComment('');
    toast.success('Review published to product page');
  };

  return (
    <DashboardShell
      title="Reviews & Ratings"
      subtitle="Share feedback on delivered Facebook assets and manage your published ratings."
    >
      {/* Write Review Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-4"
      >
        <h2 className="font-display text-base font-semibold text-sv-on-surface">
          Write a New Product Review
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="rev-product">Product</Label>
            <select
              id="rev-product"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface focus:border-sv-primary focus:outline-none"
            >
              {PRODUCTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label>Star Rating</Label>
            <div className="flex h-10 items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`Rate ${star} stars`}
                  onClick={() => setRating(star)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= rating
                        ? 'fill-sv-tertiary text-sv-tertiary'
                        : 'text-sv-outline-variant'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-1 font-mono text-xs text-sv-on-surface-variant">
                {rating}.0 / 5.0
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rev-title">Review Headline</Label>
          <Input
            id="rev-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Clear BM5 specifications and smooth order access"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rev-comment">Detailed Review</Label>
          <textarea
            id="rev-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Describe delivery speed, asset quality, and documentation clarity..."
            className="w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest p-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none"
          />
        </div>

        <Button type="submit">Publish Review</Button>
      </form>

      {/* Review List */}
      <div className="space-y-4">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Link
                  href={`/product/${rev.productSlug}`}
                  className="text-xs font-semibold text-sv-primary hover:underline"
                >
                  {rev.productName}
                </Link>
                <h3 className="mt-0.5 text-sm font-semibold text-sv-on-surface">{rev.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                {rev.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 rounded border border-sv-secondary/35 bg-sv-secondary/10 px-2 py-0.5 text-[11px] font-medium text-sv-secondary">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified Purchase
                  </span>
                )}
                <span className="inline-flex items-center gap-0.5 text-sv-tertiary">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </span>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-sv-on-surface-variant">{rev.comment}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sv-outline-variant pt-3 text-xs text-sv-on-surface-variant">
              <span>
                By <strong className="text-sv-on-surface">{rev.authorName}</strong> ·{' '}
                {new Date(rev.createdAt).toLocaleDateString()}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => voteReview(rev.id, 'helpful')}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 cursor-pointer ${
                    rev.userVote === 'helpful'
                      ? 'border-sv-secondary/40 bg-sv-secondary/15 text-sv-secondary'
                      : 'border-sv-outline-variant hover:text-sv-on-surface'
                  }`}
                >
                  <ThumbsUp className="h-3 w-3" />
                  Helpful ({rev.helpfulCount})
                </button>
                <button
                  type="button"
                  onClick={() => voteReview(rev.id, 'not_helpful')}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 cursor-pointer ${
                    rev.userVote === 'not_helpful'
                      ? 'border-sv-error/40 bg-sv-error-container/25 text-sv-error'
                      : 'border-sv-outline-variant hover:text-sv-on-surface'
                  }`}
                >
                  <ThumbsDown className="h-3 w-3" />
                  ({rev.notHelpfulCount})
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
