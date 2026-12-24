const mongoose = require('mongoose');

const EVENT_TYPES = [
  'qr_scan',
  'profile_view',
  'whatsapp_click',
  'phone_click',
  'instagram_click',
  'facebook_click',
  'website_click',
  'maps_click',
  'google_review_click',
  'feedback_submit',
];

const analyticsEventSchema = new mongoose.Schema(
  {
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    qrCodeId: { type: mongoose.Schema.Types.ObjectId, ref: 'QrCode', default: null, index: true },
    eventType: { type: String, enum: EVENT_TYPES, required: true, index: true },
    sessionHash: { type: String, required: true, index: true }, // privacy-conscious daily rotating SHA-256 hash
    deviceType: { type: String, enum: ['mobile', 'tablet', 'desktop'], default: 'mobile' },
    source: { type: String, enum: ['qr', 'profile', 'direct'], default: 'profile' },
    referrerHost: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    isDemo: { type: Boolean, default: false, index: true },
    occurredAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

analyticsEventSchema.index({ businessId: 1, occurredAt: -1 });
analyticsEventSchema.index({ businessId: 1, eventType: 1, occurredAt: -1 });
analyticsEventSchema.index({ businessId: 1, qrCodeId: 1, eventType: 1 });
// Deduplication helper lookup index
analyticsEventSchema.index({ businessId: 1, eventType: 1, sessionHash: 1, occurredAt: -1 });

const AnalyticsEvent = mongoose.model('AnalyticsEvent', analyticsEventSchema);
AnalyticsEvent.EVENT_TYPES = EVENT_TYPES;

module.exports = AnalyticsEvent;
