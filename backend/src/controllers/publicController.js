const { Business, Service, QrCode, Feedback, AnalyticsEvent, Plan, Notification } = require('../models');
const AppError = require('../utils/AppError');
const { hashVisitorFingerprint, detectDeviceType } = require('../utils/hash');
const { getActivePlanForBusiness } = require('../utils/planLimits');

async function recordDeduplicatedEvent({ req, businessId, qrCodeId = null, eventType, source = 'profile', sessionId = '', dedupeWindowMs = 5 * 60 * 1000, isDemo = false, metadata = {} }) {
  const sessionHash = hashVisitorFingerprint(req, sessionId);
  const cutoff = new Date(Date.now() - dedupeWindowMs);

  const duplicate = await AnalyticsEvent.exists({
    businessId,
    eventType,
    sessionHash,
    ...(qrCodeId ? { qrCodeId } : {}),
    occurredAt: { $gte: cutoff },
  });

  if (duplicate) {
    return { recorded: false, duplicate: true, sessionHash };
  }

  let referrerHost = '';
  if (req.headers.referer) {
    try {
      referrerHost = new URL(req.headers.referer).hostname;
    } catch {
      referrerHost = '';
    }
  }

  await AnalyticsEvent.create({
    businessId,
    qrCodeId,
    eventType,
    sessionHash,
    deviceType: detectDeviceType(req.headers['user-agent']),
    source,
    referrerHost,
    metadata,
    isDemo,
    occurredAt: new Date(),
  });

  return { recorded: true, duplicate: false, sessionHash };
}

function serializePublicBusiness(business, planLimits) {
  return {
    name: business.name,
    slug: business.slug,
    category: business.category,
    tagline: business.tagline,
    description: business.description,
    phone: business.phone,
    email: business.email,
    location: business.location,
    socialLinks: business.socialLinks,
    branding: {
      logo: { url: business.branding?.logo?.url || '' },
      coverImage: { url: business.branding?.coverImage?.url || '' },
      primaryColor: business.branding?.primaryColor || '#4F46E5',
      accentColor: business.branding?.accentColor || '#18181B',
      buttonStyle: business.branding?.buttonStyle || 'rounded',
      themeVariant: business.branding?.themeVariant || 'clean',
      hidePlatformBranding: Boolean(business.branding?.hidePlatformBranding && planLimits?.removeBranding),
    },
    googleBusiness: business.googleBusiness,
    openingHours: business.openingHours,
    isDemo: business.isDemo,
  };
}

async function getPublicProfile(req, res, next) {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const business = await Business.findOne({ slug, isActive: true, isPublished: true });
    if (!business) {
      throw new AppError('Business profile not found.', 404, 'PROFILE_NOT_FOUND');
    }

    const planCtx = await getActivePlanForBusiness(business._id);
    const services = await Service.find({ businessId: business._id, isAvailable: true })
      .sort({ isFeatured: -1, sortOrder: 1, createdAt: -1 })
      .select('name category description price priceType maxPrice durationMinutes image isFeatured');

    // Track profile view (deduplicated within 5 minutes per rotating session hash)
    const sessionId = String(req.query.sid || '');
    await recordDeduplicatedEvent({
      req,
      businessId: business._id,
      eventType: 'profile_view',
      source: req.query.src === 'qr' ? 'qr' : 'profile',
      sessionId,
      dedupeWindowMs: 5 * 60 * 1000,
      isDemo: business.isDemo,
    });

    res.json({
      success: true,
      data: {
        business: serializePublicBusiness(business, planCtx.limits),
        services,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function resolveQrCode(req, res, next) {
  try {
    const code = String(req.params.code || '').toLowerCase().trim();
    const qr = await QrCode.findOne({ code });
    if (!qr) {
      throw new AppError('QR code not found or has been removed.', 404, 'QR_NOT_FOUND');
    }
    if (qr.status !== 'active') {
      throw new AppError('This QR code is currently paused by the business.', 410, 'QR_PAUSED');
    }

    const business = await Business.findOne({ _id: qr.businessId, isActive: true });
    if (!business) {
      throw new AppError('This business profile is currently unavailable.', 404, 'BUSINESS_UNAVAILABLE');
    }

    const planCtx = await getActivePlanForBusiness(business._id);
    const services = await Service.find({ businessId: business._id, isAvailable: true })
      .sort({ isFeatured: -1, sortOrder: 1 })
      .limit(12)
      .select('name category description price priceType maxPrice durationMinutes image isFeatured');

    const sessionId = String(req.query.sid || '');
    const trackResult = await recordDeduplicatedEvent({
      req,
      businessId: business._id,
      qrCodeId: qr._id,
      eventType: 'qr_scan',
      source: 'qr',
      sessionId,
      dedupeWindowMs: 60 * 1000, // 60s dedupe for scan refresh protection
      isDemo: qr.isDemo || business.isDemo,
    });

    if (trackResult.recorded) {
      await QrCode.findByIdAndUpdate(qr._id, {
        $inc: { scanCount: 1 },
        $set: { lastScannedAt: new Date() },
      });
    }

    res.json({
      success: true,
      data: {
        qr: {
          code: qr.code,
          name: qr.name,
          locationLabel: qr.locationLabel,
          targetMode: qr.targetMode,
        },
        business: serializePublicBusiness(business, planCtx.limits),
        services,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function trackPublicEvent(req, res, next) {
  try {
    const { slug, qrCodeKey, eventType, source, sessionId } = req.body;

    // Never allow client to spoof feedback_submit or qr_scan blindly outside their dedicated endpoints
    if (['feedback_submit'].includes(eventType)) {
      throw new AppError('Use the feedback submission endpoint.', 400, 'INVALID_EVENT');
    }

    let business = null;
    let qr = null;

    if (qrCodeKey) {
      qr = await QrCode.findOne({ code: qrCodeKey.toLowerCase(), status: 'active' });
      if (qr) business = await Business.findOne({ _id: qr.businessId, isActive: true });
    }
    if (!business && slug) {
      business = await Business.findOne({ slug: slug.toLowerCase(), isActive: true });
    }
    if (!business) {
      throw new AppError('Business not found.', 404, 'BUSINESS_NOT_FOUND');
    }

    const result = await recordDeduplicatedEvent({
      req,
      businessId: business._id,
      qrCodeId: qr ? qr._id : null,
      eventType,
      source: qr ? 'qr' : source || 'profile',
      sessionId,
      dedupeWindowMs: eventType === 'qr_scan' ? 60 * 1000 : 2 * 60 * 1000,
      isDemo: business.isDemo,
    });

    res.json({ success: true, data: { recorded: result.recorded } });
  } catch (err) {
    next(err);
  }
}

/**
 * Customer private feedback submission.
 * IMPORTANT GOOGLE POLICY: This endpoint NEVER gates, filters, or redirects based on rating.
 * It always returns the business's independent Google Review URL (if configured) for ALL ratings 1-5.
 */
async function submitFeedback(req, res, next) {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const business = await Business.findOne({ slug, isActive: true });
    if (!business) {
      throw new AppError('Business not found.', 404, 'BUSINESS_NOT_FOUND');
    }

    const { rating, message, customerName, customerContact, qrCodeKey, source, sessionId } = req.body;

    let qr = null;
    if (qrCodeKey) {
      qr = await QrCode.findOne({ code: qrCodeKey.toLowerCase(), businessId: business._id });
    }

    const sessionHash = hashVisitorFingerprint(req, sessionId);

    const feedback = await Feedback.create({
      businessId: business._id,
      qrCodeId: qr ? qr._id : null,
      rating,
      message: message || '',
      customerName: customerName || '',
      customerContact: customerContact || '',
      source: qr ? 'qr' : source || 'profile',
      status: 'new',
      sessionHash,
      isDemo: business.isDemo,
    });

    await AnalyticsEvent.create({
      businessId: business._id,
      qrCodeId: qr ? qr._id : null,
      eventType: 'feedback_submit',
      sessionHash,
      deviceType: detectDeviceType(req.headers['user-agent']),
      source: qr ? 'qr' : source || 'profile',
      metadata: { rating },
      isDemo: business.isDemo,
      occurredAt: new Date(),
    });

    // Notify business owner (without exposing private contact in notification preview)
    await Notification.create({
      userId: business.ownerId,
      businessId: business._id,
      type: 'feedback',
      title: `New ${rating}-star feedback received`,
      message: message
        ? `"${message.slice(0, 90)}${message.length > 90 ? '...' : ''}"`
        : `A customer left a ${rating}-star rating${qr ? ` at ${qr.name}` : ''}.`,
      link: '/dashboard/feedback',
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for sharing your feedback!',
      data: {
        feedbackId: feedback._id,
        // Returned identically for ALL ratings (1 to 5) — zero review gating.
        googleReviewUrl: business.googleBusiness?.reviewUrl || '',
        businessName: business.name,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listPublicPlans(req, res, next) {
  try {
    const plans = await Plan.find({ isEnabled: true }).sort({ sortOrder: 1, priceMonthly: 1 });
    res.json({ success: true, data: { plans } });
  } catch (err) {
    next(err);
  }
}

async function listShowcaseBusinesses(req, res, next) {
  try {
    const businesses = await Business.find({ isPublished: true, isActive: true, isDemo: true })
      .sort({ createdAt: 1 })
      .limit(5)
      .select('name slug category tagline location.city branding.primaryColor branding.logo.url');
    res.json({ success: true, data: { businesses } });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublicProfile,
  resolveQrCode,
  trackPublicEvent,
  submitFeedback,
  listPublicPlans,
  listShowcaseBusinesses,
};
