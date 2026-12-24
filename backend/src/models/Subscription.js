const mongoose = require('mongoose');

const paymentRecordSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    billingCycle: { type: String, enum: ['monthly', 'annual', 'lifetime'], required: true },
    status: { type: String, enum: ['created', 'paid', 'failed', 'refunded'], required: true },
    provider: { type: String, enum: ['razorpay', 'test_mode', 'admin_grant', 'free'], required: true },
    orderId: { type: String, default: '' },
    paymentId: { type: String, default: '' },
    notes: { type: String, default: '' },
    paidAt: { type: Date, default: null },
  },
  { _id: true, timestamps: true }
);

const subscriptionSchema = new mongoose.Schema(
  {
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true, index: true },
    status: {
      type: String,
      enum: ['active', 'trialing', 'past_due', 'cancelled', 'expired'],
      default: 'active',
      index: true,
    },
    billingCycle: {
      type: String,
      enum: ['monthly', 'annual', 'lifetime'],
      default: 'monthly',
    },
    amount: { type: Number, default: 0 }, // INR for current cycle
    currency: { type: String, default: 'INR' },
    paymentProvider: {
      type: String,
      enum: ['free', 'razorpay', 'test_mode', 'admin_grant'],
      default: 'free',
    },
    currentPeriodStart: { type: Date, default: Date.now },
    currentPeriodEnd: { type: Date, default: null, index: true },
    trialEndsAt: { type: Date, default: null },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    razorpayOrderId: { type: String, default: '' },
    razorpaySubscriptionId: { type: String, default: '' },
    paymentHistory: { type: [paymentRecordSchema], default: [] },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

subscriptionSchema.index({ businessId: 1, status: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
