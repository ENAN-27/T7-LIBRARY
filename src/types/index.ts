import { Timestamp } from 'firebase/firestore';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  order: number;
  isActive: boolean;
}

export interface Book {
  id: string;
  title: string;
  slug: string;
  author: string;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  coverUrl: string;
  previewImages?: string[];
  pdfStoragePath: string;
  /** Google Drive file ID for PDFs hosted outside Firebase Storage. */
  pdfDriveFileId?: string;
  fileFormat: string;
  fileSize: string;
  pages: number;
  language: string;
  isFeatured: boolean;
  isSpecialOffer: boolean;
  isRecommended: boolean;
  isPublished: boolean;
  salesCount: number;
  downloadCount: number;
  ratingAverage: number;
  ratingCount: number;
  createdAt?: Timestamp | any;
  updatedAt?: Timestamp | any;
}

export interface CartItem {
  book: Book;
}

export type OrderStatus =
  | 'AWAITING_PAYMENT'
  | 'PENDING_VERIFICATION'
  | 'PAID'
  | 'REJECTED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface OrderItem {
  bookId: string;
  title: string;
  author: string;
  coverUrl: string;
  price: number;
  effectivePrice: number;
}

export interface PaymentDetails {
  mode: 'MANUAL' | 'API';
  senderNumber: string;
  trxId: string;
  paidAmount: number;
  submittedAt: string;
}

export interface VerificationLog {
  decision: string;
  note: string;
  verifiedBy: string;
  timestamp: string;
}

export interface Order {
  orderId: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  appliedCoupon?: string | null;
  totalAmount: number;
  currency: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentDetails?: PaymentDetails | null;
  rejectionReason?: string;
  verificationHistory?: VerificationLog[];
  createdAt?: Timestamp | any;
  paidAt?: Timestamp | any;
}

export interface PurchasedBook {
  bookId: string;
  title: string;
  author: string;
  coverUrl: string;
  orderId: string;
  orderNumber: string;
  purchasedAt?: Timestamp | any;
  downloadCount: number;
  lastDownloadedAt?: Timestamp | any;
  revoked: boolean;
}

export interface Review {
  id: string;
  bookId: string;
  bookTitle?: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp | any;
}

export interface UserNotification {
  id: string;
  title: string;
  message: string;
  type: 'ORDER' | 'PAYMENT' | 'SYSTEM';
  read: boolean;
  createdAt?: Timestamp | any;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role?: 'admin' | 'customer';
  isSuspended?: boolean;
  totalSpent?: number;
  orderCount?: number;
  createdAt?: Timestamp | any;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  currencySymbol: string;
  currencyCode: string;
  // Payment Settings
  bkashMode: 'MANUAL' | 'API';
  bkashNumber: string;
  bkashAccountType: 'Personal' | 'Merchant' | 'Agent';
  bkashInstructions: string;
  // Promo & Limits
  promoCode: string;
  promoDiscountPercent: number;
  maxDownloadsPerBook: number;
  maintenanceMode: boolean;
  // SEO
  seoTitle: string;
  seoDescription: string;
  // Email SMTP (optional)
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  // Contact & Socials
  supportEmail: string;
  supportPhone: string;
  address: string;
  facebookUrl: string;
  youtubeUrl: string;
  telegramUrl: string;
  footerText: string;
}

export interface SiteCmsContent {
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroBannerUrl: string;
  promoBannerText: string;
  showFeatured: boolean;
  showBestsellers: boolean;
  showRecent: boolean;
  showCategories: boolean;
  showSpecialOffers: boolean;
  showRecommended: boolean;
  showReviews: boolean;
  showNewsletter: boolean;
  aboutUsHtml: string;
  contactUsHtml: string;
  faqHtml: string;
  termsHtml: string;
  privacyHtml: string;
}