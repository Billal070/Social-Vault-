'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Info, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function DashboardReviewsPage() {
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const reviews = useVaultStore((s) => s.reviews);
  const products = useVaultStore((s) => s.catalogProducts);
  const addReview = useVaultStore((s) => s.addReview);
  const voteReview = useVaultStore((s) => s.voteReview);

  const signedIn = mounted && isAuthenticated;
  const canReview = signedIn && products.length > 0;

  const [productId, setProductId] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (!productId && products.length > 0) setProductId(products[0].id);
  }, [productId, products]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canReview) return;
    if (!title.trim() || !comment.trim()) {
      toast.error('Please enter both a review headline and comment.');
      return;
    }
    const product = products.find((p) => p.id === productId) ?? products[0];
    if (!product) return;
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
      subtitle="Share feedback on purchased products and manage your published ratings."
    >
      {/* Write Review Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-4"
      >
        <h2 className="font-display text-base font-semibold text-sv-on-surface">
          Write a New Product Review
        </h2>

        {!canReview && (
          <div className="flex items-start gap-2.5 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-3.5 text-xs text-sv-on-surface-variant">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sv-primary" />
            <span>
              Product reviews can be submitted after signing in and purchasing available catalog
              items.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="rev-product">Product</Label>
            <select
              id="rev-product"
              value={productId}
              disabled={!canReview}
              onChange={(e) => setProductId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface focus:border-sv-primary focus:outline-none disabled:opacity-60"
            >
              {products.length === 0 ? (
                <option value="">No products available</option>
              ) : (
                products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label>Star Rating</Label>
            <div className="flex h-10 items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  disabled={!canReview}
                  aria-label={`Rate ${star} stars`}
                  onClick={() => setRating(star)}
                  className="p-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
            disabled={!canReview}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Summarize your experience"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rev-comment">Detailed Review</Label>
          <textarea
            id="rev-comment"
            rows={3}
            value={comment}
            disabled={!canReview}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share details about your order and product experience..."
            className="w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest p-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none disabled:opacity-60"
          />
        </div>

        <Button type="submit" disabled={!canReview}>
          Publish Review
        </Button>
      </form>

      {/* Review List */}
      {reviews.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <Star className="mx-auto h-9 w-9 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            No reviews yet.
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Reviews you publish on completed orders will appear here.
          </p>
        </div>
      ) : (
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
      )}
    </DashboardShell>
  );
}
