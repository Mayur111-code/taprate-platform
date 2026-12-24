const { QrCode, AnalyticsEvent } = require('../models');
const AppError = require('../utils/AppError');
const { generateQrCodeKey } = require('../utils/slug');
const { assertCanCreateQr, getActivePlanForBusiness, FAIR_USE_UNLIMITED_QR } = require('../utils/planLimits');
const env = require('../config/env');

async function listQrCodes(req, res, next) {
  try {
    const qrs = await QrCode.find({ businessId: req.businessId }).sort({ createdAt: -1 });
    const planCtx = await getActivePlanForBusiness(req.businessId);

    // Attach unique scan counts per QR from analyticsEvents
    const scanAgg = await AnalyticsEvent.aggregate([
      { $match: { businessId: req.businessId, eventType: 'qr_scan', qrCodeId: { $ne: null } } },
      {
        $group: {
          _id: '$qrCodeId',
          totalScans: { $sum: 1 },
          uniqueVisitors: { $addToSet: '$sessionHash' },
        },
      },
      {
        $project: {
          totalScans: 1,
          uniqueScans: { $size: '$uniqueVisitors' },
        },
      },
    ]);

    const statsMap = new Map(scanAgg.map((s) => [String(s._id), s]));

    const enriched = qrs.map((qr) => {
      const s = statsMap.get(String(qr._id));
      return {
        ...qr.toObject(),
        scanUrl: `${env.PUBLIC_QR_BASE_URL}/q/${qr.code}`,
        uniqueScans: s?.uniqueScans || 0,
      };
    });

    const maxAllowed =
      planCtx.limits.maxQrCodes === -1 ? FAIR_USE_UNLIMITED_QR : planCtx.limits.maxQrCodes;

    res.json({
      success: true,
      data: {
        qrCodes: enriched,
        quota: {
          used: qrs.length,
          max: maxAllowed,
          unlimited: planCtx.limits.maxQrCodes === -1,
          planName: planCtx.plan?.name || 'Free',
          planSlug: planCtx.effectiveSlug,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createQrCode(req, res, next) {
  try {
    await assertCanCreateQr(req.businessId);

    let code = generateQrCodeKey();
    while (await QrCode.exists({ code })) {
      code = generateQrCodeKey();
    }

    const qr = await QrCode.create({
      businessId: req.businessId,
      name: req.body.name,
      locationLabel: req.body.locationLabel || '',
      targetMode: req.body.targetMode || 'hub',
      code,
      style: {
        fgColor: req.body.style?.fgColor || '#09090B',
        bgColor: req.body.style?.bgColor || '#FFFFFF',
        includeLogo: Boolean(req.body.style?.includeLogo),
        standTitle: req.body.style?.standTitle || 'Scan to connect & share feedback',
        standSubtitle: req.body.style?.standSubtitle || `Connect with ${req.business.name} or rate your visit`,
      },
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Smart QR code created.',
      data: {
        qrCode: {
          ...qr.toObject(),
          scanUrl: `${env.PUBLIC_QR_BASE_URL}/q/${qr.code}`,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateQrCode(req, res, next) {
  try {
    const qr = await QrCode.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!qr) {
      throw new AppError('QR code not found.', 404, 'QR_NOT_FOUND');
    }

    if (req.body.name !== undefined) qr.name = req.body.name;
    if (req.body.locationLabel !== undefined) qr.locationLabel = req.body.locationLabel;
    if (req.body.targetMode !== undefined) qr.targetMode = req.body.targetMode;
    if (req.body.status !== undefined) qr.status = req.body.status;
    if (req.body.style) {
      qr.style = { ...qr.style.toObject(), ...req.body.style };
    }

    await qr.save();

    res.json({
      success: true,
      message: 'QR code updated.',
      data: {
        qrCode: {
          ...qr.toObject(),
          scanUrl: `${env.PUBLIC_QR_BASE_URL}/q/${qr.code}`,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteQrCode(req, res, next) {
  try {
    const qr = await QrCode.findOneAndDelete({ _id: req.params.id, businessId: req.businessId });
    if (!qr) {
      throw new AppError('QR code not found.', 404, 'QR_NOT_FOUND');
    }
    res.json({ success: true, message: 'QR code deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listQrCodes, createQrCode, updateQrCode, deleteQrCode };
