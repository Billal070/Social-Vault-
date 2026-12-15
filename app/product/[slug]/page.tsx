'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CheckCircle2,
  ChevronRight,
  Flag,
  Heart,
  Info,
  MessageSquare,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  ThumbsDown,
  ThumbsUp,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { marketplaceService } from '@/services/marketplace-service';
import { useVaultStore } from '@/store/use-vault-store';
import { useT } from '@/hooks/use-t';
import { calculateDiscountPercent, formatUsd } from '@/lib/marketplace-logic';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/controls';
import { ProductCard } from '@/components/products/product-card';
import { cn } from '@/lib/utils';

const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  title: z.string().min(3, 'Please enter a short review title'),
  comment: z.string().min(10, 'Review comment must be at least 10 characters'),
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { t } = useT();

  const slug = params?.slug ?? '';

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => marketplaceService.getProductBySlug(slug),
    enabled: Boolean(slug),
  });

  const { data: related = [] } = useQuery({
    queryKey: ['related-products', product?.id, product?.categorySlug],
    queryFn: () =>
      marketplaceService.getRelatedProducts(product!.id, product!.categorySlug),
    enabled: Boolean(product),
  });

  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const addToCart = useVaultStore((s) => s.addToCart);
  const toggleWishlist = useVaultStore((s) => s.toggleWishlist);
  const wishlist = useVaultStore((s) => s.wishlist);
  const recordRecentlyViewed = useVaultStore((s) => s.recordRecentlyViewed);
  const reviews = useVaultStore((s) => s.reviews);
  const addReview = useVaultStore((s) => s.addReview);
  const voteReview = useVaultStore((s) => s.voteReview);
  const reportReview = useVaultStore((s) => s.reportReview);
  const questions = useVaultStore((s) => s.questions);
  const addProductQuestion = useVaultStore((s) => s.addProductQuestion);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [questionInput, setQuestionInput] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, title: '', comment: '' },
  });

  const ratingWatch = watch('rating');

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id ?? '');
      setActiveImageIdx(0);
      setQty(1);
      recordRecentlyViewed(product.id);
    }
  }, [product, recordRecentlyViewed]);

  if (isLoading) {
    return (
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-[460px] animate-pulse rounded-xl border border-sv-outline-variant bg-sv-surface-container" />
      </main>
    );
  }

  if (!product) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-sv-on-surface">Product Not Found</h1>
        <p className="mt-2 text-sm text-sv-on-surface-variant">
          This digital asset listing could not be located.
        </p>
        <Button asChild className="mt-6">
          <Link href="/catalog">Return to Catalog</Link>
        </Button>
      </main>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const currentPrice = activeVariant?.price ?? product.price;
  const currentRegular = activeVariant?.regularPrice ?? product.regularPrice;
  const currentStock = activeVariant?.stock ?? product.stock;
  const discountPct = calculateDiscountPercent(currentRegular, currentPrice);
  const isWishlisted = wishlist.includes(product.id);

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const productQuestions = questions.filter((q) => q.productId === product.id);

  const hasDescription = product.description.trim().length > 0;
  const hasSpecs = product.specs.length > 0;
  const hasDeliveryPreview = product.xlsxPreviewColumns.length > 0;
  const hasFaqs = product.faqs.length > 0;
  const showDescriptionTab = hasDescription || hasSpecs;

  const handleAddToCart = () => {
    if (currentStock <= 0) return;
    addToCart(product.id, activeVariant.id, qty);
    toast.success(`Added ${qty} × ${product.name} (${activeVariant.name}) to cart`);
  };

  const handleBuyNow = () => {
    if (currentStock <= 0) return;
    addToCart(product.id, activeVariant.id, qty);
    router.push('/checkout');
  };

  const onSubmitReview = (data: ReviewFormValues) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to submit a product review.');
      return;
    }
    addReview({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      rating: data.rating,
      title: data.title,
      comment: data.comment,
    });
    reset({ rating: 5, title: '', comment: '' });
    toast.success('Review published!');
  };

  const handleAskQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to ask a product question.');
      return;
    }
    if (questionInput.trim().length < 6) {
      toast.error('Please write a question of at least 6 characters.');
      return;
    }
    addProductQuestion(product.id, questionInput);
    setQuestionInput('');
    toast.success('Question posted to product Q&A.');
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-12 px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-sv-on-surface-variant"
      >
        <Link href="/" className="hover:text-sv-on-surface">
          Marketplace
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={`/category/${product.categorySlug}`} className="hover:text-sv-on-surface">
          {product.categoryName}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-medium text-sv-on-surface">{product.name}</span>
      </nav>

      {/* Two-Column Hero (Matches Stitch Product Details Reference) */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Image Preview + Thumbnails */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-sv-surface-lowest">
              <Image
                src={product.images[activeImageIdx] ?? product.images[0]}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/70 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                <CheckCircle2 className="h-3.5 w-3.5 text-sv-secondary" />
                <span>DIGITAL DOWNLOAD</span>
              </div>
            </div>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  aria-label={`View gallery image ${idx + 1}`}
                  onClick={() => setActiveImageIdx(idx)}
                  className={cn(
                    'relative aspect-[4/3] overflow-hidden rounded-xl border bg-sv-surface-container p-1 transition-all cursor-pointer',
                    activeImageIdx === idx
                      ? 'border-2 border-sv-primary'
                      : 'border-sv-outline-variant hover:border-sv-outline',
                  )}
                >
                  <div className="relative h-full w-full overflow-hidden rounded-lg">
                    <Image
                      src={img}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      fill
                      sizes="150px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="flex flex-col justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 sm:p-8 lg:col-span-6">
          <div className="space-y-6">
            {/* Stock + Title + Rating */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span
                  className={cn(
                    'font-semibold tabular-nums',
                    currentStock > 0 ? 'text-sv-secondary' : 'text-sv-error',
                  )}
                >
                  {currentStock > 0
                    ? `${t('in_stock')}: ${currentStock} ${t('units_available')}`
                    : t('out_of_stock')}
                </span>
                {product.region && (
                  <>
                    <span className="text-sv-outline">·</span>
                    <span className="text-sv-on-surface-variant">{product.region}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-2xl font-bold text-sv-on-surface sm:text-3xl">
                {product.name}
              </h1>

              <div className="flex items-center gap-2.5 text-sm">
                <div className="flex items-center text-sv-tertiary">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        'h-4 w-4',
                        i < Math.round(product.rating) ? 'fill-current' : 'opacity-30',
                      )}
                    />
                  ))}
                </div>
                <span className="font-semibold text-sv-on-surface tabular-nums">
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-sv-on-surface-variant tabular-nums">
                  ({productReviews.length + product.reviewCount} reviews · {product.salesCount} sold)
                </span>
              </div>
            </div>

            {/* Pricing */}
            <div className="flex flex-wrap items-baseline gap-3.5 border-t border-sv-outline-variant pt-4">
              <span className="font-display text-4xl font-bold text-sv-on-surface tabular-nums">
                {formatUsd(currentPrice)}
              </span>
              {currentRegular > currentPrice && (
                <>
                  <span className="text-lg text-sv-on-surface-variant line-through tabular-nums">
                    {formatUsd(currentRegular)}
                  </span>
                  <span className="rounded-md bg-sv-primary-container/20 px-2.5 py-0.5 text-xs font-semibold text-sv-primary">
                    {discountPct}% OFF
                  </span>
                </>
              )}
            </div>

            {/* Variant Selector */}
            <div className="space-y-2.5">
              <Label>{t('select_variant')}</Label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant?.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQty(1);
                      }}
                      className={cn(
                        'rounded-xl border p-3 text-left transition-all cursor-pointer',
                        selected
                          ? 'border-sv-primary bg-sv-primary-container/10'
                          : 'border-sv-outline-variant bg-sv-surface-low hover:border-sv-outline',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-sv-on-surface">
                          {variant.name}
                        </span>
                        <span className="text-sm font-bold text-sv-primary tabular-nums">
                          {formatUsd(variant.price)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-sv-on-surface-variant">
                        {variant.specHighlight}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Wishlist */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <Label>{t('quantity')}</Label>
                <div className="inline-flex items-center rounded-xl border border-sv-outline-variant bg-sv-surface-lowest">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-2.5 text-sv-on-surface-variant hover:text-sv-on-surface disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center text-sm font-semibold text-sv-on-surface tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={qty >= Math.max(1, currentStock)}
                    onClick={() => setQty((q) => Math.min(Math.max(1, currentStock), q + 1))}
                    className="px-3.5 py-2.5 text-sv-on-surface-variant hover:text-sv-on-surface disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  toggleWishlist(product.id);
                  toast.info(isWishlisted ? 'Removed from wishlist' : 'Saved to wishlist');
                }}
              >
                <Heart className={cn('h-4 w-4', isWishlisted && 'fill-sv-primary text-sv-primary')} />
                <span>{isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
              </Button>
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <Button size="lg" disabled={currentStock <= 0} onClick={handleAddToCart}>
                <ShoppingCart className="h-4 w-4" />
                <span>{currentStock <= 0 ? t('out_of_stock') : t('add_to_cart')}</span>
              </Button>
              <Button
                size="lg"
                variant="secondary"
                disabled={currentStock <= 0}
                onClick={handleBuyNow}
              >
                <Wallet className="h-4 w-4 text-sv-secondary" />
                <span>{t('buy_now')}</span>
              </Button>
            </div>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sv-primary" />
            <p className="text-xs leading-relaxed text-sv-on-surface-variant">
              After completing an order with your USD wallet, your downloadable .XLSX order file
              is available in Order Details and Dashboard Downloads.
            </p>
          </div>
        </div>
      </section>

      {/* Detailed Tabs Section */}
      <section className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 sm:p-8">
        <Tabs defaultValue={showDescriptionTab ? 'description' : 'reviews'}>
          <TabsList className="w-full justify-start overflow-x-auto">
            {showDescriptionTab && (
              <TabsTrigger value="description">Description &amp; Specs</TabsTrigger>
            )}
            {hasDeliveryPreview && (
              <TabsTrigger value="delivery">Delivery Format (.xlsx)</TabsTrigger>
            )}
            <TabsTrigger value="reviews">Reviews ({productReviews.length})</TabsTrigger>
            <TabsTrigger value="qa">Q&amp;A ({productQuestions.length})</TabsTrigger>
            {hasFaqs && (
              <TabsTrigger value="faq">Product FAQ ({product.faqs.length})</TabsTrigger>
            )}
          </TabsList>

          {/* Description */}
          {showDescriptionTab && (
            <TabsContent value="description" className="pt-4">
              <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                {hasDescription && (
                  <div
                    className={cn(
                      'space-y-4',
                      hasSpecs ? 'md:col-span-2' : 'md:col-span-3',
                    )}
                  >
                    <h2 className="font-display text-xl font-semibold text-sv-on-surface">
                      Product Overview &amp; Highlights
                    </h2>
                    <p className="text-sm leading-relaxed text-sv-on-surface-variant">
                      {product.description}
                    </p>
                    <ul className="space-y-2.5 pt-2 text-sm text-sv-on-surface-variant">
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-sv-secondary shrink-0" />
                        <span>Clear specifications, region notes, and transparent USD pricing</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-sv-secondary shrink-0" />
                        <span>Downloadable order file available in your account after purchase</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-sv-secondary shrink-0" />
                        <span>Dedicated support tickets for order and setup assistance</span>
                      </li>
                    </ul>
                  </div>
                )}

                {hasSpecs && (
                  <div
                    className={cn(
                      'rounded-xl border border-sv-outline-variant bg-sv-surface-low p-5 space-y-3',
                      hasDescription ? '' : 'md:col-span-3',
                    )}
                  >
                    <h3 className="text-sm font-semibold text-sv-on-surface">Specifications</h3>
                    <div className="divide-y divide-sv-outline-variant text-sm">
                      {product.specs.map((spec) => (
                        <div key={spec.label} className="flex justify-between gap-3 py-2">
                          <span className="text-sv-on-surface-variant">{spec.label}</span>
                          <span className="text-right font-medium text-sv-on-surface">
                            {spec.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          )}

          {/* Delivery Format Preview */}
          {hasDeliveryPreview && (
            <TabsContent value="delivery" className="pt-4 space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-xl font-semibold text-sv-on-surface">
                  Order .XLSX Delivery Structure
                </h2>
                <p className="text-sm text-sv-on-surface-variant">
                  Columns included in your downloadable order workbook after purchase.
                </p>
              </div>
              <span className="self-start rounded-lg border border-sv-outline-variant bg-sv-surface-low px-3 py-1 font-mono text-xs text-sv-primary">
                Order_Delivery.xlsx
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-sv-outline-variant">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sv-outline-variant bg-sv-surface-low text-xs text-sv-on-surface-variant">
                    {product.xlsxPreviewColumns.map((col) => (
                      <th key={col} className="px-4 py-3 font-semibold whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="font-mono text-xs text-sv-on-surface">
                    {product.xlsxPreviewSampleRow.map((cell, idx) => (
                      <td key={idx} className="px-4 py-3 whitespace-nowrap">
                        {cell}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </TabsContent>
          )}

          {/* Reviews */}
          <TabsContent value="reviews" className="pt-4 space-y-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                {productReviews.length === 0 ? (
                  <p className="text-sm text-sv-on-surface-variant">
                    No reviews yet.
                  </p>
                ) : (
                  productReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="space-y-3 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sv-primary-container/20 text-xs font-bold text-sv-primary">
                            {rev.authorInitials}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-sv-on-surface">
                              {rev.authorName}
                            </p>
                            <p className="text-xs text-sv-secondary">
                              {rev.verifiedPurchase ? 'Verified Purchase' : 'Community Review'}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-sv-on-surface-variant tabular-nums">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-sv-tertiary">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              'h-3.5 w-3.5',
                              i < rev.rating ? 'fill-current' : 'opacity-30',
                            )}
                          />
                        ))}
                        <span className="ml-2 text-sm font-semibold text-sv-on-surface">
                          {rev.title}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-sv-on-surface-variant">
                        {rev.comment}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                        <button
                          type="button"
                          onClick={() => voteReview(rev.id, 'helpful')}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 transition-colors cursor-pointer',
                            rev.userVote === 'helpful'
                              ? 'border-sv-secondary bg-sv-secondary/10 text-sv-secondary'
                              : 'border-sv-outline-variant text-sv-on-surface-variant hover:text-sv-on-surface',
                          )}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span>Helpful ({rev.helpfulCount})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => voteReview(rev.id, 'not_helpful')}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 transition-colors cursor-pointer',
                            rev.userVote === 'not_helpful'
                              ? 'border-sv-tertiary bg-sv-tertiary/10 text-sv-tertiary'
                              : 'border-sv-outline-variant text-sv-on-surface-variant hover:text-sv-on-surface',
                          )}
                        >
                          <ThumbsDown className="h-3.5 w-3.5" />
                          <span>Not Helpful ({rev.notHelpfulCount})</span>
                        </button>
                        <button
                          type="button"
                          disabled={rev.reported}
                          onClick={() => {
                            reportReview(rev.id);
                            toast.info('Review flagged for moderation.');
                          }}
                          className="ml-auto inline-flex items-center gap-1 text-sv-on-surface-variant hover:text-sv-error disabled:opacity-50 cursor-pointer"
                        >
                          <Flag className="h-3.5 w-3.5" />
                          <span>{rev.reported ? 'Reported' : 'Report'}</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Write a Review Form */}
              <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-5 lg:col-span-5">
                <h3 className="font-display text-base font-semibold text-sv-on-surface">
                  Write a Review
                </h3>
                <p className="mt-1 text-xs text-sv-on-surface-variant">
                  Rate this asset from 1 to 5 stars and help other Social Vault buyers.
                </p>

                <form onSubmit={handleSubmit(onSubmitReview)} className="mt-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label>Star Rating</Label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-label={`Rate ${star} stars`}
                          onClick={() => setValue('rating', star)}
                          className="p-1 text-sv-tertiary transition-transform hover:scale-110 cursor-pointer"
                        >
                          <Star
                            className={cn(
                              'h-5 w-5',
                              star <= ratingWatch ? 'fill-current' : 'opacity-30',
                            )}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="review-title">Review Title</Label>
                    <Input
                      id="review-title"
                      placeholder="Smooth delivery and clean trust score"
                      {...register('title')}
                    />
                    {errors.title && (
                      <p className="text-xs text-sv-error">{errors.title.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="review-comment">Your Review</Label>
                    <Textarea
                      id="review-comment"
                      placeholder="Share details on onboarding, file clarity, and asset quality..."
                      {...register('comment')}
                    />
                    {errors.comment && (
                      <p className="text-xs text-sv-error">{errors.comment.message}</p>
                    )}
                  </div>

                  <Button type="submit" className="w-full">
                    Submit Review
                  </Button>
                </form>
              </div>
            </div>
          </TabsContent>

          {/* Q&A */}
          <TabsContent value="qa" className="pt-4 space-y-6">
            <form onSubmit={handleAskQuestion} className="flex flex-col gap-3 sm:flex-row">
              <Input
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder="Ask a question about specs, region, or .xlsx delivery..."
                className="flex-1"
              />
              <Button type="submit">
                <MessageSquare className="h-4 w-4" />
                Ask Question
              </Button>
            </form>

            <div className="space-y-4">
              {productQuestions.length === 0 ? (
                <p className="text-sm text-sv-on-surface-variant">
                  No questions posted yet. Submit the first question above.
                </p>
              ) : (
                productQuestions.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-2.5 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4"
                  >
                    <p className="text-sm font-semibold text-sv-on-surface">Q: {item.question}</p>
                    <p className="text-xs text-sv-on-surface-variant">
                      Asked by {item.authorName} · {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                    {item.answer ? (
                      <div className="rounded-lg border border-sv-outline-variant bg-sv-surface-container p-3 text-sm text-sv-on-surface-variant">
                        <span className="font-semibold text-sv-secondary">
                          {item.answeredBy ?? 'Social Vault'}:{' '}
                        </span>
                        {item.answer}
                      </div>
                    ) : (
                      <p className="text-xs text-sv-tertiary">
                        Awaiting response from Social Vault Support.
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* FAQ */}
          {hasFaqs && (
            <TabsContent value="faq" className="pt-2">
              <Accordion type="single" collapsible className="w-full">
                {product.faqs.map((faq, idx) => (
                  <AccordionItem key={idx} value={`faq-${idx}`}>
                    <AccordionTrigger>{faq.question}</AccordionTrigger>
                    <AccordionContent>{faq.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </TabsContent>
          )}
        </Tabs>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-sv-on-surface">
            Related Facebook Assets
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
