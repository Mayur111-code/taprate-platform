const mongoose = require('mongoose');

const openingHourSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    open: { type: String, default: '09:30' },
    close: { type: String, default: '20:00' },
    closed: { type: Boolean, default: false },
  },
  { _id: false }
);

const mediaSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    fileId: { type: String, default: '' }, // ImageKit fileId
  },
  { _id: false }
);

const BUSINESS_CATEGORIES = [
  'Salon & Beauty Parlour',
  'Dental & Skin Clinic',
  'Cafe & Restaurant',
  'Gym & Fitness Centre',
  'Coaching Institute',
  'Local Shop & Retail',
  'Service-Based Business',
  'Other',
];

const DEFAULT_HOURS = [
  { day: 'Monday', open: '09:30', close: '20:00', closed: false },
  { day: 'Tuesday', open: '09:30', close: '20:00', closed: false },
  { day: 'Wednesday', open: '09:30', close: '20:00', closed: false },
  { day: 'Thursday', open: '09:30', close: '20:00', closed: false },
  { day: 'Friday', open: '09:30', close: '20:00', closed: false },
  { day: 'Saturday', open: '10:00', close: '20:00', closed: false },
  { day: 'Sunday', open: '10:00', close: '18:00', closed: true },
];

const businessSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    category: { type: String, enum: BUSINESS_CATEGORIES, required: true, index: true },
    tagline: { type: String, trim: true, maxlength: 140, default: '' },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },

    location: {
      address: { type: String, trim: true, maxlength: 300, default: '' },
      city: { type: String, trim: true, maxlength: 80, default: '' },
      state: { type: String, trim: true, maxlength: 80, default: '' },
      pincode: { type: String, trim: true, maxlength: 12, default: '' },
      googleMapsUrl: { type: String, trim: true, maxlength: 500, default: '' },
    },

    socialLinks: {
      whatsapp: { type: String, trim: true, maxlength: 30, default: '' },
      instagram: { type: String, trim: true, maxlength: 300, default: '' },
      facebook: { type: String, trim: true, maxlength: 300, default: '' },
      website: { type: String, trim: true, maxlength: 300, default: '' },
    },

    branding: {
      logo: { type: mediaSchema, default: () => ({ url: '', fileId: '' }) },
      coverImage: { type: mediaSchema, default: () => ({ url: '', fileId: '' }) },
      primaryColor: { type: String, default: '#4F46E5', match: /^#[0-9A-Fa-f]{6}$/ },
      accentColor: { type: String, default: '#18181B', match: /^#[0-9A-Fa-f]{6}$/ },
      buttonStyle: { type: String, enum: ['rounded', 'pill', 'sharp'], default: 'rounded' },
      themeVariant: { type: String, enum: ['clean', 'tinted', 'minimal'], default: 'clean' },
      hidePlatformBranding: { type: Boolean, default: false },
    },

    googleBusiness: {
      profileUrl: { type: String, trim: true, maxlength: 500, default: '' },
      reviewUrl: { type: String, trim: true, maxlength: 500, default: '' },
    },

    openingHours: {
      type: [openingHourSchema],
      default: () => DEFAULT_HOURS,
    },

    onboarding: {
      completed: { type: Boolean, default: false },
      currentStep: { type: Number, default: 1, min: 1, max: 6 },
    },

    isPublished: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    isDemo: { type: Boolean, default: false, index: true },
    deactivationReason: { type: String, default: '' },
  },
  { timestamps: true }
);

businessSchema.index({ name: 'text', description: 'text', 'location.city': 'text' });

const Business = mongoose.model('Business', businessSchema);
Business.CATEGORIES = BUSINESS_CATEGORIES;
Business.DEFAULT_HOURS = DEFAULT_HOURS;

module.exports = Business;
