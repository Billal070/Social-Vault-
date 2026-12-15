'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check, Heart, ShoppingCart, Star } from 'lucide-react';
import { toast } from 'sonner';
import type { Product } from '@/types';
import { useVaultStore } from '@/store/use-vault-store';
import { useT } from '@/hooks/use-t';
import { calculateDiscountPercent, formatUsd } from '@/lib/marketplace-logic';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { t } = useT();
  const addToCart = useVaultStore((s) => s.addToCart);
  const wishlist = useVaultStore((s) => s.wishlist);
  const toggleWishlist = useVaultStore((s) => s.toggleWishlist);

  const [justAdded, setJustAdded] = useState(false);

  const isWishlisted = wishlist.includes(product.id);
  const discountPct = calculateDiscountPercent(product.regularPrice, product.price);
  const isOutOfStock = product.stock <= 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product.id, product.variants[0]?.id, 1);
    setJustAdded(true);
    toast.success(`Added "${product.name}" to cart`);
    setTimeout(() => setJustAdded(false), 1200);
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
    toast.info(isWishlisted ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  return (
    <article className="sv-card sv-card-interactive group flex flex-col overflow-hidden">
      {/* Image */}
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-sv-surface-lowest"
      >
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 25vw"
          referrerPolicy="no-referrer"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-md border border-white/15 bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
            {product.categoryName.replace('Facebook ', '')}
          </span>
        </div>

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          className={cn(
            'absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-sm transition-colors cursor-pointer',
            isWishlisted
              ? 'border-sv-primary bg-sv-primary-container text-sv-on-primary-container'
              : 'border-white/15 bg-black/60 text-white hover:bg-black/80',
          )}
        >
          <Heart className={cn('h-4 w-4', isWishlisted && 'fill-current')} />
        </button>

        {discountPct > 0 && (
          <span className="absolute bottom-3 left-3 rounded-md bg-sv-tertiary-container px-2 py-0.5 text-[11px] font-semibold text-sv-on-tertiary-container tabular-nums">
            -{discountPct}%
          </span>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1 text-sv-tertiary">
              <Star className="h-3.5 w-3.5 fill-current" />
              <span className="font-semibold text-sv-on-surface tabular-nums">
                {product.rating.toFixed(1)}
              </span>
              <span className="text-sv-outline tabular-nums">({product.reviewCount})</span>
            </div>
            <span
              className={cn(
                'text-xs font-medium tabular-nums',
                isOutOfStock ? 'text-sv-error' : 'text-sv-secondary',
              )}
            >
              {isOutOfStock ? t('out_of_stock') : `${product.stock} in stock`}
            </span>
          </div>

          <Link href={`/product/${product.slug}`} className="block">
            <h3 className="line-clamp-2 text-base font-semibold text-sv-on-surface transition-colors group-hover:text-sv-primary">
              {product.name}
            </h3>
          </Link>

          {product.shortDescription.trim() && (
            <p className="line-clamp-2 text-sm text-sv-on-surface-variant">
              {product.shortDescription}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-sv-hairline pt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-bold text-sv-on-surface tabular-nums">
              {formatUsd(product.price)}
            </span>
            {product.regularPrice > product.price && (
              <span className="text-xs text-sv-outline line-through tabular-nums">
                {formatUsd(product.regularPrice)}
              </span>
            )}
          </div>

          <Button
            size="sm"
            variant={justAdded ? 'emerald' : 'default'}
            disabled={isOutOfStock}
            onClick={handleAdd}
            aria-label={`${
              justAdded ? t('added_to_cart') : isOutOfStock ? t('out_of_stock') : t('add_to_cart')
            }: ${product.name}`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{t('added_to_cart')}</span>
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>{isOutOfStock ? t('out_of_stock') : t('add_to_cart')}</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}
