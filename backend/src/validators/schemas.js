const { z } = require('zod');
const Business = require('../models/Business');
const AnalyticsEvent = require('../models/AnalyticsEvent');

const safeUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Please enter a valid http(s) URL.' }
  )
  .optional()
  .or(z.literal(''));

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex code like #4F46E5.');

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password is too long.')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  phone: z.string().trim().max(20).optional().default(''),
  password: passwordRule,
  businessName: z.string().trim().min(2, 'Business name is required.').max(120).optional(),
  category: z.enum(Business.CATEGORIES).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(16, 'Invalid reset token.'),
  password: passwordRule,
});

const verifyEmailSchema = z.object({
  token: z.string().min(16, 'Invalid verification token.'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  preferences: z
    .object({
      emailAlerts: z.boolean().optional(),
      feedbackNotifications: z.boolean().optional(),
      weeklyDigest: z.boolean().optional(),
    })
    .optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: passwordRule,
});

const openingHourSchema = z.object({
  day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
  closed: z.boolean(),
});

const updateBusinessSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens.')
    .optional(),
  category: z.enum(Business.CATEGORIES).optional(),
  tagline: z.string().trim().max(140).optional(),
  description: z.string().trim().max(1000).optional(),
  phone: z.string().trim().max(20).optional(),
  email: z.string().trim().email().max(120).optional().or(z.literal('')),
  location: z
    .object({
      address: z.string().trim().max(300).optional(),
      city: z.string().trim().max(80).optional(),
      state: z.string().trim().max(80).optional(),
      pincode: z.string().trim().max(12).optional(),
      googleMapsUrl: safeUrl,
    })
    .optional(),
  socialLinks: z
    .object({
      whatsapp: z.string().trim().max(30).optional(),
      instagram: safeUrl,
      facebook: safeUrl,
      website: safeUrl,
    })
    .optional(),
  branding: z
    .object({
      logo: z.object({ url: safeUrl, fileId: z.string().max(150).optional() }).optional(),
      coverImage: z.object({ url: safeUrl, fileId: z.string().max(150).optional() }).optional(),
      primaryColor: hexColor.optional(),
      accentColor: hexColor.optional(),
      buttonStyle: z.enum(['rounded', 'pill', 'sharp']).optional(),
      themeVariant: z.enum(['clean', 'tinted', 'minimal']).optional(),
      hidePlatformBranding: z.boolean().optional(),
    })
    .optional(),
  googleBusiness: z
    .object({
      profileUrl: safeUrl,
      reviewUrl: safeUrl,
    })
    .optional(),
  openingHours: z.array(openingHourSchema).length(7).optional(),
  onboarding: z
    .object({
      completed: z.boolean().optional(),
      currentStep: z.number().int().min(1).max(6).optional(),
    })
    .optional(),
  isPublished: z.boolean().optional(),
});

const createQrSchema = z.object({
  name: z.string().trim().min(2, 'QR name is required.').max(80),
  locationLabel: z.string().trim().max(80).optional().default(''),
  targetMode: z.enum(['hub', 'feedback']).optional().default('hub'),
  style: z
    .object({
      fgColor: hexColor.optional(),
      bgColor: hexColor.optional(),
      includeLogo: z.boolean().optional(),
      standTitle: z.string().trim().max(80).optional(),
      standSubtitle: z.string().trim().max(120).optional(),
    })
    .optional(),
});

const updateQrSchema = createQrSchema.partial().extend({
  status: z.enum(['active', 'paused']).optional(),
});

const submitFeedbackSchema = z.object({
  rating: z.number().int().min(1, 'Please choose a rating between 1 and 5.').max(5),
  message: z.string().trim().max(1500).optional().default(''),
  customerName: z.string().trim().max(100).optional().default(''),
  customerContact: z.string().trim().max(120).optional().default(''),
  qrCodeKey: z.string().trim().max(40).optional().default(''),
  source: z.enum(['qr', 'profile', 'direct']).optional().default('qr'),
  sessionId: z.string().max(80).optional().default(''),
});

const updateFeedbackStatusSchema = z.object({
  status: z.enum(['new', 'reviewed', 'resolved']),
});

const addFeedbackNoteSchema = z.object({
  text: z.string().trim().min(1, 'Note text is required.').max(600),
});

const trackEventSchema = z.object({
  slug: z.string().trim().min(1).max(80).optional(),
  qrCodeKey: z.string().trim().max(40).optional(),
  eventType: z.enum(AnalyticsEvent.EVENT_TYPES),
  source: z.enum(['qr', 'profile', 'direct']).optional().default('profile'),
  sessionId: z.string().max(80).optional().default(''),
});

const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name is required.').max(100),
  category: z.string().trim().max(60).optional().default('General'),
  description: z.string().trim().max(400).optional().default(''),
  price: z.number().min(0, 'Price cannot be negative.'),
  priceType: z.enum(['fixed', 'starting', 'range', 'free']).optional().default('fixed'),
  maxPrice: z.number().min(0).nullable().optional(),
  durationMinutes: z.number().int().min(0).max(1440).nullable().optional(),
  image: z.object({ url: safeUrl, fileId: z.string().max(150).optional() }).optional(),
  isFeatured: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

const updateServiceSchema = createServiceSchema.partial();

const createSupportTicketSchema = z.object({
  subject: z.string().trim().min(3, 'Please enter a subject.').max(160),
  category: z.enum(['Technical', 'Billing & Plans', 'QR Codes', 'Google Review Setup', 'General', 'Sales']).optional().default('General'),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  message: z.string().trim().min(10, 'Please share a bit more detail.').max(3000),
});

const publicContactSchema = createSupportTicketSchema.extend({
  contactName: z.string().trim().min(2, 'Your name is required.').max(100),
  contactEmail: z.string().trim().email('Valid email is required.').max(120),
});

const ticketReplySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
});

const createOrderSchema = z.object({
  planSlug: z.string().trim().min(1).max(40),
  billingCycle: z.enum(['monthly', 'annual']),
});

const verifyPaymentSchema = z.object({
  planSlug: z.string().trim().min(1).max(40),
  billingCycle: z.enum(['monthly', 'annual']),
  orderId: z.string().trim().min(1),
  paymentId: z.string().trim().min(1),
  signature: z.string().trim().optional().default(''),
  isTestMode: z.boolean().optional().default(false),
});

const adminUpdateBusinessSchema = z.object({
  isActive: z.boolean().optional(),
  reason: z.string().trim().max(300).optional(),
});

const adminAssignPlanSchema = z.object({
  planSlug: z.string().trim().min(1),
  billingCycle: z.enum(['monthly', 'annual', 'lifetime']).default('monthly'),
  status: z.enum(['active', 'trialing', 'past_due', 'cancelled', 'expired']).default('active'),
  durationDays: z.number().int().min(1).max(3650).optional(),
  reason: z.string().trim().max(300).optional(),
});

const adminPlanSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(2).max(40).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(300).optional().default(''),
  priceMonthly: z.number().min(0),
  priceAnnual: z.number().min(0),
  trialDays: z.number().int().min(0).max(90).optional().default(0),
  isPopular: z.boolean().optional().default(false),
  isEnabled: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
  features: z.array(z.string().trim().min(1).max(160)).default([]),
  limits: z.object({
    maxBusinesses: z.number().int().min(1).default(1),
    maxQrCodes: z.number().int().min(-1).default(1),
    analyticsRetentionDays: z.number().int().min(1).default(7),
    advancedCustomization: z.boolean().default(false),
    premiumCustomization: z.boolean().default(false),
    removeBranding: z.boolean().default(false),
    completeFeedbackTools: z.boolean().default(false),
    prioritySupport: z.boolean().default(false),
  }),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  updateProfileSchema,
  changePasswordSchema,
  updateBusinessSchema,
  createQrSchema,
  updateQrSchema,
  submitFeedbackSchema,
  updateFeedbackStatusSchema,
  addFeedbackNoteSchema,
  trackEventSchema,
  createServiceSchema,
  updateServiceSchema,
  createSupportTicketSchema,
  publicContactSchema,
  ticketReplySchema,
  createOrderSchema,
  verifyPaymentSchema,
  adminUpdateBusinessSchema,
  adminAssignPlanSchema,
  adminPlanSchema,
};
