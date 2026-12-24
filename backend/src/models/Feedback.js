const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    text: { type: String, required: true, maxlength: 600 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const feedbackSchema = new mongoose.Schema(
  {
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    qrCodeId: { type: mongoose.Schema.Types.ObjectId, ref: 'QrCode', default: null, index: true },
    rating: { type: Number, required: true, min: 1, max: 5, index: true },
    message: { type: String, trim: true, maxlength: 1500, default: '' },
    customerName: { type: String, trim: true, maxlength: 100, default: '' },
    customerContact: { type: String, trim: true, maxlength: 120, default: '' }, // optional phone or email
    source: { type: String, enum: ['qr', 'profile', 'direct'], default: 'qr' },
    status: { type: String, enum: ['new', 'reviewed', 'resolved'], default: 'new', index: true },
    internalNotes: { type: [noteSchema], default: [] },
    resolvedAt: { type: Date, default: null },
    sessionHash: { type: String, default: '' },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

feedbackSchema.index({ businessId: 1, createdAt: -1 });
feedbackSchema.index({ businessId: 1, rating: 1, status: 1 });

module.exports = mongoose.model('Feedback', feedbackSchema);
