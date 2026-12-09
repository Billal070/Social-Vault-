'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  ChevronRight,
  Info,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { COUPONS, PRODUCTS } from '@/data/mock-data';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { useT } from '@/hooks/use-t';
import {
  calculateCartSummary,
  evaluateCoupon,
  formatUsd,
  resolveCartLines,
} from '@/lib/marketplace-logic';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function CartPage() {
  const { t } = useT();
  const router = useRouter();

  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const cart = useVaultStore((s) => s.cart);
  const savedForLater = useVaultStore((s) => s.savedForLater);
  const couponCode = useVaultStore((s) => s.couponCode);
  const walletAvailableUsd = useVaultStore((s) => s.walletAvailableUsd);
  const signedIn = mounted && isAuthenticated;
  const updateCartQuantity = useVaultStore((s) => s.updateCartQuantity);
  const removeFromCart = useVaultStore((s) => s.removeFromCart);
  const saveItemForLater = useVaultStore((s) => s.saveItemForLater);
  const moveSavedToCart = useVaultStore((s) => s.moveSavedToCart);
  const removeSavedItem = useVaultStore((s) => s.removeSavedItem);
  const setCouponCode = useVaultStore((s) => s.setCouponCode);

  const [promoInput, setPromoInput] = useState(couponCode ?? '');
  const [promoMsg, setPromoMsg] = useState<string | null>(null);

  const summary = calculateCartSummary({
    items: cart,
    products: PRODUCTS,
    coupons: COUPONS,
    couponCode,
    walletAvailableUsd,
  });

  const savedLines = resolveCartLines(savedForLater, PRODUCTS);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = evaluateCoupon(promoInput, summary.subtotal, COUPONS);
    if (res.error) {
      setPromoMsg(res.error);
      toast.error(res.error);
      return;
    }
    if (res.coupon) {
      setCouponCode(res.coupon.code);
      setPromoInput(res.coupon.code);
      setPromoMsg(null);
      toast.success(`Coupon ${res.coupon.code} applied!`);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode(null);
    setPromoInput('');
    setPromoMsg(null);
    toast.info('Coupon removed');
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs text-sv-on-surface-variant">
            <Link href="/" className="hover:text-sv-on-surface">
              Marketplace
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-sv-primary font-medium">{t('cart_title')}</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-sv-on-surface">
            {t('cart_title')} &amp; Wallet Preview
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-lg border border-sv-secondary/35 bg-sv-secondary/10 px-3 py-1.5 text-xs font-semibold text-sv-secondary sm:self-auto">
          <ShieldCheck className="h-4 w-4" />
          <span>USD Wallet Checkout</span>
        </div>
      </div>

      {summary.lines.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-sv-on-surface-variant" />
          <h2 className="mt-4 font-display text-xl font-semibold text-sv-on-surface">
            {t('cart_empty_title')}
          </h2>
          <p className="mt-1.5 text-sm text-sv-on-surface-variant">{t('cart_empty_sub')}</p>
          <Button asChild className="mt-6">
            <Link href="/catalog">{t('cart_browse_btn')}</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left 8 Cols: Cart Items + Coupon */}
          <section className="space-y-6 lg:col-span-8">
            <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-low">
              <div className="flex items-center justify-between border-b border-sv-outline-variant bg-sv-surface-container px-6 py-4">
                <h2 className="font-display text-base font-semibold text-sv-on-surface">
                  Selected Vault Assets (
                  <span className="tabular-nums">{summary.itemCount}</span>)
                </h2>
                <span className="text-xs font-medium text-sv-on-surface-variant">
                  Digital Delivery
                </span>
              </div>

              <div className="divide-y divide-sv-outline-variant">
                {summary.lines.map((line) => (
                  <article
                    key={`${line.product.id}-${line.variantId}`}
                    className="flex flex-col justify-between gap-5 p-6 transition-colors hover:bg-sv-surface-container/60 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-4 sm:items-center">
                      <Link
                        href={`/product/${line.product.slug}`}
                        className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-lowest"
                      >
                        <Image
                          src={line.product.images[0]}
                          alt={line.product.name}
                          fill
                          sizes="64px"
                          referrerPolicy="no-referrer"
                          className="object-cover"
                        />
                      </Link>
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={
                              line.stockValid
                                ? 'font-semibold text-sv-secondary'
                                : 'font-semibold text-sv-error'
                            }
                          >
                            {line.stockValid
                              ? `In Stock (${line.stock})`
                              : `Only ${line.stock} available`}
                          </span>
                          <span className="text-sv-outline">·</span>
                          <span className="text-sv-on-surface-variant">{line.variantName}</span>
                        </div>
                        <Link
                          href={`/product/${line.product.slug}`}
                          className="block text-sm font-semibold text-sv-on-surface hover:text-sv-primary"
                        >
                          {line.product.name}
                        </Link>
                        <div className="mt-1.5 flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              saveItemForLater(line.product.id, line.variantId);
                              toast.info('Moved to Saved for Later');
                            }}
                            className="inline-flex items-center gap-1 text-sv-on-surface-variant hover:text-sv-primary cursor-pointer"
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                            <span>{t('cart_save_later')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              removeFromCart(line.product.id, line.variantId);
                              toast.info('Removed from cart');
                            }}
                            className="inline-flex items-center gap-1 text-sv-on-surface-variant hover:text-sv-error cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <div className="text-[11px] text-sv-on-surface-variant">Line Total</div>
                        <div className="text-sm font-bold text-sv-on-surface tabular-nums">
                          {formatUsd(line.lineTotal)}
                        </div>
                      </div>

                      <div className="flex items-center rounded-lg border border-sv-outline-variant bg-sv-surface-lowest p-1">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${line.product.name}`}
                          onClick={() =>
                            updateCartQuantity(line.product.id, line.variantId, line.quantity - 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded text-sv-on-surface-variant hover:bg-sv-surface-high hover:text-sv-on-surface cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold text-sv-on-surface tabular-nums">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${line.product.name}`}
                          onClick={() =>
                            updateCartQuantity(line.product.id, line.variantId, line.quantity + 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded text-sv-on-surface-variant hover:bg-sv-surface-high hover:text-sv-on-surface cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Coupon Code Box */}
            <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <Tag className="h-5 w-5 text-sv-primary" />
                  <div>
                    <h3 className="text-sm font-semibold text-sv-on-surface">
                      {t('cart_promo_title')}
                    </h3>
                    <p className="text-xs text-sv-on-surface-variant">
                      {summary.appliedCoupon
                        ? `${summary.appliedCoupon.code}: ${summary.appliedCoupon.description}`
                        : 'Enter an eligible coupon code if you have one.'}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleApplyCoupon} className="flex items-center gap-2 sm:w-auto">
                  <Input
                    aria-label="Coupon code"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code"
                    className="h-9 w-full sm:w-44 font-mono text-xs uppercase"
                  />
                  {summary.appliedCoupon ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleRemoveCoupon}
                    >
                      {t('cart_promo_remove')}
                    </Button>
                  ) : (
                    <Button type="submit" size="sm" variant="secondary">
                      {t('cart_promo_apply')}
                    </Button>
                  )}
                </form>
              </div>
              {(promoMsg || summary.couponError) && (
                <p className="mt-2.5 text-xs text-sv-error">
                  {promoMsg ?? summary.couponError}
                </p>
              )}
            </div>
          </section>

          {/* Right 4 Cols: Sticky Wallet Checkout Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 space-y-5 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-6">
              <div className="flex items-center justify-between border-b border-sv-outline-variant pb-4">
                <h2 className="font-display text-lg font-semibold text-sv-on-surface">
                  {t('cart_summary_title')}
                </h2>
                <Wallet className="h-5 w-5 text-sv-on-surface-variant" />
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sv-on-surface-variant">{t('cart_subtotal')}</span>
                  <span className="font-medium text-sv-on-surface tabular-nums">
                    {formatUsd(summary.subtotal)}
                  </span>
                </div>
                {summary.discount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-sv-on-surface-variant">
                      {t('cart_discount')} ({summary.appliedCoupon?.code})
                    </span>
                    <span className="font-medium text-sv-secondary tabular-nums">
                      -{formatUsd(summary.discount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-sv-outline-variant pt-3">
                  <span className="font-semibold text-sv-on-surface">{t('cart_total')}</span>
                  <span
                    data-testid="cart-summary-total"
                    className="font-display text-2xl font-bold text-sv-on-surface tabular-nums"
                  >
                    {formatUsd(summary.total)}
                  </span>
                </div>
              </div>

              {/* Internal USD Wallet Preview */}
              <div className="space-y-2.5 rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-sv-on-surface-variant">
                    Internal USD Wallet
                  </span>
                  <Link
                    href="/wallet/deposit"
                    className="inline-flex items-center gap-1 font-semibold text-sv-primary hover:underline"
                  >
                    Deposit More
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="text-sm font-bold text-sv-secondary tabular-nums">
                  {t('cart_available_balance')}: {signedIn ? formatUsd(walletAvailableUsd) : '—'}
                </div>
                <div className="text-xs text-sv-on-surface-variant tabular-nums">
                  {!signedIn
                    ? 'Sign in once account services are enabled to view your balance.'
                    : summary.canAffordWithWallet
                      ? `${t('cart_remaining_balance')}: ${formatUsd(summary.estimatedRemainingBalance)}`
                      : `Shortfall: ${formatUsd(summary.shortfallAmount)}`}
                </div>
              </div>

              {!summary.canAffordWithWallet && (
                <div className="flex items-start gap-2.5 rounded-xl border border-sv-tertiary/40 bg-sv-tertiary-container/15 p-3.5 text-xs text-sv-tertiary">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">{t('cart_insufficient_title')}</p>
                    <p className="mt-0.5 opacity-90">{t('cart_insufficient_desc')}</p>
                  </div>
                </div>
              )}

              {summary.hasStockIssue && (
                <div className="flex items-start gap-2.5 rounded-xl border border-sv-error/40 bg-sv-error-container/25 p-3.5 text-xs text-sv-error">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>Adjust quantities on low-stock items before checking out.</p>
                </div>
              )}

              <div className="flex items-start gap-2.5 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-3.5 text-xs text-sv-on-surface-variant">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sv-primary" />
                <p>
                  After checkout confirmation, your order appears in Order History where you can
                  download your delivery file whenever you are ready.
                </p>
              </div>

              {summary.canAffordWithWallet ? (
                <Button
                  size="lg"
                  className="w-full"
                  disabled={summary.hasStockIssue}
                  onClick={() => router.push('/checkout')}
                >
                  <span>{t('cart_proceed_checkout')}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <div className="space-y-2.5">
                  <Button asChild size="lg" className="w-full">
                    <Link href="/wallet/deposit">{t('cart_deposit_now')}</Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => router.push('/checkout')}
                  >
                    Review Checkout Breakdown
                  </Button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Saved For Later Section */}
      {savedLines.length > 0 && (
        <section className="mt-10 space-y-4">
          <h2 className="font-display text-xl font-semibold text-sv-on-surface">
            {t('cart_saved_title')} ({savedLines.length})
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {savedLines.map((line) => (
              <div
                key={`saved-${line.product.id}-${line.variantId}`}
                className="flex flex-col justify-between gap-4 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-sv-surface-lowest">
                    <Image
                      src={line.product.images[0]}
                      alt={line.product.name}
                      fill
                      sizes="56px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-sv-on-surface">
                      {line.product.name}
                    </p>
                    <p className="text-xs text-sv-on-surface-variant">{line.variantName}</p>
                    <p className="mt-0.5 text-sm font-bold text-sv-secondary tabular-nums">
                      {formatUsd(line.unitPrice)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      moveSavedToCart(line.product.id, line.variantId);
                      toast.success('Moved back to cart');
                    }}
                  >
                    {t('cart_move_to_cart')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => removeSavedItem(line.product.id, line.variantId)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
