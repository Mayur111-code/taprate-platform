const { Feedback } = require('../models');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/pagination');

async function listFeedback(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
    const filter = { businessId: req.businessId };

    if (req.query.rating) {
      const r = parseInt(req.query.rating, 10);
      if (r >= 1 && r <= 5) filter.rating = r;
    }
    if (req.query.status && ['new', 'reviewed', 'resolved'].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) {
        const d = new Date(req.query.from);
        if (!Number.isNaN(d.getTime())) filter.createdAt.$gte = d;
      }
      if (req.query.to) {
        const d = new Date(req.query.to);
        if (!Number.isNaN(d.getTime())) {
          d.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = d;
        }
      }
    }
    if (req.query.search) {
      const s = String(req.query.search).trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { message: { $regex: s, $options: 'i' } },
        { customerName: { $regex: s, $options: 'i' } },
        { customerContact: { $regex: s, $options: 'i' } },
      ];
    }

    const [items, total, distAgg, statusAgg] = await Promise.all([
      Feedback.find(filter)
        .populate('qrCodeId', 'name locationLabel code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Feedback.countDocuments(filter),
      Feedback.aggregate([
        { $match: { businessId: req.businessId } },
        {
          $group: {
            _id: '$rating',
            count: { $sum: 1 },
          },
        },
      ]),
      Feedback.aggregate([
        { $match: { businessId: req.businessId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalRatings = 0;
    let ratingSum = 0;
    for (const row of distAgg) {
      if (row._id >= 1 && row._id <= 5) {
        ratingDistribution[row._id] = row.count;
        totalRatings += row.count;
        ratingSum += row._id * row.count;
      }
    }

    const statusCounts = { new: 0, reviewed: 0, resolved: 0 };
    for (const row of statusAgg) {
      if (statusCounts[row._id] !== undefined) statusCounts[row._id] = row.count;
    }

    res.json({
      success: true,
      data: {
        items,
        meta: buildMeta({ page, limit, total }),
        summary: {
          totalFeedback: totalRatings,
          averageRating: totalRatings > 0 ? Number((ratingSum / totalRatings).toFixed(2)) : 0,
          ratingDistribution,
          statusCounts,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateFeedbackStatus(req, res, next) {
  try {
    const fb = await Feedback.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!fb) {
      throw new AppError('Feedback entry not found.', 404, 'FEEDBACK_NOT_FOUND');
    }

    fb.status = req.body.status;
    fb.resolvedAt = req.body.status === 'resolved' ? new Date() : null;
    await fb.save();

    res.json({
      success: true,
      message: `Feedback marked as ${fb.status}.`,
      data: { feedback: fb },
    });
  } catch (err) {
    next(err);
  }
}

async function addFeedbackNote(req, res, next) {
  try {
    const fb = await Feedback.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!fb) {
      throw new AppError('Feedback entry not found.', 404, 'FEEDBACK_NOT_FOUND');
    }

    fb.internalNotes.push({
      authorId: req.user._id,
      authorName: req.user.name,
      text: req.body.text,
      createdAt: new Date(),
    });
    if (fb.status === 'new') {
      fb.status = 'reviewed';
    }
    await fb.save();

    res.status(201).json({
      success: true,
      message: 'Internal note added.',
      data: { feedback: fb },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteFeedback(req, res, next) {
  try {
    const fb = await Feedback.findOneAndDelete({ _id: req.params.id, businessId: req.businessId });
    if (!fb) {
      throw new AppError('Feedback entry not found.', 404, 'FEEDBACK_NOT_FOUND');
    }
    res.json({ success: true, message: 'Feedback entry deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listFeedback, updateFeedbackStatus, addFeedbackNote, deleteFeedback };
