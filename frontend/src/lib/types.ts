export type UserRole = 'super_admin' | 'business_owner' | 'business_staff';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  businessId: string | null;
  emailVerified: boolean;
  isActive: boolean;
  isDemo?: boolean;
  lastLoginAt?: string | null;
  preferences?: {
    emailAlerts: boolean;
    feedbackNotifications: boolean;
    weeklyDigest: boolean;
  };
  createdAt?: string;
}

export interface OpeningHour {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  open: string;
  close: string;
  closed: boolean;
}

export interface MediaAsset {
  url: string;
  fileId?: string;
}

export interface Business {
  _id: string;
  ownerId: string;
  name: string;
  slug: string;
  category: string;
  tagline: string;
  description: string;
  phone: string;
  email: string;
  location: {
    address: string;
    city: string;
    state: string;
    pincode: string;
    googleMapsUrl: string;
  };
  socialLinks: {
    whatsapp: string;
    instagram: string;
    facebook: string;
    website: string;
  };
  branding: {
    logo: MediaAsset;
    coverImage: MediaAsset;
    primaryColor: string;
    accentColor: string;
    buttonStyle: 'rounded' | 'pill' | 'sharp';
    themeVariant: 'clean' | 'tinted' | 'minimal';
    hidePlatformBranding: boolean;
  };
  googleBusiness: {
    profileUrl: string;
    reviewUrl: string;
  };
  openingHours: OpeningHour[];
  onboarding: {
    completed: boolean;
    currentStep: number;
  };
  isPublished: boolean;
  isActive: boolean;
  isDemo?: boolean;
  createdAt?: string;
}

export interface PlanLimits {
  maxBusinesses: number;
  maxQrCodes: number;
  analyticsRetentionDays: number;
  advancedCustomization: boolean;
  premiumCustomization: boolean;
  removeBranding: boolean;
  completeFeedbackTools: boolean;
  prioritySupport: boolean;
}

export interface Plan {
  _id: string;
  name: string;
  slug: string;
  description: string;
  priceMonthly: number;
  priceAnnual: number;
  currency: string;
  trialDays: number;
  isPopular: boolean;
  isEnabled: boolean;
  sortOrder: number;
  features: string[];
  limits: PlanLimits;
}

export interface Subscription {
  _id: string;
  businessId: string | Business;
  planId: Plan;
  status: 'active' | 'trialing' | 'past_due' | 'cancelled' | 'expired';
  billingCycle: 'monthly' | 'annual' | 'lifetime';
  amount: number;
  currency: string;
  paymentProvider: 'free' | 'razorpay' | 'test_mode' | 'admin_grant';
  currentPeriodStart: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd?: boolean;
  paymentHistory: Array<{
    _id?: string;
    amount: number;
    currency: string;
    billingCycle: string;
    status: string;
    provider: string;
    orderId: string;
    paymentId: string;
    notes: string;
    paidAt: string;
  }>;
}

export interface QrCodeItem {
  _id: string;
  businessId: string;
  name: string;
  locationLabel: string;
  code: string;
  targetMode: 'hub' | 'feedback';
  style: {
    fgColor: string;
    bgColor: string;
    includeLogo: boolean;
    standTitle: string;
    standSubtitle: string;
  };
  status: 'active' | 'paused';
  scanCount: number;
  uniqueScans?: number;
  lastScannedAt: string | null;
  scanUrl: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface FeedbackItem {
  _id: string;
  businessId: string;
  qrCodeId?: { _id: string; name: string; locationLabel?: string; code?: string } | null;
  rating: number;
  message: string;
  customerName: string;
  customerContact: string;
  source: 'qr' | 'profile' | 'direct';
  status: 'new' | 'reviewed' | 'resolved';
  internalNotes: Array<{
    _id?: string;
    authorName: string;
    text: string;
    createdAt: string;
  }>;
  resolvedAt?: string | null;
  isDemo?: boolean;
  createdAt: string;
}

export interface ServiceItem {
  _id: string;
  businessId?: string;
  name: string;
  category: string;
  description: string;
  price: number;
  priceType: 'fixed' | 'starting' | 'range' | 'free';
  maxPrice?: number | null;
  durationMinutes?: number | null;
  image?: MediaAsset;
  isFeatured: boolean;
  isAvailable?: boolean;
  sortOrder?: number;
}

export const BUSINESS_CATEGORIES = [
  'Salon & Beauty Parlour',
  'Dental & Skin Clinic',
  'Cafe & Restaurant',
  'Gym & Fitness Centre',
  'Coaching Institute',
  'Local Shop & Retail',
  'Service-Based Business',
  'Other',
] as const;

export const INDIAN_STATES = [
  'Maharashtra', 'Karnataka', 'Delhi', 'Gujarat', 'Tamil Nadu', 'Telangana',
  'Uttar Pradesh', 'Rajasthan', 'West Bengal', 'Kerala', 'Madhya Pradesh',
  'Punjab', 'Haryana', 'Bihar', 'Odisha', 'Assam', 'Goa', 'Uttarakhand',
  'Himachal Pradesh', 'Jharkhand', 'Chhattisgarh', 'Chandigarh', 'Puducherry',
];
