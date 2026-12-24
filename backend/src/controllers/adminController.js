const {
  User,
  Business,
  Subscription,
  Plan,
  QrCode,
  Feedback,
  AnalyticsEvent,
  SupportTicket,
  AuditLog,
} = require('../models');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { logAudit } = require('../utils/audit');
const imagekit = require('../config/imagekit');
const razorpay = require('../config/razorpay');
const mailer = require('../config/mailer');
const { getDBInfo } = require('../config/db');
const env = require('../config/env');

async function getOverview(req, res, next) {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
    const nextThirtyDays = new Date(Date.now() + 30 * 86400000);

    const [
      totalBusinesses,
      activeBusinesses,
      totalUsers,
      newRegistrations,
      subscriptions,
      totalScans,
      totalFeedback,
      openTickets,
      categoryAgg,
      recentBusinesses,
      expiringSoon,
    ] = await Promise.all([
      Business.countDocuments(),
      Business.countDocuments({ isActive: true }),
      User.countDocuments({ role: { $ne: 'super_admin' } }),
      Business.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Subscription.find().populate('planId', 'name slug priceMonthly priceAnnual'),
      AnalyticsEvent.countDocuments({ eventType: 'qr_scan' }),
      Feedback.countDocuments(),
      SupportTicket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      Business.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Business.find().sort({ createdAt: -1 }).limit(6).select('name slug category location.city isActive isPublished isDemo createdAt'),
      Subscription.find({
        status: 'active',
        currentPeriodEnd: { $gte: new Date(), $lte: nextThirtyDays },
      })
        .populate('businessId', 'name slug')
        .populate('planId', 'name slug')
        .sort({ currentPeriodEnd: 1 })
        .limit(6),
    ]);

    let paidSubscriptions = 0;
    let freeSubscriptions = 0;
    let mrr = 0;
    const planBreakdownMap = new Map();

    for (const sub of subscriptions) {
      const slug = sub.planId?.slug || 'free';
      const name = sub.planId?.name || 'Free';
      planBreakdownMap.set(name, (planBreakdownMap.get(name) || 0) + 1);

      const isPaid = slug !== 'free' && ['active', 'trialing'].includes(sub.status);
      if (isPaid) {
        paidSubscriptions += 1;
        if (sub.billingCycle === 'annual') {
          mrr += Math.round((sub.amount || sub.planId?.priceAnnual || 0) / 12);
        } else if (sub.billingCycle === 'monthly') {
          mrr += sub.amount || sub.planId?.priceMonthly || 0;
        }
      } else {
        freeSubscriptions += 1;
      }
    }

    res.json({
      success: true,
      data: {
        kpis: {
          totalBusinesses,
          activeBusinesses,
          totalUsers,
          newRegistrations,
          paidSubscriptions,
          freeSubscriptions,
          mrr,
          expiringSoonCount: expiringSoon.length,
          totalScans,
          totalFeedback,
          openTickets,
        },
        categoryDistribution: categoryAgg.map((c) => ({ category: c._id, count: c.count })),
        planBreakdown: Array.from(planBreakdownMap.entries()).map(([name, count]) => ({ name, count })),
        recentBusinesses,
        expiringSoon,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listBusinesses(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.status === 'active') filter.isActive = true;
    if (req.query.status === 'inactive') filter.isActive = false;
    if (req.query.isDemo === 'true') filter.isDemo = true;
    if (req.query.isDemo === 'false') filter.isDemo = false;
    if (req.query.search) {
      const s = String(req.query.search).trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: s, $options: 'i' } },
        { slug: { $regex: s, $options: 'i' } },
        { 'location.city': { $regex: s, $options: 'i' } },
      ];
    }

    const [businesses, total] = await Promise.all([
      Business.find(filter)
        .populate('ownerId', 'name email phone isActive')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Business.countDocuments(filter),
    ]);

    const ids = businesses.map((b) => b._id);
    const [subs, qrCounts, fbCounts] = await Promise.all([
      Subscription.find({ businessId: { $in: ids } }).populate('planId', 'name slug'),
      QrCode.aggregate([
        { $match: { businessId: { $in: ids } } },
        { $group: { _id: '$businessId', count: { $sum: 1 }, scans: { $sum: '$scanCount' } } },
      ]),
      Feedback.aggregate([
        { $match: { businessId: { $in: ids } } },
        { $group: { _id: '$businessId', count: { $sum: 1 }, avg: { $avg: '$rating' } } },
      ]),
    ]);

    const subMap = new Map(subs.map((s) => [String(s.businessId), s]));
    const qrMap = new Map(qrCounts.map((q) => [String(q._id), q]));
    const fbMap = new Map(fbCounts.map((f) => [String(f._id), f]));

    const items = businesses.map((b) => {
      const s = subMap.get(String(b._id));
      const q = qrMap.get(String(b._id));
      const f = fbMap.get(String(b._id));
      return {
        ...b.toObject(),
        subscription: s
          ? {
              id: s._id,
              planName: s.planId?.name || 'Free',
              planSlug: s.planId?.slug || 'free',
              status: s.status,
              billingCycle: s.billingCycle,
              currentPeriodEnd: s.currentPeriodEnd,
              paymentProvider: s.paymentProvider,
            }
          : null,
        metrics: {
          qrCount: q?.count || 0,
          totalScans: q?.scans || 0,
          feedbackCount: f?.count || 0,
          avgRating: f?.avg ? Number(f.avg.toFixed(1)) : 0,
        },
      };
    });

    res.json({ success: true, data: { items, meta: buildMeta({ page, limit, total }) } });
  } catch (err) {
    next(err);
  }
}

async function getBusinessDetail(req, res, next) {
  try {
    const business = await Business.findById(req.params.id).populate('ownerId', 'name email phone isActive lastLoginAt');
    if (!business) {
      throw new AppError('Business not found.', 404, 'BUSINESS_NOT_FOUND');
    }

    const [subscription, qrCodes, feedbackCount, avgRatingAgg, recentAudit] = await Promise.all([
      Subscription.findOne({ businessId: business._id }).populate('planId'),
      QrCode.find({ businessId: business._id }).select('name code status scanCount lastScannedAt'),
      Feedback.countDocuments({ businessId: business._id }),
      Feedback.aggregate([
        { $match: { businessId: business._id } },
        { $group: { _id: null, avg: { $avg: '$rating' } } },
      ]),
      AuditLog.find({ businessId: business._id }).sort({ createdAt: -1 }).limit(10),
    ]);

    // IMPORTANT: Super Admin views are strictly audited; private customer feedback contact info is NEVER exposed here.
    await logAudit({
      actor: req.user,
      action: 'ADMIN_VIEW_BUSINESS',
      targetType: 'Business',
      targetId: business._id,
      businessId: business._id,
      reason: req.query.reason || 'Administrative review',
      req,
    });

    res.json({
      success: true,
      data: {
        business,
        subscription,
        qrCodes,
        metrics: {
          feedbackCount,
          avgRating: avgRatingAgg[0]?.avg ? Number(avgRatingAgg[0].avg.toFixed(1)) : 0,
        },
        recentAudit,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateBusinessStatus(req, res, next) {
  try {
    const business = await Business.findById(req.params.id);
    if (!business) throw new AppError('Business not found.', 404, 'BUSINESS_NOT_FOUND');

    if (req.body.isActive !== undefined) {
      business.isActive = req.body.isActive;
      business.deactivationReason = req.body.isActive ? '' : req.body.reason || 'Deactivated by Super Admin';
    }
    await business.save();

    await logAudit({
      actor: req.user,
      action: business.isActive ? 'ADMIN_ACTIVATE_BUSINESS' : 'ADMIN_DEACTIVATE_BUSINESS',
      targetType: 'Business',
      targetId: business._id,
      businessId: business._id,
      reason: req.body.reason || '',
      req,
    });

    res.json({ success: true, message: `Business ${business.isActive ? 'activated' : 'deactivated'}.`, data: { business } });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.search) {
      const s = String(req.query.search).trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: s, $options: 'i' } },
        { email: { $regex: s, $options: 'i' } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .populate('businessId', 'name slug category')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items: users.map((u) => ({ ...u.toSafeJSON(), business: u.businessId })),
        meta: buildMeta({ page, limit, total }),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function toggleUserStatus(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    if (user.role === 'super_admin') {
      throw new AppError('Super Admin accounts cannot be deactivated here.', 400, 'CANNOT_MODIFY_ADMIN');
    }
    user.isActive = Boolean(req.body.isActive);
    if (!user.isActive) user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await logAudit({
      actor: req.user,
      action: user.isActive ? 'ADMIN_ACTIVATE_USER' : 'ADMIN_DEACTIVATE_USER',
      targetType: 'User',
      targetId: user._id,
      businessId: user.businessId,
      req,
    });

    res.json({ success: true, message: 'User status updated.', data: { user: user.toSafeJSON() } });
  } catch (err) {
    next(err);
  }
}

async function listSubscriptions(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const [items, total] = await Promise.all([
      Subscription.find(filter)
        .populate('businessId', 'name slug category isDemo')
        .populate('planId', 'name slug priceMonthly priceAnnual')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Subscription.countDocuments(filter),
    ]);

    res.json({ success: true, data: { items, meta: buildMeta({ page, limit, total }) } });
  } catch (err) {
    next(err);
  }
}

async function assignPlanToBusiness(req, res, next) {
  try {
    const { planSlug, billingCycle, status, durationDays, reason } = req.body;
    const business = await Business.findById(req.params.businessId);
    if (!business) throw new AppError('Business not found.', 404, 'BUSINESS_NOT_FOUND');

    const plan = await Plan.findOne({ slug: planSlug });
    if (!plan) throw new AppError('Plan not found.', 404, 'PLAN_NOT_FOUND');

    const now = new Date();
    const days = durationDays || (billingCycle === 'annual' ? 365 : 30);
    const periodEnd = billingCycle === 'lifetime' || plan.slug === 'free' ? null : new Date(now.getTime() + days * 86400000);

    let sub = await Subscription.findOne({ businessId: business._id }).sort({ createdAt: -1 });
    if (!sub) sub = new Subscription({ businessId: business._id, planId: plan._id });

    sub.planId = plan._id;
    sub.status = status;
    sub.billingCycle = billingCycle;
    sub.amount = billingCycle === 'annual' ? plan.priceAnnual : billingCycle === 'monthly' ? plan.priceMonthly : 0;
    sub.paymentProvider = plan.slug === 'free' ? 'free' : 'admin_grant';
    sub.currentPeriodStart = now;
    sub.currentPeriodEnd = periodEnd;
    if (status === 'trialing') {
      sub.trialEndsAt = new Date(now.getTime() + (durationDays || plan.trialDays || 14) * 86400000);
    }
    sub.paymentHistory.unshift({
      amount: sub.amount,
      currency: 'INR',
      billingCycle,
      status: 'paid',
      provider: 'admin_grant',
      notes: reason || `Assigned by Super Admin (${req.user.email})`,
      paidAt: now,
    });
    await sub.save();

    await logAudit({
      actor: req.user,
      action: 'ADMIN_ASSIGN_PLAN',
      targetType: 'Subscription',
      targetId: sub._id,
      businessId: business._id,
      reason: reason || '',
      metadata: { planSlug, billingCycle, status, durationDays },
      req,
    });

    await sub.populate('planId');
    res.json({ success: true, message: 'Subscription updated.', data: { subscription: sub } });
  } catch (err) {
    next(err);
  }
}

async function listPlans(req, res, next) {
  try {
    const plans = await Plan.find().sort({ sortOrder: 1, priceMonthly: 1 });
    res.json({ success: true, data: { plans } });
  } catch (err) {
    next(err);
  }
}

async function createPlan(req, res, next) {
  try {
    const plan = await Plan.create(req.body);
    await logAudit({ actor: req.user, action: 'ADMIN_CREATE_PLAN', targetType: 'Plan', targetId: plan._id, req });
    res.status(201).json({ success: true, message: 'Plan created.', data: { plan } });
  } catch (err) {
    next(err);
  }
}

async function updatePlan(req, res, next) {
  try {
    const plan = await Plan.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
    if (!plan) throw new AppError('Plan not found.', 404, 'PLAN_NOT_FOUND');
    await logAudit({ actor: req.user, action: 'ADMIN_UPDATE_PLAN', targetType: 'Plan', targetId: plan._id, req });
    res.json({ success: true, message: 'Plan updated.', data: { plan } });
  } catch (err) {
    next(err);
  }
}

async function getRevenue(req, res, next) {
  try {
    const subs = await Subscription.find()
      .populate('businessId', 'name slug isDemo')
      .populate('planId', 'name slug priceMonthly priceAnnual');

    let mrr = 0;
    let totalCollected = 0;
    let testModeCollected = 0;
    const recentPayments = [];

    for (const s of subs) {
      if (s.planId?.slug !== 'free' && ['active', 'trialing'].includes(s.status)) {
        mrr += s.billingCycle === 'annual' ? Math.round((s.amount || 0) / 12) : s.amount || 0;
      }
      for (const p of s.paymentHistory || []) {
        if (p.status === 'paid') {
          if (p.provider === 'test_mode') testModeCollected += p.amount;
          else if (p.provider === 'razorpay') totalCollected += p.amount;
        }
        recentPayments.push({
          businessName: s.businessId?.name || 'Unknown',
          planName: s.planId?.name || 'Plan',
          amount: p.amount,
          currency: p.currency,
          billingCycle: p.billingCycle,
          status: p.status,
          provider: p.provider,
          orderId: p.orderId,
          paidAt: p.paidAt || p.createdAt,
        });
      }
    }

    recentPayments.sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt));

    res.json({
      success: true,
      data: {
        summary: {
          mrr,
          arr: mrr * 12,
          totalCollectedRazorpay: totalCollected,
          testModeCollected,
          activePaidCount: subs.filter((s) => s.planId?.slug !== 'free' && s.status === 'active').length,
        },
        recentPayments: recentPayments.slice(0, 30),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getPlatformAnalytics(req, res, next) {
  try {
    const start = new Date();
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);

    const [dailyEvents, topBusinesses, deviceAgg] = await Promise.all([
      AnalyticsEvent.aggregate([
        { $match: { occurredAt: { $gte: start } } },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$occurredAt' } },
              type: '$eventType',
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.date': 1 } },
      ]),
      AnalyticsEvent.aggregate([
        { $match: { occurredAt: { $gte: start }, eventType: 'qr_scan' } },
        { $group: { _id: '$businessId', scans: { $sum: 1 } } },
        { $sort: { scans: -1 } },
        { $limit: 8 },
        {
          $lookup: {
            from: 'businesses',
            localField: '_id',
            foreignField: '_id',
            as: 'business',
          },
        },
        { $unwind: '$business' },
        {
          $project: {
            businessName: '$business.name',
            slug: '$business.slug',
            category: '$business.category',
            scans: 1,
          },
        },
      ]),
      AnalyticsEvent.aggregate([
        { $match: { occurredAt: { $gte: start } } },
        { $group: { _id: '$deviceType', count: { $sum: 1 } } },
      ]),
    ]);

    const dayMap = new Map();
    for (let i = 0; i < 30; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      dayMap.set(key, {
        date: key,
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        qrScans: 0,
        profileViews: 0,
        feedback: 0,
      });
    }
    for (const row of dailyEvents) {
      const e = dayMap.get(row._id.date);
      if (!e) continue;
      if (row._id.type === 'qr_scan') e.qrScans = row.count;
      else if (row._id.type === 'profile_view') e.profileViews = row.count;
      else if (row._id.type === 'feedback_submit') e.feedback = row.count;
    }

    res.json({
      success: true,
      data: {
        dailyTrend: Array.from(dayMap.values()),
        topBusinesses,
        devices: deviceAgg.map((d) => ({ device: d._id, count: d.count })),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listSupportTickets(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const tickets = await SupportTicket.find(filter)
      .populate('businessId', 'name slug')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: { tickets } });
  } catch (err) {
    next(err);
  }
}

async function replySupportTicket(req, res, next) {
  try {
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) throw new AppError('Ticket not found.', 404, 'TICKET_NOT_FOUND');

    ticket.replies.push({
      authorId: req.user._id,
      authorName: req.user.name,
      authorRole: 'super_admin',
      message: req.body.message,
    });
    if (req.body.status) ticket.status = req.body.status;
    else if (ticket.status === 'open') ticket.status = 'in_progress';
    await ticket.save();

    await logAudit({
      actor: req.user,
      action: 'ADMIN_REPLY_TICKET',
      targetType: 'SupportTicket',
      targetId: ticket._id,
      businessId: ticket.businessId,
      req,
    });

    res.json({ success: true, message: 'Reply sent.', data: { ticket } });
  } catch (err) {
    next(err);
  }
}

async function getPlatformSettings(req, res, next) {
  try {
    const recentLogs = await AuditLog.find()
      .populate('actorId', 'name email role')
      .populate('businessId', 'name slug')
      .sort({ createdAt: -1 })
      .limit(40);

    res.json({
      success: true,
      data: {
        environment: env.NODE_ENV,
        appName: env.APP_NAME,
        frontendUrl: env.FRONTEND_URL,
        integrations: {
          database: getDBInfo(),
          imagekitConfigured: imagekit.isConfigured(),
          razorpayConfigured: razorpay.isConfigured(),
          smtpConfigured: mailer.isConfigured(),
        },
        auditLogs: recentLogs,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getOverview,
  listBusinesses,
  getBusinessDetail,
  updateBusinessStatus,
  listUsers,
  toggleUserStatus,
  listSubscriptions,
  assignPlanToBusiness,
  listPlans,
  createPlan,
  updatePlan,
  getRevenue,
  getPlatformAnalytics,
  listSupportTickets,
  replySupportTicket,
  getPlatformSettings,
};
