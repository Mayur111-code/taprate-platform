const express = require('express');
const authRoutes = require('./authRoutes');
const businessRoutes = require('./businessRoutes');
const publicRoutes = require('./publicRoutes');
const qrRoutes = require('./qrRoutes');
const feedbackRoutes = require('./feedbackRoutes');
const serviceRoutes = require('./serviceRoutes');
const analyticsRoutes = require('./analyticsRoutes');
const subscriptionRoutes = require('./subscriptionRoutes');
const uploadRoutes = require('./uploadRoutes');
const supportRoutes = require('./supportRoutes');
const notificationRoutes = require('./notificationRoutes');
const adminRoutes = require('./adminRoutes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/business', businessRoutes);
router.use('/public', publicRoutes);
router.use('/qr', qrRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/services', serviceRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/uploads', uploadRoutes);
router.use('/support', supportRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
