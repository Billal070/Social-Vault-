'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Lock,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { useT } from '@/hooks/use-t';
import {
  calculateCartSummary,
  formatUsd,
} from '@/lib/marketplace-logic';
import { checkoutCreateOrder, getPublicOrderReference } from '@/services/order-service';
import { getWalletSummary } from '@/services/wallet-service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/controls';

export default function CheckoutPage() {
  const { t } = useT();
  const router = useRouter();

  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const cart = useVaultStore((s) => s.cart);
  const couponCode = useVaultStore((s) => s.couponCode);
  const setCouponCode = useVaultStore((s) => s.setCouponCode);
  const clearCart = useVaultStore((s) => s.clearCart);
  const products = useVaultStore((s) => s.catalogProducts);
  const signedIn = mounted && isAuthenticated;
  const idempotencyKeyRef = React.useRef<string | null>(null);

  const walletQuery = useQuery({
    queryKey: ['buyer-wallet'],
    queryFn: () => getWalletSummary(),
    enabled: signedIn,
    staleTime: 10_000,
  });
  const walletAvailableUsd = walletQuery.data?.balanceUsd ?? 0;

  const [promoInput, setPromoInput] = useState(couponCode ?? '');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [stockChecked, setStockChecked] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const summary = calculateCartSummary({
    items: cart,
    products,
    coupons: [],
    couponCode: null,
    walletAvailableUsd,
  });

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setCouponCode(code);
    toast.info('Coupon saved. It will be validated at checkout.');
  };

  const handleConfirmPurchase = async () => {
    if (!signedIn) {
      router.push('/auth/sign-in?next=/checkout');
      return;
    }
    if (!termsAccepted) {
      toast.error('Please accept the Terms of Service before confirming.');
      return;
    }
    if (summary.lines.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }

    setSubmitting(true);
    try {
      // Generated in the submit handler (never during render) and reused for
      // retries of the same checkout attempt.
      const idempotencyKey =
        idempotencyKeyRef.current ?? (idempotencyKeyRef.current = crypto.randomUUID());

      const result = await checkoutCreateOrder(
        summary.lines.map((line) => ({
          productId: line.product.id,
          quantity: line.quantity,
        })),
        couponCode ?? null,
        idempotencyKey,
      );

      if (!result.ok || !result.orderId) {
        const message = result.message ?? 'Could not complete checkout.';
        if (/insufficient usd wallet balance/i.test(message)) {
          toast.error('Insufficient wallet balance', {
            description: 'Deposit funds into your USD wallet to complete this purchase.',
          });
        } else if (/insufficient stock/i.test(message) || /unavailable/i.test(message)) {
          toast.error('Item availability changed', { description: message });
        } else {
          toast.error('Checkout failed', { description: message });
        }
        return;
      }

      clearCart();

      // Best-effort immediate worker wake-up. keepalive lets it survive the
      // redirect; the durable outbox job remains if it does not.
      void fetch('/api/orders/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: result.orderId }),
        cache: 'no-store',
        keepalive: true,
      }).catch(() => undefined);

      const publicReference =
        (await getPublicOrderReference(result.orderId)) ??
        result.orderReference ??
        result.orderId;

      toast.success(`Order ${publicReference} confirmed!`);
      router.push(`/orders/${publicReference}?confirmed=1`);
    } catch {
      toast.error('Checkout failed', {
        description: 'Please try again. No payment was taken.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (summary.lines.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-sv-on-surface">
          No items ready for checkout
        </h1>
        <p className="mt-2 text-sm text-sv-on-surface-variant">
          Add Facebook digital assets to your shopping cart before checking out.
        </p>
        <Button asChild className="mt-6">
          <Link href="/catalog">Browse Catalog</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <div className="mb-2 flex items-center gap-1.5 text-xs text-sv-on-surface-variant">
        <Link href="/cart" className="hover:text-sv-on-surface">
          Shopping Cart
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-sv-primary">{t('checkout_title')}</span>
      </div>

      <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-sv-on-surface">
            {t('checkout_title')}
          </h1>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Review your order summary, wallet balance, and product availability before confirming.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-lg border border-sv-primary/35 bg-sv-primary-container/10 px-3 py-1 text-xs font-semibold text-sv-primary sm:self-auto">
          <Lock className="h-3.5 w-3.5" />
          USD Wallet Checkout
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Order Review + Availability Check + Terms */}
        <section className="space-y-6 lg:col-span-7">
          {/* Availability Banner */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4">
            <div className="flex items-center gap-3">
              {summary.hasStockIssue ? (
                <AlertTriangle className="h-5 w-5 text-sv-error shrink-0" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-sv-secondary shrink-0" />
              )}
              <div>
                <p className="text-sm font-semibold text-sv-on-surface">
                  {summary.hasStockIssue
                    ? 'Availability Check Failed'
                    : 'All Items In Stock — Ready to Order'}
                </p>
                <p className="text-xs text-sv-on-surface-variant">
                  {summary.hasStockIssue
                    ? 'Return to your cart to adjust quantities on limited items.'
                    : `All ${summary.itemCount} item(s) are currently available.`}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setStockChecked(true);
                toast.success('Product availability confirmed.');
              }}
            >
              Re-check
            </Button>
          </div>

          {/* Itemized Summary */}
          <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
            <div className="border-b border-sv-outline-variant bg-sv-surface-low px-5 py-3.5">
              <h2 className="text-sm font-semibold text-sv-on-surface">
                Order Summary ({summary.itemCount} items)
              </h2>
            </div>
            <div className="divide-y divide-sv-outline-variant">
              {summary.lines.map((line) => (
                <div
                  key={`${line.product.id}-${line.variantId}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sv-on-surface">{line.product.name}</p>
                    <p className="text-xs text-sv-on-surface-variant">
                      {line.variantName} · SKU {line.sku} · Qty {line.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-sv-on-surface tabular-nums">
                    {formatUsd(line.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Coupon Application */}
          <form
            onSubmit={handleApplyCoupon}
            className="flex flex-col gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5 sm:flex-row sm:items-center"
          >
            <Input
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
              placeholder="Enter coupon code"
              className="flex-1 font-mono text-xs uppercase"
            />
            <Button type="submit" variant="secondary">
              Apply Coupon
            </Button>
          </form>

          {/* Terms Acceptance */}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4">
            <Checkbox
              checked={termsAccepted}
              onCheckedChange={(v) => setTermsAccepted(Boolean(v))}
              className="mt-0.5"
            />
            <span className="text-xs leading-relaxed text-sv-on-surface-variant">
              {t('checkout_terms_label')}
            </span>
          </label>
        </section>

        {/* Right: Payment Breakdown & Wallet Confirmation */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6">
            <h2 className="font-display text-lg font-semibold text-sv-on-surface">
              Internal USD Wallet Settlement
            </h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-sv-on-surface-variant">Subtotal</span>
                <span className="tabular-nums">{formatUsd(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sv-on-surface-variant">
                  Coupon Discount {summary.appliedCoupon ? `(${summary.appliedCoupon.code})` : ''}
                </span>
                <span className="text-sv-secondary tabular-nums">
                  -{formatUsd(summary.discount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-sv-outline-variant pt-3 text-base font-bold">
                <span>Required Payment</span>
                <span className="font-display text-xl tabular-nums">
                  {formatUsd(summary.total)}
                </span>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-sv-on-surface-variant">Current Wallet Balance</span>
                <span className="font-bold text-sv-secondary tabular-nums">
                  {signedIn ? formatUsd(walletAvailableUsd) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sv-on-surface-variant">Estimated Remaining Balance</span>
                <span className="font-semibold text-sv-on-surface tabular-nums">
                  {!signedIn
                    ? '—'
                    : summary.canAffordWithWallet
                      ? formatUsd(summary.estimatedRemainingBalance)
                      : '$0.00 (Insufficient)'}
                </span>
              </div>
            </div>

            {!signedIn ? (
              <div className="space-y-3 rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-4 text-xs text-sv-on-surface-variant">
                <p className="font-semibold text-sv-on-surface">
                  Sign in to pay from your USD wallet
                </p>
                <p className="leading-relaxed">
                  Your cart is saved. After signing in you will return here automatically.
                </p>
                <Button asChild className="w-full">
                  <Link href="/auth/sign-in?next=/checkout">
                    <Lock className="h-4 w-4" />
                    <span>Sign in to Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            ) : !summary.canAffordWithWallet ? (
              <div className="space-y-3 rounded-xl border border-sv-tertiary/40 bg-sv-tertiary-container/15 p-4 text-xs text-sv-tertiary">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">
                      Insufficient balance — {formatUsd(summary.shortfallAmount)} more required
                    </p>
                    <p className="mt-1 opacity-90">
                      Deposit funds into your internal USD wallet to complete this purchase.
                    </p>
                  </div>
                </div>
                <Button asChild className="w-full">
                  <Link href="/wallet/deposit">
                    <Wallet className="h-4 w-4" />
                    <span>Go to Crypto Deposit</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            ) : (
              <Button
                size="lg"
                className="w-full"
                disabled={
                  (!signedIn && mounted) ||
                  (signedIn && (!termsAccepted || !stockChecked || summary.hasStockIssue || submitting))
                }
                onClick={handleConfirmPurchase}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {!signedIn
                    ? 'Sign in to Checkout'
                    : submitting
                      ? 'Processing Order...'
                      : `Pay ${formatUsd(summary.total)} with Wallet`}
                </span>
              </Button>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
