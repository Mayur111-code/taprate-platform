const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, trim: true, maxlength: 60, default: 'General' },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    price: { type: Number, required: true, min: 0 }, // INR
    priceType: { type: String, enum: ['fixed', 'starting', 'range', 'free'], default: 'fixed' },
    maxPrice: { type: Number, default: null },
    durationMinutes: { type: Number, default: null, min: 0 },
    image: {
      url: { type: String, default: '' },
      fileId: { type: String, default: '' }, // ImageKit fileId
    },
    isFeatured: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

serviceSchema.index({ businessId: 1, sortOrder: 1, createdAt: -1 });

module.exports = mongoose.model('Service', serviceSchema);
