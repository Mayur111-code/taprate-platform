const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['super_admin', 'business_owner', 'business_staff'],
      default: 'business_owner',
      index: true,
    },
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', default: null, index: true },
    staffPermissions: {
      type: [String],
      default: [], // e.g., ['view_feedback', 'manage_feedback', 'view_analytics', 'manage_qr']
    },
    emailVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: { type: Date, default: null },
    isDemo: { type: Boolean, default: false, index: true },
    preferences: {
      emailAlerts: { type: Boolean, default: true },
      feedbackNotifications: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    role: this.role,
    businessId: this.businessId,
    staffPermissions: this.staffPermissions,
    emailVerified: this.emailVerified,
    isActive: this.isActive,
    lastLoginAt: this.lastLoginAt,
    isDemo: this.isDemo,
    preferences: this.preferences,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
