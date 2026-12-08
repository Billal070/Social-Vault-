'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  COUPONS,
  INITIAL_ACTIVE_SESSIONS,
  INITIAL_DEPOSITS,
  INITIAL_DOWNLOAD_LOGS,
  INITIAL_LOGIN_ACTIVITY,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRIVACY,
  INITIAL_PROFILE,
  INITIAL_QUESTIONS,
  INITIAL_REVIEWS,
  INITIAL_TICKETS,
  INITIAL_TRANSACTIONS,
  PLACEHOLDER_CRYPTO_CHANNELS,
  PRODUCTS,
} from '@/data/mock-data';
import {
  buildOrderTimeline,
  calculateCartSummary,
  calculateDepositPreview,
  roundUsd,
} from '@/lib/marketplace-logic';
import type {
  ActiveSessionItem,
  CartItem,
  DepositRecord,
  DepositStatus,
  DownloadLogEntry,
  Locale,
  LoginActivityItem,
  NotificationItem,
  Order,
  OrderTimelineStage,
  PrivacySettings,
  ProductQuestion,
  ProductReview,
  SupportTicket,
  ThemeMode,
  TicketCategory,
  TicketPriority,
  UserProfile,
  WalletTransaction,
} from '@/types';

interface VaultState {
  // Preferences
  locale: Locale;
  theme: ThemeMode;

  // Simulated Auth
  isAuthenticated: boolean;
  profile: UserProfile;
  privacy: PrivacySettings;
  loginActivity: LoginActivityItem[];
  activeSessions: ActiveSessionItem[];

  // Marketplace & Shopping
  cart: CartItem[];
  savedForLater: CartItem[];
  couponCode: string | null;
  wishlist: string[];
  recentlyViewed: string[];
  searchHistory: string[];

  // Wallet & Deposits
  walletAvailableUsd: number;
  walletReservedUsd: number;
  deposits: DepositRecord[];
  transactions: WalletTransaction[];

  // Orders & Downloads
  orders: Order[];
  downloadLogs: DownloadLogEntry[];

  // Community & Support
  reviews: ProductReview[];
  questions: ProductQuestion[];
  notifications: NotificationItem[];
  tickets: SupportTicket[];

  // Actions: Preferences
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeMode) => void;

  // Actions: Auth & Profile
  signInDemo: (email: string) => void;
  registerDemo: (fullName: string, email: string) => void;
  signOutDemo: () => void;
  updateProfile: (partial: Partial<UserProfile>) => void;
  updatePrivacy: (partial: Partial<PrivacySettings>) => void;
  revokeSession: (sessionId: string) => void;

  // Actions: Cart & Wishlist
  addToCart: (productId: string, variantId?: string, quantity?: number) => void;
  updateCartQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  saveItemForLater: (productId: string, variantId: string) => void;
  moveSavedToCart: (productId: string, variantId: string) => void;
  removeSavedItem: (productId: string, variantId: string) => void;
  setCouponCode: (code: string | null) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  recordRecentlyViewed: (productId: string) => void;
  addSearchHistory: (term: string) => void;
  removeSearchHistoryItem: (term: string) => void;
  clearSearchHistory: () => void;

  // Actions: Checkout & Orders
  completeSimulatedCheckout: () => { ok: boolean; orderId?: string; error?: string };
  advanceSimulatedOrderStage: (orderId: string, targetStage: OrderTimelineStage) => void;
  recordFileDownload: (orderId: string, fileName: string) => void;

  // Actions: Wallet & Crypto Deposit
  submitSimulatedDeposit: (input: {
    channelId: string;
    amountUsd: number;
    txHash: string;
    proofFileName?: string;
  }) => { ok: boolean; deposit?: DepositRecord; error?: string };
  simulateDepositStatusChange: (depositId: string, status: DepositStatus) => void;

  // Actions: Reviews & Q&A
  addReview: (input: {
    productId: string;
    productSlug: string;
    productName: string;
    rating: number;
    title: string;
    comment: string;
  }) => void;
  voteReview: (reviewId: string, vote: 'helpful' | 'not_helpful') => void;
  reportReview: (reviewId: string) => void;
  addProductQuestion: (productId: string, question: string) => void;

  // Actions: Notifications & Support
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  createSupportTicket: (input: {
    subject: string;
    category: TicketCategory;
    priority: TicketPriority;
    relatedOrderId?: string;
    message: string;
    attachmentName?: string;
  }) => SupportTicket;
  replySupportTicket: (ticketId: string, body: string, attachmentName?: string) => void;
  closeSupportTicket: (ticketId: string) => void;
}

export const useVaultStore = create<VaultState>()(
  persist(
    (set, get) => ({
      locale: 'en',
      theme: 'dark',

      isAuthenticated: true,
      profile: INITIAL_PROFILE,
      privacy: INITIAL_PRIVACY,
      loginActivity: INITIAL_LOGIN_ACTIVITY,
      activeSessions: INITIAL_ACTIVE_SESSIONS,

      cart: [
        { productId: 'prod-fb-bm5-verified', variantId: 'var-bm5-std', quantity: 1 },
        { productId: 'prod-fb-aged-2018-pack', variantId: 'var-aged-single', quantity: 1 },
      ],
      savedForLater: [],
      couponCode: 'VAULT10',
      wishlist: ['prod-fb-bm10-agency', 'prod-fb-page-10k'],
      recentlyViewed: [
        'prod-fb-bm5-verified',
        'prod-fb-aged-2018-pack',
        'prod-fb-reinstated-profile',
      ],
      searchHistory: ['BM5', 'Aged 2018 Profile', 'Facebook Ad Account'],

      walletAvailableUsd: 248.5,
      walletReservedUsd: 48.0,
      deposits: INITIAL_DEPOSITS,
      transactions: INITIAL_TRANSACTIONS,

      orders: INITIAL_ORDERS,
      downloadLogs: INITIAL_DOWNLOAD_LOGS,

      reviews: INITIAL_REVIEWS,
      questions: INITIAL_QUESTIONS,
      notifications: INITIAL_NOTIFICATIONS,
      tickets: INITIAL_TICKETS,

      setLocale: (locale) => set({ locale }),
      setTheme: (theme) => set({ theme }),

      signInDemo: (email) =>
        set((state) => ({
          isAuthenticated: true,
          profile: {
            ...state.profile,
            email: email.trim() || state.profile.email,
          },
          loginActivity: [
            {
              id: `log-${Date.now()}`,
              device: 'Current Browser Session',
              browser: 'Web Client (Simulated)',
              location: state.profile.country,
              ipMasked: '127.0.•••.1',
              timestamp: new Date().toISOString(),
              status: 'Success',
            },
            ...state.loginActivity,
          ],
        })),

      registerDemo: (fullName, email) =>
        set((state) => {
          const cleanName = fullName.trim() || 'Vault Buyer';
          const initials = cleanName
            .split(/\s+/)
            .map((p) => p[0]?.toUpperCase() ?? '')
            .join('')
            .slice(0, 2);
          return {
            isAuthenticated: true,
            profile: {
              ...state.profile,
              fullName: cleanName,
              username: cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'vault_buyer',
              email: email.trim(),
              avatarInitials: initials || 'VB',
              memberSince: new Date().toISOString().slice(0, 10),
            },
            notifications: [
              {
                id: `notif-${Date.now()}`,
                category: 'Security',
                title: 'Welcome to Social Vault',
                message: 'Your simulated buyer account is active and ready to browse or deposit.',
                createdAt: new Date().toISOString(),
                read: false,
                href: '/dashboard',
              },
              ...state.notifications,
            ],
          };
        }),

      signOutDemo: () => set({ isAuthenticated: false }),

      updateProfile: (partial) =>
        set((state) => ({
          profile: { ...state.profile, ...partial },
        })),

      updatePrivacy: (partial) =>
        set((state) => ({
          privacy: { ...state.privacy, ...partial },
        })),

      revokeSession: (sessionId) =>
        set((state) => ({
          activeSessions: state.activeSessions.filter((s) => s.id !== sessionId || s.current),
        })),

      addToCart: (productId, variantId, quantity = 1) =>
        set((state) => {
          const product = PRODUCTS.find((p) => p.id === productId);
          if (!product) return state;
          const targetVariant =
            product.variants.find((v) => v.id === variantId) ?? product.variants[0];
          if (!targetVariant || targetVariant.stock <= 0) return state;

          const existingIdx = state.cart.findIndex(
            (i) => i.productId === productId && i.variantId === targetVariant.id,
          );
          if (existingIdx >= 0) {
            const updated = [...state.cart];
            const nextQty = Math.min(
              targetVariant.stock,
              updated[existingIdx].quantity + quantity,
            );
            updated[existingIdx] = { ...updated[existingIdx], quantity: nextQty };
            return { cart: updated };
          }
          return {
            cart: [
              ...state.cart,
              {
                productId,
                variantId: targetVariant.id,
                quantity: Math.min(targetVariant.stock, Math.max(1, quantity)),
              },
            ],
          };
        }),

      updateCartQuantity: (productId, variantId, quantity) =>
        set((state) => {
          const product = PRODUCTS.find((p) => p.id === productId);
          const variant = product?.variants.find((v) => v.id === variantId);
          const maxStock = variant?.stock ?? 99;
          const nextQty = Math.max(1, Math.min(maxStock, quantity));
          return {
            cart: state.cart.map((i) =>
              i.productId === productId && i.variantId === variantId
                ? { ...i, quantity: nextQty }
                : i,
            ),
          };
        }),

      removeFromCart: (productId, variantId) =>
        set((state) => ({
          cart: state.cart.filter(
            (i) => !(i.productId === productId && i.variantId === variantId),
          ),
        })),

      saveItemForLater: (productId, variantId) =>
        set((state) => {
          const item = state.cart.find(
            (i) => i.productId === productId && i.variantId === variantId,
          );
          if (!item) return state;
          const alreadySaved = state.savedForLater.some(
            (i) => i.productId === productId && i.variantId === variantId,
          );
          return {
            cart: state.cart.filter(
              (i) => !(i.productId === productId && i.variantId === variantId),
            ),
            savedForLater: alreadySaved ? state.savedForLater : [item, ...state.savedForLater],
          };
        }),

      moveSavedToCart: (productId, variantId) =>
        set((state) => {
          const item = state.savedForLater.find(
            (i) => i.productId === productId && i.variantId === variantId,
          );
          if (!item) return state;
          const existsInCart = state.cart.some(
            (i) => i.productId === productId && i.variantId === variantId,
          );
          return {
            savedForLater: state.savedForLater.filter(
              (i) => !(i.productId === productId && i.variantId === variantId),
            ),
            cart: existsInCart ? state.cart : [...state.cart, item],
          };
        }),

      removeSavedItem: (productId, variantId) =>
        set((state) => ({
          savedForLater: state.savedForLater.filter(
            (i) => !(i.productId === productId && i.variantId === variantId),
          ),
        })),

      setCouponCode: (couponCode) => set({ couponCode }),

      clearCart: () => set({ cart: [], couponCode: null }),

      toggleWishlist: (productId) =>
        set((state) => ({
          wishlist: state.wishlist.includes(productId)
            ? state.wishlist.filter((id) => id !== productId)
            : [productId, ...state.wishlist],
        })),

      recordRecentlyViewed: (productId) =>
        set((state) => ({
          recentlyViewed: [
            productId,
            ...state.recentlyViewed.filter((id) => id !== productId),
          ].slice(0, 12),
        })),

      addSearchHistory: (term) =>
        set((state) => {
          const clean = term.trim();
          if (!clean) return state;
          return {
            searchHistory: [
              clean,
              ...state.searchHistory.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
            ].slice(0, 8),
          };
        }),

      removeSearchHistoryItem: (term) =>
        set((state) => ({
          searchHistory: state.searchHistory.filter((item) => item !== term),
        })),

      clearSearchHistory: () => set({ searchHistory: [] }),

      completeSimulatedCheckout: () => {
        const state = get();
        const summary = calculateCartSummary({
          items: state.cart,
          products: PRODUCTS,
          coupons: COUPONS,
          couponCode: state.couponCode,
          walletAvailableUsd: state.walletAvailableUsd,
        });

        if (summary.lines.length === 0) {
          return { ok: false, error: 'Your shopping cart is empty.' };
        }
        if (summary.hasStockIssue) {
          return {
            ok: false,
            error: 'One or more cart items exceed current stock availability.',
          };
        }
        if (!summary.canAffordWithWallet) {
          return {
            ok: false,
            error: 'Insufficient USD wallet balance. Please deposit funds first.',
          };
        }

        const now = new Date().toISOString();
        const orderNum = Math.floor(9000 + Math.random() * 900);
        const orderId = `SV-${orderNum}`;
        const txnId = `TXN-${Math.floor(91000 + Math.random() * 8000)}`;
        const newBalance = roundUsd(state.walletAvailableUsd - summary.total);

        const orderItems = summary.lines.map((line) => ({
          productId: line.product.id,
          productSlug: line.product.slug,
          productName: line.product.name,
          variantId: line.variantId,
          variantName: line.variantName,
          sku: line.sku,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          lineTotal: line.lineTotal,
          image: line.product.images[0],
        }));

        const sampleRows = orderItems.flatMap((item) =>
          Array.from({ length: item.quantity }).map((_, idx) => ({
            Notice: 'SAMPLE DATA ONLY — SIMULATED DELIVERY',
            Order_ID: orderId,
            Product: item.productName,
            SKU: item.sku,
            Asset_Reference: `SAMPLE-${item.sku}-${idx + 1}`,
            Access_Token: `DEMO-TOKEN-${orderNum}-${idx + 1}`,
            Status: 'Sample Order Ready',
          })),
        );

        const newOrder: Order = {
          id: orderId,
          transactionRef: txnId,
          createdAt: now,
          status: 'Delivered',
          items: orderItems,
          subtotal: summary.subtotal,
          discount: summary.discount,
          couponCode: summary.appliedCoupon?.code,
          total: summary.total,
          timeline: buildOrderTimeline('Delivered', now, orderId, summary.total),
          deliveryFile: {
            id: `FILE-${orderNum}`,
            orderId,
            fileName: `${orderId}_delivery_sample.xlsx`,
            format: '.xlsx',
            generatedAt: now,
            fileSize: `${(12.4 + sampleRows.length * 1.8).toFixed(1)} KB`,
            downloadCount: 0,
            sampleRows,
          },
        };

        const newTxn: WalletTransaction = {
          id: txnId,
          type: 'purchase',
          title: `Order #${orderId} Payment`,
          referenceId: orderId,
          amountUsd: -summary.total,
          balanceAfterUsd: newBalance,
          status: 'Completed',
          createdAt: now,
          method: 'Internal USD Wallet',
        };

        const newNotif: NotificationItem = {
          id: `notif-${Date.now()}`,
          category: 'Delivery',
          title: `Order #${orderId} Delivered`,
          message: `Simulated purchase settled ($${summary.total.toFixed(2)}). Your sample .xlsx file is ready.`,
          createdAt: now,
          read: false,
          href: `/orders/${orderId}`,
        };

        set({
          walletAvailableUsd: newBalance,
          cart: [],
          couponCode: null,
          orders: [newOrder, ...state.orders],
          transactions: [newTxn, ...state.transactions],
          notifications: [newNotif, ...state.notifications],
        });

        return { ok: true, orderId };
      },

      advanceSimulatedOrderStage: (orderId, targetStage) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            orders: state.orders.map((order) => {
              if (order.id !== orderId) return order;
              const nextTimeline = buildOrderTimeline(
                targetStage,
                now,
                order.id,
                order.total,
              );
              const needsFile =
                (targetStage === 'Ready for Download' || targetStage === 'Delivered') &&
                !order.deliveryFile;
              return {
                ...order,
                status: targetStage,
                timeline: nextTimeline,
                deliveryFile: needsFile
                  ? {
                      id: `FILE-${order.id}`,
                      orderId: order.id,
                      fileName: `${order.id}_delivery_sample.xlsx`,
                      format: '.xlsx',
                      generatedAt: now,
                      fileSize: '15.0 KB',
                      downloadCount: 0,
                      sampleRows: order.items.map((it, idx) => ({
                        Notice: 'SAMPLE DATA ONLY — SIMULATED DELIVERY',
                        Order_ID: order.id,
                        SKU: it.sku,
                        Asset_Reference: `SAMPLE-${it.sku}-${idx + 1}`,
                      })),
                    }
                  : order.deliveryFile,
              };
            }),
          };
        }),

      recordFileDownload: (orderId, fileName) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            orders: state.orders.map((o) =>
              o.id === orderId && o.deliveryFile
                ? {
                    ...o,
                    deliveryFile: {
                      ...o.deliveryFile,
                      downloadCount: o.deliveryFile.downloadCount + 1,
                      lastDownloadedAt: now,
                    },
                  }
                : o,
            ),
            downloadLogs: [
              {
                id: `DL-${Date.now()}`,
                orderId,
                fileName,
                downloadedAt: now,
                device: 'Current Browser Session',
              },
              ...state.downloadLogs,
            ],
          };
        }),

      submitSimulatedDeposit: ({ channelId, amountUsd, txHash, proofFileName }) => {
        const channel = PLACEHOLDER_CRYPTO_CHANNELS.find((c) => c.id === channelId);
        const calc = calculateDepositPreview(amountUsd, channel);
        if (!calc.valid || !channel) {
          return { ok: false, error: calc.error ?? 'Invalid deposit channel.' };
        }
        const now = new Date().toISOString();
        const depId = `DEP-2026-${Math.floor(8500 + Math.random() * 1400)}`;
        const record: DepositRecord = {
          id: depId,
          channelId: channel.id,
          channelLabel: channel.label,
          amountUsd: calc.amountUsd,
          feeUsd: calc.feeUsd,
          creditedUsd: calc.creditedUsd,
          txHash: txHash.trim(),
          proofFileName,
          status: 'Under Review',
          createdAt: now,
          updatedAt: now,
          reviewerNote: 'Submitted for simulated manual owner verification.',
        };

        set((state) => ({
          deposits: [record, ...state.deposits],
          notifications: [
            {
              id: `notif-${Date.now()}`,
              category: 'Deposit',
              title: `Deposit ${depId} Submitted`,
              message: `$${calc.amountUsd.toFixed(2)} submitted via ${channel.label}. Status: Under Review.`,
              createdAt: now,
              read: false,
              href: '/wallet/deposits',
            },
            ...state.notifications,
          ],
        }));

        return { ok: true, deposit: record };
      },

      simulateDepositStatusChange: (depositId, status) =>
        set((state) => {
          const target = state.deposits.find((d) => d.id === depositId);
          if (!target || target.status === status) return state;

          const now = new Date().toISOString();
          const wasApproved = target.status === 'Approved';
          const becomingApproved = status === 'Approved' && !wasApproved;

          const nextBalance = becomingApproved
            ? roundUsd(state.walletAvailableUsd + target.creditedUsd)
            : state.walletAvailableUsd;

          const nextTxns = becomingApproved
            ? [
                {
                  id: `TXN-${Math.floor(92000 + Math.random() * 7000)}`,
                  type: 'deposit' as const,
                  title: `Deposit ${target.id} Approved`,
                  referenceId: target.id,
                  amountUsd: target.creditedUsd,
                  balanceAfterUsd: nextBalance,
                  status: 'Completed' as const,
                  createdAt: now,
                  method: target.channelLabel,
                },
                ...state.transactions,
              ]
            : state.transactions;

          const nextNotif: NotificationItem = {
            id: `notif-${Date.now()}`,
            category: 'Deposit',
            title: `Deposit ${target.id}: ${status}`,
            message: becomingApproved
              ? `Simulated owner approval credited $${target.creditedUsd.toFixed(2)} to your USD wallet.`
              : `Simulated deposit status changed to ${status}.`,
            createdAt: now,
            read: false,
            href: '/wallet/deposits',
          };

          return {
            walletAvailableUsd: nextBalance,
            deposits: state.deposits.map((d) =>
              d.id === depositId
                ? {
                    ...d,
                    status,
                    updatedAt: now,
                    reviewerNote: `Simulated status updated to ${status}.`,
                  }
                : d,
            ),
            transactions: nextTxns,
            notifications: [nextNotif, ...state.notifications],
          };
        }),

      addReview: (input) =>
        set((state) => {
          const hasPurchased = state.orders.some((o) =>
            o.items.some((i) => i.productId === input.productId),
          );
          const newReview: ProductReview = {
            id: `rev-${Date.now()}`,
            productId: input.productId,
            productSlug: input.productSlug,
            productName: input.productName,
            authorName: state.profile.fullName,
            authorInitials: state.profile.avatarInitials,
            rating: input.rating,
            title: input.title.trim(),
            comment: input.comment.trim(),
            verifiedPurchase: hasPurchased,
            helpfulCount: 0,
            notHelpfulCount: 0,
            createdAt: new Date().toISOString(),
          };
          return { reviews: [newReview, ...state.reviews] };
        }),

      voteReview: (reviewId, vote) =>
        set((state) => ({
          reviews: state.reviews.map((r) => {
            if (r.id !== reviewId) return r;
            if (r.userVote === vote) return r;
            const helpfulDelta =
              (vote === 'helpful' ? 1 : 0) - (r.userVote === 'helpful' ? 1 : 0);
            const notHelpfulDelta =
              (vote === 'not_helpful' ? 1 : 0) - (r.userVote === 'not_helpful' ? 1 : 0);
            return {
              ...r,
              helpfulCount: Math.max(0, r.helpfulCount + helpfulDelta),
              notHelpfulCount: Math.max(0, r.notHelpfulCount + notHelpfulDelta),
              userVote: vote,
            };
          }),
        })),

      reportReview: (reviewId) =>
        set((state) => ({
          reviews: state.reviews.map((r) =>
            r.id === reviewId ? { ...r, reported: true } : r,
          ),
        })),

      addProductQuestion: (productId, question) =>
        set((state) => ({
          questions: [
            {
              id: `qa-${Date.now()}`,
              productId,
              authorName: state.profile.fullName,
              question: question.trim(),
              createdAt: new Date().toISOString(),
            },
            ...state.questions,
          ],
        })),

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),

      createSupportTicket: (input) => {
        const now = new Date().toISOString();
        const ticketId = `TK-${Math.floor(410 + Math.random() * 580)}`;
        const state = get();
        const ticket: SupportTicket = {
          id: ticketId,
          subject: input.subject.trim(),
          category: input.category,
          priority: input.priority,
          status: 'Open',
          relatedOrderId: input.relatedOrderId?.trim() || undefined,
          createdAt: now,
          updatedAt: now,
          messages: [
            {
              id: `msg-${Date.now()}`,
              sender: 'buyer',
              senderName: state.profile.fullName,
              body: input.message.trim(),
              attachmentName: input.attachmentName,
              createdAt: now,
            },
          ],
        };
        set({
          tickets: [ticket, ...state.tickets],
          notifications: [
            {
              id: `notif-${Date.now()}`,
              category: 'Support',
              title: `Support Ticket #${ticketId} Opened`,
              message: `Your ticket "${ticket.subject}" has been logged in our simulated support queue.`,
              createdAt: now,
              read: false,
              href: '/dashboard/support',
            },
            ...state.notifications,
          ],
        });
        return ticket;
      },

      replySupportTicket: (ticketId, body, attachmentName) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            tickets: state.tickets.map((t) =>
              t.id === ticketId
                ? {
                    ...t,
                    status: t.status === 'Closed' ? 'Open' : t.status,
                    updatedAt: now,
                    messages: [
                      ...t.messages,
                      {
                        id: `msg-${Date.now()}`,
                        sender: 'buyer',
                        senderName: state.profile.fullName,
                        body: body.trim(),
                        attachmentName,
                        createdAt: now,
                      },
                    ],
                  }
                : t,
            ),
          };
        }),

      closeSupportTicket: (ticketId) =>
        set((state) => ({
          tickets: state.tickets.map((t) =>
            t.id === ticketId
              ? { ...t, status: 'Closed', updatedAt: new Date().toISOString() }
              : t,
          ),
        })),
    }),
    {
      name: 'social-vault-buyer-store-v1',
    },
  ),
);
