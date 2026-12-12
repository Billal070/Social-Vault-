import type {
  ActiveSessionItem,
  DepositRecord,
  DownloadLogEntry,
  LoginActivityItem,
  NotificationItem,
  Order,
  PrivacySettings,
  ProductQuestion,
  ProductReview,
  SupportTicket,
  UserProfile,
  WalletTransaction,
} from '@/types';

/**
 * Non-catalog initial UI state.
 *
 * The catalog is owned exclusively by Supabase (products created in the Admin
 * panel). No demo products, coupons, or payment channels live here.
 */

export const INITIAL_DEPOSITS: DepositRecord[] = [];

export const INITIAL_TRANSACTIONS: WalletTransaction[] = [];

export const INITIAL_ORDERS: Order[] = [];

export const INITIAL_DOWNLOAD_LOGS: DownloadLogEntry[] = [];

export const INITIAL_REVIEWS: ProductReview[] = [];

export const INITIAL_QUESTIONS: ProductQuestion[] = [];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export const INITIAL_TICKETS: SupportTicket[] = [];

export const INITIAL_LOGIN_ACTIVITY: LoginActivityItem[] = [];

export const INITIAL_ACTIVE_SESSIONS: ActiveSessionItem[] = [];

export const INITIAL_PROFILE: UserProfile = {
  fullName: '',
  username: '',
  email: '',
  country: 'United States',
  timezone: 'America/New_York (UTC-5)',
  avatarInitials: '',
  memberSince: '',
  twoFactorEnabled: false,
};

export const INITIAL_PRIVACY: PrivacySettings = {
  maskBalanceInHeader: false,
  showActivityStatus: true,
  emailOrderAlerts: true,
  emailDepositAlerts: true,
  emailSecurityAlerts: true,
};
