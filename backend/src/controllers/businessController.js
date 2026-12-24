const { Business, Service, QrCode, Notification } = require('../models');
const AppError = require('../utils/AppError');
const { slugify, RESERVED_SLUGS } = require('../utils/slug');
const { getActivePlanForBusiness } = require('../utils/planLimits');
const { logAudit } = require('../utils/audit');
const imagekit = require('../config/imagekit');

async function getMyBusiness(req, res, next) {
  try {
    const planCtx = await getActivePlanForBusiness(req.businessId);
    const servicesCount = await Service.countDocuments({ businessId: req.businessId });
    const qrCount = await QrCode.countDocuments({ businessId: req.businessId });

    res.json({
      success: true,
      data: {
        business: req.business,
        planLimits: planCtx.limits,
        currentPlanSlug: planCtx.effectiveSlug,
        stats: { servicesCount, qrCount },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateMyBusiness(req, res, next) {
  try {
    const business = req.business;
    const planCtx = await getActivePlanForBusiness(business._id);
    const body = req.body;

    if (body.slug && body.slug !== business.slug) {
      const normalizedSlug = slugify(body.slug);
      if (normalizedSlug.length < 2 || RESERVED_SLUGS.has(normalizedSlug)) {
        throw new AppError('This profile URL slug is reserved or too short. Choose another.', 400, 'INVALID_SLUG');
      }
      const conflict = await Business.exists({ slug: normalizedSlug, _id: { $ne: business._id } });
      if (conflict) {
        throw new AppError('This profile URL slug is already taken.', 409, 'SLUG_TAKEN');
      }
      business.slug = normalizedSlug;
    }

    const simpleFields = ['name', 'category', 'tagline', 'description', 'phone', 'email', 'isPublished'];
    for (const f of simpleFields) {
      if (body[f] !== undefined) business[f] = body[f];
    }

    if (body.location) {
      business.location = { ...business.location.toObject(), ...body.location };
    }
    if (body.socialLinks) {
      business.socialLinks = { ...business.socialLinks.toObject(), ...body.socialLinks };
    }
    if (body.googleBusiness) {
      business.googleBusiness = { ...business.googleBusiness.toObject(), ...body.googleBusiness };
    }
    if (body.openingHours) {
      business.openingHours = body.openingHours;
    }
    if (body.onboarding) {
      const wasComplete = business.onboarding.completed;
      business.onboarding = { ...business.onboarding.toObject(), ...body.onboarding };
      if (!wasComplete && body.onboarding.completed) {
        business.isPublished = true;
        await Notification.create({
          userId: req.user._id,
          businessId: business._id,
          type: 'system',
          title: 'Your business profile is live!',
          message: `Customers can now visit /b/${business.slug} and scan your QR code.`,
          link: `/b/${business.slug}`,
        });
      }
    }

    if (body.branding) {
      const currentBranding = business.branding.toObject();
      // Enforce plan check for hiding platform branding
      if (body.branding.hidePlatformBranding === true && !planCtx.limits.removeBranding) {
        throw new AppError(
          'Removing platform branding is available on Starter and Growth plans.',
          403,
          'PLAN_FEATURE_LOCKED'
        );
      }

      // Clean up replaced ImageKit files if changed
      if (body.branding.logo && body.branding.logo.fileId !== undefined && currentBranding.logo?.fileId && body.branding.logo.fileId !== currentBranding.logo.fileId) {
        imagekit.deleteFile(currentBranding.logo.fileId).catch(() => {});
      }
      if (body.branding.coverImage && body.branding.coverImage.fileId !== undefined && currentBranding.coverImage?.fileId && body.branding.coverImage.fileId !== currentBranding.coverImage.fileId) {
        imagekit.deleteFile(currentBranding.coverImage.fileId).catch(() => {});
      }

      business.branding = {
        ...currentBranding,
        ...body.branding,
        logo: body.branding.logo ? { url: body.branding.logo.url || '', fileId: body.branding.logo.fileId || '' } : currentBranding.logo,
        coverImage: body.branding.coverImage
          ? { url: body.branding.coverImage.url || '', fileId: body.branding.coverImage.fileId || '' }
          : currentBranding.coverImage,
      };
    }

    await business.save();

    await logAudit({
      actor: req.user,
      action: 'BUSINESS_UPDATED',
      targetType: 'Business',
      targetId: business._id,
      businessId: business._id,
      req,
    });

    res.json({
      success: true,
      message: 'Business profile saved.',
      data: { business },
    });
  } catch (err) {
    next(err);
  }
}

async function checkSlugAvailability(req, res, next) {
  try {
    const raw = slugify(req.query.slug || '');
    if (!raw || raw.length < 2 || RESERVED_SLUGS.has(raw)) {
      return res.json({ success: true, data: { slug: raw, available: false, reason: 'Invalid or reserved URL.' } });
    }
    const query = { slug: raw };
    if (req.businessId) query._id = { $ne: req.businessId };
    const exists = await Business.exists(query);
    res.json({ success: true, data: { slug: raw, available: !exists } });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMyBusiness, updateMyBusiness, checkSlugAvailability };
