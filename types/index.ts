export type Locale = 'en' | 'zh' | 'vi';
export type ThemeMode = 'dark' | 'light' | 'system';

export interface ProductVariant {
  id: string;
  name: string;
  price: number;
  regularPrice: number;
  stock: number;
  sku: string;
  specHighlight: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductFaqItem {
  question: string;
  answer: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  price: number;
  regularPrice: number;
  stock: number;
  rating: number;
  reviewCount: number;
  salesCount: number;
  featured: boolean;
  popular: boolean;
  isNew?: boolean;
  region: string;
  deliveryFormat: 'Digital File (.xlsx)';
  images: string[];
  specs: ProductSpec[];
  variants: ProductVariant[];
  xlsxPreviewColumns: string[];
  xlsxPreviewSampleRow: string[];
  faqs: ProductFaqItem[];
  createdAt: string;
}

export interface Category {
  slug: string;
  name: string;
  shortLabel: string;
  description: string;
  itemCount: number;
  iconName: 'shield' | 'users' | 'megaphone' | 'badge-check' | 'globe' | 'layers';
  isUpcoming?: boolean;
  badgeText?: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  minOrder: number;
  description: string;
  active: boolean;
}

export type DepositStatus =
  | 'Pending'
  | 'Confirming'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Expired';

export interface PlaceholderCryptoChannel {
  id: string;
  label: string;
  networkLabel: string;
  placeholderAddress: string;
  feePercent: number;
  estimatedMinutes: string;
  warningNote: string;
}

export interface DepositRecord {
  id: string;
  channelId: string;
  channelLabel: string;
  amountUsd: number;
  feeUsd: number;
  creditedUsd: number;
  txHash: string;
  proofFileName?: string;
  status: DepositStatus;
  createdAt: string;
  updatedAt: string;
  reviewerNote?: string;
}

export type TransactionType = 'deposit' | 'purchase' | 'refund' | 'reserve' | 'release';

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  title: string;
  referenceId: string;
  amountUsd: number; // positive for credit, negative for debit
  balanceAfterUsd: number;
  status: 'Completed' | 'Pending' | 'Reversed';
  createdAt: string;
  method: string;
}

export type OrderTimelineStage =
  | 'Order Placed'
  | 'Payment Pending'
  | 'Payment Confirmed'
  | 'Processing'
  | 'Ready for Download'
  | 'Delivered'
  | 'Failed'
  | 'Cancelled';

export interface OrderTimelineEntry {
  stage: OrderTimelineStage;
  completed: boolean;
  current?: boolean;
  timestamp?: string;
  note: string;
}

export interface OrderItem {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantName: string;
  sku: string;
  quantity: number;
  refundedQuantity?: number;
  unitPrice: number;
  lineTotal: number;
  image: string;
}

export interface DeliveryFile {
  id: string;
  orderId: string;
  fileName: string;
  format: '.xlsx';
  generatedAt: string;
  fileSize: string;
  downloadCount: number;
  lastDownloadedAt?: string;
  sampleRows: Record<string, string>[];
  storageBucket?: string;
  storagePath?: string;
}

export interface DownloadLogEntry {
  id: string;
  orderId: string;
  fileName: string;
  downloadedAt: string;
  device: string;
}

export interface Order {
  id: string;
  transactionRef: string;
  /** Single public Order ID shown in the UI (platform ref or SV parent). */
  publicOrderReference: string;
  isMultiProduct: boolean;
  createdAt: string;
  status: OrderTimelineStage;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  total: number;
  timeline: OrderTimelineEntry[];
  deliveryFile?: DeliveryFile;
  deliveryFiles?: DeliveryFile[];
}

export interface ProductReview {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  authorName: string;
  authorInitials: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
  notHelpfulCount: number;
  userVote?: 'helpful' | 'not_helpful';
  reported?: boolean;
  createdAt: string;
}

export interface ProductQuestion {
  id: string;
  productId: string;
  authorName: string;
  question: string;
  answer?: string;
  answeredBy?: string;
  createdAt: string;
  answeredAt?: string;
}

export type NotificationCategory =
  | 'Deposit'
  | 'Order'
  | 'Delivery'
  | 'Refund'
  | 'Support'
  | 'Security';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  href?: string;
}

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';
export type TicketPriority = 'Low' | 'Normal' | 'High' | 'Urgent';
export type TicketCategory =
  | 'Deposit Verification'
  | 'Order & Delivery'
  | 'Product Replacement'
  | 'Account & Security'
  | 'General Inquiry';

export interface TicketMessage {
  id: string;
  sender: 'buyer' | 'support';
  senderName: string;
  body: string;
  attachmentName?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  relatedOrderId?: string;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
}

export interface LoginActivityItem {
  id: string;
  device: string;
  browser: string;
  location: string;
  ipMasked: string;
  timestamp: string;
  status: 'Success' | 'Blocked';
}

export interface ActiveSessionItem {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export interface PrivacySettings {
  showActivityStatus: boolean;
  emailOrderAlerts: boolean;
  emailDepositAlerts: boolean;
  emailSecurityAlerts: boolean;
  maskBalanceInHeader: boolean;
}

export interface UserProfile {
  fullName: string;
  username: string;
  email: string;
  avatarInitials: string;
  avatarUrl?: string;
  country: string;
  timezone: string;
  memberSince: string;
  twoFactorEnabled: boolean;
}

export interface CatalogFilterState {
  search: string;
  categories: string[];
  minPrice: number;
  maxPrice: number;
  inStockOnly: boolean;
  sortBy: 'featured' | 'popular' | 'newest' | 'rating' | 'price-asc' | 'price-desc';
}
