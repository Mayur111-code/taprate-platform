const Subscription = require('../models/Subscription');
const Plan = require('../models/Plan');
const QrCode = require('../models/QrCode');
const AppError = require('./AppError');

const FAIR_USE_UNLIMITED_QR = 100;

async function getActivePlanForBusiness(businessId) {
  let sub = await Subscription.findOne({ businessId }).populate('planId').sort({ createdAt: -1 });
  let plan = sub?.planId || null;

  // Fallback to free plan if subscription missing or expired (graceful downgrade)
  if (!plan || (sub && ['expired', 'cancelled'].includes(sub.status))) {
    plan = await Plan.findOne({ slug: 'free' });
  }

  // If past currentPeriodEnd on paid plan, treat limits as free plan
  if (sub && sub.currentPeriodEnd && new Date(sub.currentPeriodEnd) < new Date() && sub.billingCycle !== 'lifetime' && plan?.slug !== 'free') {
    const freePlan = await Plan.findOne({ slug: 'free' });
    if (freePlan) {
      return {
        subscription: sub,
        plan: freePlan,
        isExpired: true,
        effectiveSlug: 'free',
        limits: freePlan.limits,
      };
    }
  }

  if (!plan) {
    // Safety default if DB not seeded yet
    return {
      subscription: sub,
      plan: null,
      isExpired: false,
      effectiveSlug: 'free',
      limits: {
        maxQrCodes: 1,
        maxBusinesses: 1,
        analyticsRetentionDays: 7,
        advancedCustomization: false,
        premiumCustomization: false,
        removeBranding: false,
        prioritySupport: false,
        completeFeedbackTools: false,
      },
    };
  }

  return {
    subscription: sub,
    plan,
    isExpired: false,
    effectiveSlug: plan.slug,
    limits: plan.limits,
  };
}

async function assertCanCreateQr(businessId) {
  const ctx = await getActivePlanForBusiness(businessId);
  const currentCount = await QrCode.countDocuments({ businessId });
  const maxAllowed = ctx.limits.maxQrCodes === -1 ? FAIR_USE_UNLIMITED_QR : ctx.limits.maxQrCodes;
  if (currentCount >= maxAllowed) {
    const msg =
      ctx.limits.maxQrCodes === -1
        ? `Fair-use limit of ${FAIR_USE_UNLIMITED_QR} QR codes reached. Contact support for enterprise capacity.`
        : `Your ${ctx.plan?.name || 'Free'} plan allows up to ${maxAllowed} QR code${maxAllowed === 1 ? '' : 's'}. Upgrade your plan to create more QR codes.`;
    throw new AppError(msg, 403, 'PLAN_LIMIT_REACHED', {
      limitType: 'maxQrCodes',
      currentCount,
      maxAllowed,
      currentPlan: ctx.effectiveSlug,
    });
  }
  return ctx;
}

module.exports = { getActivePlanForBusiness, assertCanCreateQr, FAIR_USE_UNLIMITED_QR };
