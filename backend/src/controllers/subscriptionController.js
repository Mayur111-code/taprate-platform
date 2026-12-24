const crypto = require('crypto');
const { Plan, Subscription, Notification } = require('../models');
const AppError = require('../utils/AppError');
const razorpay = require('../config/razorpay');
const env = require('../config/env');
const { logAudit } = require('../utils/audit');
const { getActivePlanForBusiness } = require('../utils/planLimits');

async function getMySubscription(req, res, next) {
  try {
    const [plans, ctx] = await Promise.all([
      Plan.find({ isEnabled: true }).sort({ sortOrder: 1, priceMonthly: 1 }),
      getActivePlanForBusiness(req.businessId),
    ]);

    res.json({
      success: true,
      data: {
        subscription: ctx.subscription,
        currentPlan: ctx.plan,
        isExpired: ctx.isExpired,
        plans,
        paymentGateway: {
          provider: 'razorpay',
          configured: razorpay.isConfigured(),
          testModeAllowed: !env.isProd && !razorpay.isConfigured(),
          keyId: razorpay.publicKeyId || null,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createCheckoutOrder(req, res, next) {
  try {
    const { planSlug, billingCycle } = req.body;
    const plan = await Plan.findOne({ slug: planSlug, isEnabled: true });
    if (!plan) {
      throw new AppError('Selected plan not found or unavailable.', 404, 'PLAN_NOT_FOUND');
    }

    const amountInr = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;

    // Free plan downgrade doesn't need payment gateway
    if (amountInr === 0) {
      let sub = await Subscription.findOne({ businessId: req.businessId }).sort({ createdAt: -1 });
      if (!sub) {
        sub = new Subscription({ businessId: req.businessId, planId: plan._id });
      }
      sub.planId = plan._id;
      sub.status = 'active';
      sub.billingCycle = 'lifetime';
      sub.amount = 0;
      sub.paymentProvider = 'free';
      sub.currentPeriodStart = new Date();
      sub.currentPeriodEnd = null;
      sub.cancelAtPeriodEnd = false;
      await sub.save();

      await logAudit({
        actor: req.user,
        action: 'SUBSCRIPTION_CHANGED_FREE',
        targetType: 'Subscription',
        targetId: sub._id,
        businessId: req.businessId,
        metadata: { planSlug: plan.slug },
        req,
      });

      return res.json({
        success: true,
        message: 'Switched to Free plan.',
        data: { freeSwitch: true, subscription: sub },
      });
    }

    const amountPaise = Math.round(amountInr * 100);
    const receipt = `vstr_${String(req.businessId).slice(-6)}_${Date.now()}`;

    if (razorpay.isConfigured()) {
      const rp = razorpay.getClient();
      const order = await rp.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          businessId: String(req.businessId),
          planSlug: plan.slug,
          billingCycle,
        },
      });

      return res.json({
        success: true,
        data: {
          isTestMode: false,
          keyId: razorpay.publicKeyId,
          orderId: order.id,
          amount: amountPaise,
          amountInr,
          currency: 'INR',
          plan: { name: plan.name, slug: plan.slug },
          billingCycle,
        },
      });
    }

    // Never simulate payments in production!
    if (env.isProd) {
      throw new AppError(
        'Payment gateway is temporarily unavailable. Please contact support to upgrade your plan.',
        503,
        'PAYMENT_GATEWAY_NOT_CONFIGURED'
      );
    }

    // Clearly labelled development/test mode order
    const testOrderId = `order_TEST_${crypto.randomBytes(6).toString('hex')}`;
    res.json({
      success: true,
      data: {
        isTestMode: true,
        notice: 'Development Test Mode: Razorpay API keys are not configured. No real money is charged.',
        orderId: testOrderId,
        amount: amountPaise,
        amountInr,
        currency: 'INR',
        plan: { name: plan.name, slug: plan.slug },
        billingCycle,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function verifyCheckoutPayment(req, res, next) {
  try {
    const { planSlug, billingCycle, orderId, paymentId, signature, isTestMode } = req.body;
    const plan = await Plan.findOne({ slug: planSlug, isEnabled: true });
    if (!plan) {
      throw new AppError('Selected plan not found.', 404, 'PLAN_NOT_FOUND');
    }

    const amountInr = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
    let provider = 'razorpay';

    if (isTestMode || orderId.startsWith('order_TEST_')) {
      if (env.isProd || razorpay.isConfigured()) {
        throw new AppError('Test-mode payments are strictly disabled in this environment.', 403, 'TEST_PAYMENT_DISABLED');
      }
      provider = 'test_mode';
    } else {
      const valid = razorpay.verifyPaymentSignature({ orderId, paymentId, signature });
      if (!valid) {
        throw new AppError('Payment signature verification failed.', 400, 'INVALID_PAYMENT_SIGNATURE');
      }
    }

    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setDate(periodEnd.getDate() + (billingCycle === 'annual' ? 365 : 30));

    let sub = await Subscription.findOne({ businessId: req.businessId }).sort({ createdAt: -1 });
    if (!sub) {
      sub = new Subscription({ businessId: req.businessId, planId: plan._id });
    }

    sub.planId = plan._id;
    sub.status = 'active';
    sub.billingCycle = billingCycle;
    sub.amount = amountInr;
    sub.currency = 'INR';
    sub.paymentProvider = provider;
    sub.currentPeriodStart = now;
    sub.currentPeriodEnd = periodEnd;
    sub.cancelAtPeriodEnd = false;
    sub.razorpayOrderId = orderId;
    sub.paymentHistory.unshift({
      amount: amountInr,
      currency: 'INR',
      billingCycle,
      status: 'paid',
      provider,
      orderId,
      paymentId,
      notes: provider === 'test_mode' ? 'DEV TEST MODE — Not a real payment' : 'Verified via Razorpay HMAC',
      paidAt: now,
    });
    await sub.save();

    await Notification.create({
      userId: req.user._id,
      businessId: req.businessId,
      type: 'subscription',
      title: `Upgraded to ${plan.name}${provider === 'test_mode' ? ' (Test Mode)' : ''}`,
      message: `Your ${billingCycle} plan is active until ${periodEnd.toLocaleDateString('en-IN')}.`,
      link: '/dashboard/subscription',
    });

    await logAudit({
      actor: req.user,
      action: provider === 'test_mode' ? 'SUBSCRIPTION_TEST_UPGRADE' : 'SUBSCRIPTION_PAYMENT_VERIFIED',
      targetType: 'Subscription',
      targetId: sub._id,
      businessId: req.businessId,
      metadata: { planSlug: plan.slug, billingCycle, amountInr, orderId, provider },
      req,
    });

    await sub.populate('planId');

    res.json({
      success: true,
      message:
        provider === 'test_mode'
          ? `Test Mode: Activated ${plan.name} plan (no real payment processed).`
          : `Payment verified! Your ${plan.name} plan is now active.`,
      data: { subscription: sub },
    });
  } catch (err) {
    next(err);
  }
}

async function cancelAtPeriodEnd(req, res, next) {
  try {
    const sub = await Subscription.findOne({ businessId: req.businessId }).sort({ createdAt: -1 });
    if (!sub) {
      throw new AppError('No active subscription found.', 404, 'SUBSCRIPTION_NOT_FOUND');
    }
    sub.cancelAtPeriodEnd = true;
    await sub.save();

    await logAudit({
      actor: req.user,
      action: 'SUBSCRIPTION_CANCEL_SCHEDULED',
      targetType: 'Subscription',
      targetId: sub._id,
      businessId: req.businessId,
      req,
    });

    res.json({
      success: true,
      message: 'Your subscription will not renew at the end of the current billing period.',
      data: { subscription: sub },
    });
  } catch (err) {
    next(err);
  }
}

async function razorpayWebhook(req, res, next) {
  try {
    const sig = req.headers['x-razorpay-signature'];
    const raw = req.rawBody || JSON.stringify(req.body);
    if (!razorpay.verifyWebhookSignature(raw, sig)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }
    // Ready for production payment.captured / subscription.charged handling
    const event = req.body?.event;
    console.log(`[RAZORPAY WEBHOOK] Verified event: ${event}`);
    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMySubscription,
  createCheckoutOrder,
  verifyCheckoutPayment,
  cancelAtPeriodEnd,
  razorpayWebhook,
};
