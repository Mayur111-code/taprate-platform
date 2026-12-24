const mongoose = require('mongoose');

const replySchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: { type: String, required: true },
    authorRole: { type: String, required: true },
    message: { type: String, required: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const supportTicketSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true, index: true },
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', default: null, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    contactName: { type: String, trim: true, maxlength: 100, default: '' },
    contactEmail: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
    source: { type: String, enum: ['dashboard', 'public_contact'], default: 'dashboard' },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    category: {
      type: String,
      enum: ['Technical', 'Billing & Plans', 'QR Codes', 'Google Review Setup', 'General', 'Sales'],
      default: 'General',
    },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open', index: true },
    message: { type: String, required: true, maxlength: 3000 },
    replies: { type: [replySchema], default: [] },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
