const { Notification } = require('../models');

async function listNotifications(req, res, next) {
  try {
    const items = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(25);
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, read: false });

    res.json({
      success: true,
      data: { items, unreadCount },
    });
  } catch (err) {
    next(err);
  }
}

async function markRead(req, res, next) {
  try {
    if (req.params.id === 'all') {
      await Notification.updateMany({ userId: req.user._id, read: false }, { $set: { read: true } });
    } else {
      await Notification.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: { read: true } }
      );
    }
    res.json({ success: true, message: 'Notifications updated.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listNotifications, markRead };
