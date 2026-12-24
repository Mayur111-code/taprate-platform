const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    priceMonthly: { type: Number, required: true, min: 0 }, // INR
    priceAnnual: { type: Number, required: true, min: 0 },  // INR
    currency: { type: String, default: 'INR' },
    trialDays: { type: Number, default: 0, min: 0 },
    isPopular: { type: Boolean, default: false },
    isEnabled: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    features: { type: [String], default: [] },
    limits: {
      maxBusinesses: { type: Number, default: 1 },
      maxQrCodes: { type: Number, default: 1 }, // -1 = unlimited (subject to fair use)
      analyticsRetentionDays: { type: Number, default: 7 },
      advancedCustomization: { type: Boolean, default: false },
      premiumCustomization: { type: Boolean, default: false },
      removeBranding: { type: Boolean, default: false },
      completeFeedbackTools: { type: Boolean, default: false },
      prioritySupport: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Plan', planSchema);
