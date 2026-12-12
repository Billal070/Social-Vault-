'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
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
} from '@/data/mock-data';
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
  Product,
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

  // Account State
  isAuthenticated: boolean;
  authUserId: string | null;
  profile: UserProfile;
  privacy: PrivacySettings;
  loginActivity: LoginActivityItem[];
  activeSessions: ActiveSessionItem[];

  // Marketplace & Shopping
  catalogProducts: Product[];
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
  setAuth: (userId: string, email: string) => void;
  clearAuth: () => void;
  signOut: () => Promise<void>;
  updateProfile: (partial: Partial<UserProfile>) => void;
  updatePrivacy: (partial: Partial<PrivacySettings>) => void;
  revokeSession: (sessionId: string) => void;

  // Actions: Cart & Wishlist
  setCatalogProducts: (products: Product[]) => void;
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
  }) => SupportTicket | null;
  replySupportTicket: (ticketId: string, body: string, attachmentName?: string) => void;
  closeSupportTicket: (ticketId: string) => void;
}

export const useVaultStore = create<VaultState>()(
  persist(
    (set, get) => ({
      locale: 'en',
      theme: 'dark',

      isAuthenticated: false,
      authUserId: null,
      profile: INITIAL_PROFILE,
      privacy: INITIAL_PRIVACY,
      loginActivity: INITIAL_LOGIN_ACTIVITY,
      activeSessions: INITIAL_ACTIVE_SESSIONS,

      catalogProducts: [],
      cart: [],
      savedForLater: [],
      couponCode: null,
      wishlist: [],
      recentlyViewed: [],
      searchHistory: [],

      walletAvailableUsd: 0,
      walletReservedUsd: 0,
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

      setAuth: (userId, email) =>
        set((state) => ({
          isAuthenticated: true,
          authUserId: userId,
          profile: { ...state.profile, email },
        })),

      clearAuth: () =>
        set({
          isAuthenticated: false,
          authUserId: null,
          profile: INITIAL_PROFILE,
        }),

      signOut: async () => {
        const { createSupabaseBrowserClient } = await import('@/lib/supabase/client');
        await createSupabaseBrowserClient().auth.signOut();
        set({
          isAuthenticated: false,
          authUserId: null,
          profile: INITIAL_PROFILE,
        });
      },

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

      setCatalogProducts: (products) => set({ catalogProducts: products }),

      addToCart: (productId, variantId, quantity = 1) =>
        set((state) => {
          const product = state.catalogProducts.find((p) => p.id === productId);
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
          const product = state.catalogProducts.find((p) => p.id === productId);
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

      completeSimulatedCheckout: () => ({
        ok: false,
        error: 'Checkout is currently unavailable while wallet services are being configured.',
      }),

      advanceSimulatedOrderStage: () => {
        // Order status updates are managed by the server once orders are live.
      },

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

      submitSimulatedDeposit: () => ({
        ok: false,
        error: 'Deposit submissions are currently unavailable while payment channels are being configured.',
      }),

      simulateDepositStatusChange: () => {
        // Deposit verification is managed by the server once payment channels are live.
      },

      addReview: (input) =>
        set((state) => {
          if (!state.isAuthenticated) return state;
          const hasPurchased = state.orders.some((o) =>
            o.items.some((i) => i.productId === input.productId),
          );
          const newReview: ProductReview = {
            id: `rev-${Date.now()}`,
            productId: input.productId,
            productSlug: input.productSlug,
            productName: input.productName,
            authorName: state.profile.fullName || 'Customer',
            authorInitials: state.profile.avatarInitials || 'CU',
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
        set((state) => {
          if (!state.isAuthenticated) return state;
          return {
            questions: [
              {
                id: `qa-${Date.now()}`,
                productId,
                authorName: state.profile.fullName || 'Customer',
                question: question.trim(),
                createdAt: new Date().toISOString(),
              },
              ...state.questions,
            ],
          };
        }),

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
        const state = get();
        if (!state.isAuthenticated) return null;
        const now = new Date().toISOString();
        const ticketId = `TK-${Math.floor(410 + Math.random() * 580)}`;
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
              senderName: state.profile.fullName || 'Customer',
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
              message: `Your ticket "${ticket.subject}" has been submitted to our support team.`,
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
          if (!state.isAuthenticated) return state;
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
                        senderName: state.profile.fullName || 'Customer',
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
      name: 'social-vault-buyer-store-v2',
      version: 3,
      migrate: (persistedState) => {
        const s = (persistedState ?? {}) as Record<string, unknown>;
        return {
          locale: (s.locale as VaultState['locale']) ?? 'en',
          theme: (s.theme as VaultState['theme']) ?? 'dark',
          cart: Array.isArray(s.cart) ? (s.cart as VaultState['cart']) : [],
          savedForLater: Array.isArray(s.savedForLater)
            ? (s.savedForLater as VaultState['savedForLater'])
            : [],
          couponCode: (s.couponCode as VaultState['couponCode']) ?? null,
          wishlist: Array.isArray(s.wishlist) ? (s.wishlist as VaultState['wishlist']) : [],
          recentlyViewed: Array.isArray(s.recentlyViewed)
            ? (s.recentlyViewed as VaultState['recentlyViewed'])
            : [],
          searchHistory: Array.isArray(s.searchHistory)
            ? (s.searchHistory as VaultState['searchHistory'])
            : [],
          privacy: (s.privacy as VaultState['privacy']) ?? INITIAL_PRIVACY,
        };
      },
      partialize: (state) => ({
        locale: state.locale,
        theme: state.theme,
        cart: state.cart,
        savedForLater: state.savedForLater,
        couponCode: state.couponCode,
        wishlist: state.wishlist,
        recentlyViewed: state.recentlyViewed,
        searchHistory: state.searchHistory,
        privacy: state.privacy,
      }),
    },
  ),
);
