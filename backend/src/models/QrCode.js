const mongoose = require('mongoose');

const qrCodeSchema = new mongoose.Schema(
  {
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 }, // e.g., Reception Desk
    locationLabel: { type: String, trim: true, maxlength: 80, default: '' },
    code: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    targetMode: {
      type: String,
      enum: ['hub', 'feedback'], // hub = quick actions + rating + Google review; feedback = jump straight to rating
      default: 'hub',
    },
    style: {
      fgColor: { type: String, default: '#09090B', match: /^#[0-9A-Fa-f]{6}$/ },
      bgColor: { type: String, default: '#FFFFFF', match: /^#[0-9A-Fa-f]{6}$/ },
      includeLogo: { type: Boolean, default: false },
      standTitle: { type: String, trim: true, maxlength: 80, default: 'Scan to connect & share feedback' },
      standSubtitle: { type: String, trim: true, maxlength: 120, default: 'View services, contact us, or rate your experience' },
    },
    status: { type: String, enum: ['active', 'paused'], default: 'active', index: true },
    scanCount: { type: Number, default: 0, min: 0 },
    lastScannedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

qrCodeSchema.index({ businessId: 1, createdAt: -1 });

module.exports = mongoose.model('QrCode', qrCodeSchema);
