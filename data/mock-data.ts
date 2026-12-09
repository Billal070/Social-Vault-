import type {
  ActiveSessionItem,
  Category,
  Coupon,
  DepositRecord,
  DownloadLogEntry,
  LoginActivityItem,
  NotificationItem,
  Order,
  PlaceholderCryptoChannel,
  PrivacySettings,
  Product,
  ProductQuestion,
  ProductReview,
  SupportTicket,
  UserProfile,
  WalletTransaction,
} from '@/types';

export const PRODUCT_IMAGES = {
  bmVault: '/images/products/fb-bm-vault.jpg',
  agedProfiles: '/images/products/fb-aged-profiles.jpg',
  verifiedPage: '/images/products/fb-verified-page.jpg',
  xlsxBox: '/images/products/vault-xlsx-box.jpg',
} as const;

export const CATEGORIES: Category[] = [
  {
    slug: 'facebook-business-managers',
    name: 'Facebook Business Managers',
    shortLabel: 'Business Managers',
    description: 'Verified BM1, BM5, and BM10 structures with clean domain verification history.',
    itemCount: 0,
    iconName: 'shield',
  },
  {
    slug: 'facebook-aged-profiles',
    name: 'Aged Facebook Profiles',
    shortLabel: 'Aged Profiles',
    description: 'Established profiles with recovery details, 2FA setup support, and clean history.',
    itemCount: 0,
    iconName: 'users',
  },
  {
    slug: 'facebook-ad-accounts',
    name: 'Facebook Ad Accounts',
    shortLabel: 'Ad Accounts',
    description: 'Advertising accounts configured for media buying and agency operations.',
    itemCount: 0,
    iconName: 'megaphone',
  },
  {
    slug: 'facebook-pages',
    name: 'Verified Facebook Pages',
    shortLabel: 'Facebook Pages',
    description: 'Established brand and community pages with clean page quality.',
    itemCount: 0,
    iconName: 'badge-check',
  },
  {
    slug: 'facebook-reinstated-assets',
    name: 'Reinstated & ID-Verified Assets',
    shortLabel: 'ID-Verified Assets',
    description: 'Identity-confirmed profiles and reinstated ad access assets.',
    itemCount: 0,
    iconName: 'globe',
  },
  {
    slug: 'upcoming-vault-categories',
    name: 'Upcoming Categories',
    shortLabel: 'Coming Soon',
    description: 'Additional social platforms, verification kits, and digital tools coming soon.',
    itemCount: 0,
    iconName: 'layers',
    isUpcoming: true,
    badgeText: 'Planned Next',
  },
];

export const PRODUCTS: Product[] = [];

export const COUPONS: Coupon[] = [];

export const PLACEHOLDER_CRYPTO_CHANNELS: PlaceholderCryptoChannel[] = [];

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

export const TELEGRAM_LINKS = {
  supportHandle: '',
  supportUrl: '',
  channelHandle: '',
  channelUrl: '',
};
