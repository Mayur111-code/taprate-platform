const bcrypt = require('bcryptjs');
const {
  User,
  Business,
  Plan,
  Subscription,
  QrCode,
  PasswordReset,
  EmailVerification,
  Notification,
} = require('../models');
const AppError = require('../utils/AppError');
const { signAccessToken, generateOpaqueToken, hashOpaqueToken } = require('../utils/tokens');
const { generateUniqueBusinessSlug, generateQrCodeKey } = require('../utils/slug');
const { logAudit } = require('../utils/audit');
const mailer = require('../config/mailer');
const env = require('../config/env');

async function register(req, res, next) {
  try {
    const { name, email, phone, password, businessName, category } = req.body;
    const normalizedEmail = email.toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email: normalizedEmail,
      phone: phone || '',
      passwordHash,
      role: 'business_owner',
      emailVerified: false,
      isActive: true,
    });

    // Create initial business workspace so the owner enters onboarding seamlessly
    const bName = businessName && businessName.trim() ? businessName.trim() : `${name}'s Business`;
    const slug = await generateUniqueBusinessSlug(Business, bName);

    const business = await Business.create({
      ownerId: user._id,
      name: bName,
      slug,
      category: category || 'Service-Based Business',
      email: normalizedEmail,
      phone: phone || '',
      socialLinks: { whatsapp: phone || '', instagram: '', facebook: '', website: '' },
      onboarding: { completed: false, currentStep: 1 },
      isPublished: false,
    });

    user.businessId = business._id;
    await user.save();

    // Assign default Free plan subscription
    let freePlan = await Plan.findOne({ slug: 'free' });
    if (freePlan) {
      await Subscription.create({
        businessId: business._id,
        planId: freePlan._id,
        status: 'active',
        billingCycle: 'lifetime',
        amount: 0,
        currency: 'INR',
        paymentProvider: 'free',
        currentPeriodStart: new Date(),
        currentPeriodEnd: null,
      });
    }

    // Create initial default QR code
    await QrCode.create({
      businessId: business._id,
      name: 'Main Reception',
      locationLabel: 'Front Desk',
      code: generateQrCodeKey(),
      createdBy: user._id,
      style: {
        fgColor: '#09090B',
        bgColor: '#FFFFFF',
        includeLogo: false,
        standTitle: 'Scan to connect & share feedback',
        standSubtitle: `Connect with ${bName} or share your experience`,
      },
    });

    // Welcome notification
    await Notification.create({
      userId: user._id,
      businessId: business._id,
      type: 'system',
      title: `Welcome to ${env.APP_NAME}!`,
      message: 'Complete your 6-step setup to publish your digital business profile and print your first smart QR code.',
      link: '/onboarding',
    });

    // Email verification token (SHA-256 hashed in DB)
    const { raw, hash } = generateOpaqueToken();
    await EmailVerification.create({
      userId: user._id,
      email: user.email,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${raw}`;
    const mailTpl = mailer.buildVerificationEmail({ name: user.name, verifyUrl });
    const mailResult = await mailer.sendMail({ to: user.email, ...mailTpl });

    await logAudit({
      actor: user,
      action: 'USER_REGISTERED',
      targetType: 'User',
      targetId: user._id,
      businessId: business._id,
      req,
    });

    const token = signAccessToken(user);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: {
        token,
        user: user.toSafeJSON(),
        business,
        ...(!env.isProd && !mailResult.sent ? { devVerificationUrl: verifyUrl } : {}),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new AppError('This account has been deactivated. Contact support for help.', 403, 'ACCOUNT_INACTIVE');
    }

    // Separate entry points: Super Admin accounts must authenticate via /admin/login
    if (user.role === 'super_admin') {
      await logAudit({
        actor: user,
        action: 'ADMIN_LOGIN_WRONG_PORTAL',
        targetType: 'User',
        targetId: user._id,
        reason: 'Attempted admin login on standard business portal',
        req,
      });
      throw new AppError(
        'Administrator accounts must sign in through the dedicated Admin Portal at /admin/login.',
        403,
        'USE_ADMIN_LOGIN'
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    let business = null;
    if (user.businessId) {
      business = await Business.findById(user.businessId);
    }

    const token = signAccessToken(user);

    await logAudit({
      actor: user,
      action: 'USER_LOGIN',
      targetType: 'User',
      targetId: user._id,
      businessId: user.businessId,
      req,
    });

    res.json({
      success: true,
      message: 'Logged in successfully.',
      data: {
        token,
        user: user.toSafeJSON(),
        business,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid administrator credentials.', 401, 'INVALID_CREDENTIALS');
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      await logAudit({
        actor: user,
        action: 'ADMIN_LOGIN_FAILED',
        targetType: 'User',
        targetId: user._id,
        reason: 'Invalid password on admin portal',
        req,
      });
      throw new AppError('Invalid administrator credentials.', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new AppError('This administrator account is deactivated.', 403, 'ACCOUNT_INACTIVE');
    }

    // Strict server-side Super Admin role verification
    if (user.role !== 'super_admin') {
      await logAudit({
        actor: user,
        action: 'ADMIN_LOGIN_DENIED',
        targetType: 'User',
        targetId: user._id,
        businessId: user.businessId,
        reason: 'Non-admin user attempted Super Admin portal login',
        req,
      });
      throw new AppError(
        'Access denied. This portal is strictly restricted to platform Super Administrators.',
        403,
        'ADMIN_ACCESS_REQUIRED'
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAccessToken(user);

    await logAudit({
      actor: user,
      action: 'ADMIN_LOGIN_SUCCESS',
      targetType: 'User',
      targetId: user._id,
      reason: 'Super Admin portal sign-in',
      req,
    });

    res.json({
      success: true,
      message: 'Administrator authenticated.',
      data: {
        token,
        user: user.toSafeJSON(),
        business: null,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    // Bump tokenVersion so existing JWT is immediately invalidated
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    let business = null;
    if (req.user.businessId) {
      business = await Business.findById(req.user.businessId);
    } else if (req.user.role === 'business_owner') {
      business = await Business.findOne({ ownerId: req.user._id });
    }

    res.json({
      success: true,
      data: {
        user: req.user.toSafeJSON(),
        business,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.phone !== undefined) updates.phone = req.body.phone;
    if (req.body.preferences) {
      for (const [k, v] of Object.entries(req.body.preferences)) {
        if (typeof v === 'boolean') updates[`preferences.${k}`] = v;
      }
    }

    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true });
    res.json({
      success: true,
      message: 'Profile updated.',
      data: { user: user.toSafeJSON() },
    });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');
    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) {
      throw new AppError('Current password is incorrect.', 400, 'INVALID_PASSWORD');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    const token = signAccessToken(user);

    await logAudit({
      actor: user,
      action: 'PASSWORD_CHANGED',
      targetType: 'User',
      targetId: user._id,
      businessId: user.businessId,
      req,
    });

    res.json({
      success: true,
      message: 'Password updated successfully.',
      data: { token },
    });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const email = req.body.email.toLowerCase();
    const user = await User.findOne({ email });

    let devResetUrl = null;
    if (user && user.isActive) {
      const { raw, hash } = generateOpaqueToken();
      await PasswordReset.create({
        userId: user._id,
        tokenHash: hash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${raw}`;
      const tpl = mailer.buildResetPasswordEmail({ name: user.name, resetUrl });
      const mailResult = await mailer.sendMail({ to: user.email, ...tpl });
      if (!env.isProd && !mailResult.sent) {
        devResetUrl = resetUrl;
      }
    }

    // Always return same generic message to prevent email enumeration
    res.json({
      success: true,
      message: 'If an account matches that email address, we have sent a password reset link.',
      ...(devResetUrl ? { data: { devResetUrl } } : {}),
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    const tokenHash = hashOpaqueToken(token);

    const record = await PasswordReset.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });
    if (!record) {
      throw new AppError('This password reset link is invalid or has expired.', 400, 'INVALID_RESET_TOKEN');
    }

    const user = await User.findById(record.userId);
    if (!user) {
      throw new AppError('Account no longer exists.', 404, 'USER_NOT_FOUND');
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    record.usedAt = new Date();
    await record.save();

    await logAudit({
      actor: user,
      action: 'PASSWORD_RESET',
      targetType: 'User',
      targetId: user._id,
      businessId: user.businessId,
      req,
    });

    res.json({
      success: true,
      message: 'Your password has been reset. You can now sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const tokenHash = hashOpaqueToken(req.body.token);
    const record = await EmailVerification.findOne({
      tokenHash,
      verifiedAt: null,
      expiresAt: { $gt: new Date() },
    });
    if (!record) {
      throw new AppError('Verification link is invalid or has expired.', 400, 'INVALID_VERIFY_TOKEN');
    }

    const user = await User.findById(record.userId);
    if (!user) {
      throw new AppError('Account not found.', 404, 'USER_NOT_FOUND');
    }

    user.emailVerified = true;
    await user.save();

    record.verifiedAt = new Date();
    await record.save();

    res.json({
      success: true,
      message: 'Email address verified successfully.',
      data: { user: user.toSafeJSON() },
    });
  } catch (err) {
    next(err);
  }
}

async function resendVerification(req, res, next) {
  try {
    if (req.user.emailVerified) {
      return res.json({ success: true, message: 'Email is already verified.' });
    }
    const { raw, hash } = generateOpaqueToken();
    await EmailVerification.create({
      userId: req.user._id,
      email: req.user.email,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${raw}`;
    const tpl = mailer.buildVerificationEmail({ name: req.user.name, verifyUrl });
    const mailResult = await mailer.sendMail({ to: req.user.email, ...tpl });

    res.json({
      success: true,
      message: 'Verification email sent.',
      ...(!env.isProd && !mailResult.sent ? { data: { devVerificationUrl: verifyUrl } } : {}),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  adminLogin,
  logout,
  me,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
};
