const { AnalyticsEvent, Feedback, QrCode } = require('../models');
const { getActivePlanForBusiness } = require('../utils/planLimits');

function buildDateRange(rangeParam, maxRetentionDays) {
  let requestedDays = 30;
  if (rangeParam === '7d') requestedDays = 7;
  else if (rangeParam === '14d') requestedDays = 14;
  else if (rangeParam === '30d') requestedDays = 30;
  else if (rangeParam === '90d') requestedDays = 90;
  else if (!Number.isNaN(parseInt(rangeParam, 10))) {
    requestedDays = Math.min(365, Math.max(1, parseInt(rangeParam, 10)));
  }

  const capped = Math.min(requestedDays, maxRetentionDays || 365);
  const endDate = new Date();
  endDate.setHours(23, 59, 59, 999);
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - (capped - 1));
  startDate.setHours(0, 0, 0, 0);

  return {
    startDate,
    endDate,
    requestedDays,
    effectiveDays: capped,
    isCappedByPlan: requestedDays > capped,
  };
}

function getDateKey(date) {
  return date.toISOString().slice(0, 10);
}

async function getDashboardOverview(req, res, next) {
  try {
    const planCtx = await getActivePlanForBusiness(req.businessId);
    const { startDate, endDate, effectiveDays, isCappedByPlan } = buildDateRange(
      req.query.range || '30d',
      planCtx.limits.analyticsRetentionDays
    );

    const matchStage = {
      businessId: req.businessId,
      occurredAt: { $gte: startDate, $lte: endDate },
    };

    const [eventCountsAgg, uniqueSessionsAgg, dailyTrendAgg, recentFeedback, topQrs, feedbackAgg, weeklyAgg] =
      await Promise.all([
        AnalyticsEvent.aggregate([
          { $match: matchStage },
          { $group: { _id: '$eventType', count: { $sum: 1 } } },
        ]),
        AnalyticsEvent.aggregate([
          { $match: matchStage },
          { $group: { _id: null, sessions: { $addToSet: '$sessionHash' } } },
          { $project: { count: { $size: '$sessions' } } },
        ]),
        AnalyticsEvent.aggregate([
          { $match: { ...matchStage, eventType: { $in: ['qr_scan', 'profile_view', 'google_review_click', 'whatsapp_click', 'feedback_submit'] } } },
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
        Feedback.find({ businessId: req.businessId })
          .populate('qrCodeId', 'name')
          .sort({ createdAt: -1 })
          .limit(5),
        QrCode.find({ businessId: req.businessId })
          .sort({ scanCount: -1 })
          .limit(5)
          .select('name locationLabel code status scanCount lastScannedAt'),
        Feedback.aggregate([
          { $match: { businessId: req.businessId, createdAt: { $gte: startDate, $lte: endDate } } },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              avgRating: { $avg: '$rating' },
            },
          },
        ]),
        // Last 7 days quick summary vs previous 7 days
        AnalyticsEvent.aggregate([
          {
            $match: {
              businessId: req.businessId,
              occurredAt: { $gte: new Date(Date.now() - 14 * 86400000) },
              eventType: 'qr_scan',
            },
          },
          {
            $group: {
              _id: {
                $cond: [
                  { $gte: ['$occurredAt', new Date(Date.now() - 7 * 86400000)] },
                  'currentWeek',
                  'prevWeek',
                ],
              },
              count: { $sum: 1 },
            },
          },
        ]),
      ]);

    const counts = {
      qr_scan: 0,
      profile_view: 0,
      whatsapp_click: 0,
      phone_click: 0,
      instagram_click: 0,
      facebook_click: 0,
      website_click: 0,
      maps_click: 0,
      google_review_click: 0,
      feedback_submit: 0,
    };
    for (const row of eventCountsAgg) {
      if (counts[row._id] !== undefined) counts[row._id] = row.count;
    }

    // Build zero-filled daily series
    const dayMap = new Map();
    for (let i = 0; i < effectiveDays; i += 1) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key = getDateKey(d);
      dayMap.set(key, {
        date: key,
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        qrScans: 0,
        profileViews: 0,
        whatsappClicks: 0,
        googleClicks: 0,
        feedback: 0,
      });
    }
    for (const row of dailyTrendAgg) {
      const entry = dayMap.get(row._id.date);
      if (!entry) continue;
      if (row._id.type === 'qr_scan') entry.qrScans = row.count;
      else if (row._id.type === 'profile_view') entry.profileViews = row.count;
      else if (row._id.type === 'whatsapp_click') entry.whatsappClicks = row.count;
      else if (row._id.type === 'google_review_click') entry.googleClicks = row.count;
      else if (row._id.type === 'feedback_submit') entry.feedback = row.count;
    }

    const weekMap = new Map(weeklyAgg.map((w) => [w._id, w.count]));
    const currentWeekScans = weekMap.get('currentWeek') || 0;
    const prevWeekScans = weekMap.get('prevWeek') || 0;
    const weeklyGrowthPct =
      prevWeekScans > 0 ? Math.round(((currentWeekScans - prevWeekScans) / prevWeekScans) * 100) : currentWeekScans > 0 ? 100 : 0;

    res.json({
      success: true,
      data: {
        range: { effectiveDays, isCappedByPlan, maxRetentionDays: planCtx.limits.analyticsRetentionDays },
        kpis: {
          qrScans: counts.qr_scan,
          profileViews: counts.profile_view,
          uniqueSessions: uniqueSessionsAgg[0]?.count || 0,
          whatsappClicks: counts.whatsapp_click,
          phoneClicks: counts.phone_click,
          instagramClicks: counts.instagram_click,
          googleReviewClicks: counts.google_review_click,
          feedbackCount: feedbackAgg[0]?.total || counts.feedback_submit,
          avgRating: feedbackAgg[0]?.avgRating ? Number(feedbackAgg[0].avgRating.toFixed(1)) : 0,
          weeklyScans: currentWeekScans,
          weeklyGrowthPct,
        },
        trend: Array.from(dayMap.values()),
        recentFeedback,
        topQrs,
        plan: {
          name: planCtx.plan?.name || 'Free',
          slug: planCtx.effectiveSlug,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getDetailedAnalytics(req, res, next) {
  try {
    const planCtx = await getActivePlanForBusiness(req.businessId);
    const granularity = ['daily', 'weekly', 'monthly'].includes(req.query.granularity)
      ? req.query.granularity
      : 'daily';

    let startDate;
    let endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    let isCappedByPlan = false;
    const maxDays = planCtx.limits.analyticsRetentionDays || 7;

    if (req.query.from && req.query.to) {
      startDate = new Date(req.query.from);
      endDate = new Date(req.query.to);
      endDate.setHours(23, 59, 59, 999);
      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        const range = buildDateRange('30d', maxDays);
        startDate = range.startDate;
        endDate = range.endDate;
        isCappedByPlan = range.isCappedByPlan;
      } else {
        const minAllowed = new Date();
        minAllowed.setDate(minAllowed.getDate() - (maxDays - 1));
        minAllowed.setHours(0, 0, 0, 0);
        if (startDate < minAllowed) {
          startDate = minAllowed;
          isCappedByPlan = true;
        }
      }
    } else {
      const range = buildDateRange(req.query.range || '30d', maxDays);
      startDate = range.startDate;
      endDate = range.endDate;
      isCappedByPlan = range.isCappedByPlan;
    }

    const matchStage = {
      businessId: req.businessId,
      occurredAt: { $gte: startDate, $lte: endDate },
    };

    const dateFormat =
      granularity === 'monthly' ? '%Y-%m' : granularity === 'weekly' ? '%Y-W%V' : '%Y-%m-%d';

    const [seriesAgg, channelAgg, deviceAgg, qrPerfAgg, ratingAgg] = await Promise.all([
      AnalyticsEvent.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: {
              bucket: { $dateToString: { format: dateFormat, date: '$occurredAt' } },
              type: '$eventType',
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.bucket': 1 } },
      ]),
      AnalyticsEvent.aggregate([
        { $match: matchStage },
        { $group: { _id: '$eventType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      AnalyticsEvent.aggregate([
        { $match: matchStage },
        { $group: { _id: '$deviceType', count: { $sum: 1 } } },
      ]),
      AnalyticsEvent.aggregate([
        { $match: { ...matchStage, qrCodeId: { $ne: null } } },
        {
          $group: {
            _id: { qrCodeId: '$qrCodeId', type: '$eventType' },
            count: { $sum: 1 },
            sessions: { $addToSet: '$sessionHash' },
          },
        },
      ]),
      Feedback.aggregate([
        { $match: { businessId: req.businessId, createdAt: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
    ]);

    // Bucket series cleanly
    const bucketMap = new Map();
    for (const row of seriesAgg) {
      const key = row._id.bucket;
      if (!bucketMap.has(key)) {
        bucketMap.set(key, {
          period: key,
          qrScans: 0,
          profileViews: 0,
          whatsappClicks: 0,
          phoneClicks: 0,
          instagramClicks: 0,
          googleReviewClicks: 0,
          feedback: 0,
        });
      }
      const b = bucketMap.get(key);
      if (row._id.type === 'qr_scan') b.qrScans = row.count;
      else if (row._id.type === 'profile_view') b.profileViews = row.count;
      else if (row._id.type === 'whatsapp_click') b.whatsappClicks = row.count;
      else if (row._id.type === 'phone_click') b.phoneClicks = row.count;
      else if (row._id.type === 'instagram_click') b.instagramClicks = row.count;
      else if (row._id.type === 'google_review_click') b.googleReviewClicks = row.count;
      else if (row._id.type === 'feedback_submit') b.feedback = row.count;
    }

    // Build QR-wise performance
    const qrs = await QrCode.find({ businessId: req.businessId }).select('name locationLabel code status scanCount');
    const qrMap = new Map(
      qrs.map((q) => [
        String(q._id),
        {
          id: q._id,
          name: q.name,
          locationLabel: q.locationLabel,
          code: q.code,
          status: q.status,
          scans: 0,
          uniqueScans: 0,
          feedback: 0,
          googleClicks: 0,
          whatsappClicks: 0,
        },
      ])
    );
    for (const row of qrPerfAgg) {
      const entry = qrMap.get(String(row._id.qrCodeId));
      if (!entry) continue;
      if (row._id.type === 'qr_scan') {
        entry.scans = row.count;
        entry.uniqueScans = row.sessions.length;
      } else if (row._id.type === 'feedback_submit') {
        entry.feedback = row.count;
      } else if (row._id.type === 'google_review_click') {
        entry.googleClicks = row.count;
      } else if (row._id.type === 'whatsapp_click') {
        entry.whatsappClicks = row.count;
      }
    }

    const ratings = [1, 2, 3, 4, 5].map((star) => ({
      rating: `${star} Star`,
      stars: star,
      count: ratingAgg.find((r) => r._id === star)?.count || 0,
    }));

    const CHANNEL_LABELS = {
      qr_scan: 'QR Scans',
      profile_view: 'Profile Views',
      whatsapp_click: 'WhatsApp Clicks',
      phone_click: 'Phone Calls',
      instagram_click: 'Instagram',
      facebook_click: 'Facebook',
      website_click: 'Website',
      maps_click: 'Google Maps',
      google_review_click: 'Google Review CTA',
      feedback_submit: 'Feedback Submitted',
    };

    res.json({
      success: true,
      data: {
        range: {
          from: startDate.toISOString(),
          to: endDate.toISOString(),
          granularity,
          isCappedByPlan,
          maxRetentionDays: maxDays,
        },
        series: Array.from(bucketMap.values()),
        channels: channelAgg.map((c) => ({
          eventType: c._id,
          label: CHANNEL_LABELS[c._id] || c._id,
          count: c.count,
        })),
        devices: deviceAgg.map((d) => ({
          device: d._id || 'mobile',
          count: d.count,
        })),
        qrPerformance: Array.from(qrMap.values()).sort((a, b) => b.scans - a.scans),
        ratings,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboardOverview, getDetailedAnalytics };
